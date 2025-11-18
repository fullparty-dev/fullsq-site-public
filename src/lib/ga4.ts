import { Buffer } from 'node:buffer';

import { google } from 'googleapis';

import { logger } from '@/lib/logger';

type ServiceAccountCredentials = {
  clientEmail: string;
  privateKey: string;
};

const SCOPES = ['https://www.googleapis.com/auth/analytics.readonly'];

const parseServiceAccountJson = (): ServiceAccountCredentials | null => {
  const jsonString = process.env.GA4_SERVICE_ACCOUNT_JSON;

  if (!jsonString) {
    return null;
  }

  try {
    const parsed = JSON.parse(jsonString);
    return {
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key
    };
  } catch (_error) {
    try {
      const decoded = JSON.parse(Buffer.from(jsonString, 'base64').toString('utf-8'));
      return {
        clientEmail: decoded.client_email,
        privateKey: decoded.private_key
      };
    } catch (decodeError) {
      logger.error('Failed to parse GA4_SERVICE_ACCOUNT_JSON', decodeError as Error);
      return null;
    }
  }
};

const getServiceAccountCredentials = (): ServiceAccountCredentials | null => {
  const explicitEmail = process.env.GA4_SERVICE_ACCOUNT_EMAIL;
  const explicitKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY;

  if (explicitEmail && explicitKey) {
    return {
      clientEmail: explicitEmail,
      privateKey: explicitKey
    };
  }

  return parseServiceAccountJson();
};

export const fetchRealtimeActiveUsers = async (): Promise<number | null> => {
  const propertyId = process.env.GA4_PROPERTY_ID;
  const credentials = getServiceAccountCredentials();

  if (!propertyId || !credentials) {
    logger.info('GA4 credentials or property id not configured, skipping realtime fetch', {
      propertyConfigured: Boolean(propertyId),
      credentialsConfigured: Boolean(credentials)
    });
    return null;
  }

  try {
    const auth = new google.auth.JWT({
      email: credentials.clientEmail,
      key: credentials.privateKey.replace(/\\n/g, '\n'),
      scopes: SCOPES
    });

    const analyticsData = google.analyticsdata({
      version: 'v1beta',
      auth
    });

    const response = await analyticsData.properties.runRealtimeReport({
      property: `properties/${propertyId}`,
      requestBody: {
        metrics: [{ name: 'activeUsers' }]
      }
    });

    const valueString = response.data.rows?.[0]?.metricValues?.[0]?.value;
    const parsed = valueString ? Number(valueString) : null;

    return Number.isFinite(parsed) ? parsed : null;
  } catch (error) {
    logger.error('Failed to fetch GA4 realtime users', error as Error);
    return null;
  }
};

