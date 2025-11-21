import { NextResponse } from 'next/server';
import { runAutoCleanup } from '@/lib/auto-cleanup';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const CRON_HEADER = 'x-vercel-cron';

function isAuthorized(request: Request) {
    const cronHeader = request.headers.get(CRON_HEADER);
    if (cronHeader) {
        return true;
    }
    const authHeader = request.headers.get('authorization');
    const url = new URL(request.url);
    const tokenFromHeader = authHeader?.replace('Bearer ', '').trim();
    const tokenFromQuery = url.searchParams.get('secret') ?? undefined;
    const requiredSecret = process.env.CRON_SECRET;

    if (!requiredSecret) {
        // no secret configured, allow only cron header
        return Boolean(cronHeader);
    }

    return tokenFromHeader === requiredSecret || tokenFromQuery === requiredSecret;
}

export async function GET(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ ok: false, message: 'Unauthorized' }, { status: 401 });
    }

    try {
        const result = await runAutoCleanup();
        return NextResponse.json({
            ok: true,
            systemAdminId: result.systemAdminId,
            closedNow: result.closedNow,
            closedEstablished: result.closedEstablished,
            cleanedNowCount: result.nowParties.length,
            cleanedEstablishedCount: result.establishedParties.length,
        });
    } catch (error) {
        const errorObj = error instanceof Error ? error : new Error(String(error));
        logger.error('Auto cleanup (API) failed', errorObj);
        return NextResponse.json(
            {
                ok: false,
                message: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        );
    }
}

