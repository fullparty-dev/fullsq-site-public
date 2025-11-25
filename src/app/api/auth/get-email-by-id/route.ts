import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { handleApiError } from '@/lib/api-error-handler';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      displayId?: string;
    }>(request, 'get email by id');

    if (parseError) {
      return parseError;
    }

    const { displayId } = body;

    if (!displayId) {
      return NextResponse.json(
        { error: 'displayId is required' },
        { status: 400 }
      );
    }

    // データベースからdisplayIDでユーザーを検索
    const user = await prisma.user.findUnique({
      where: {
        displayID: displayId,
      },
      select: {
        id: true,
        displayID: true,
        email: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      email: user.email,
      displayID: user.displayID,
    });
  } catch (error) {
    return handleApiError(error, request, undefined, {
      action: 'get_email_by_id'
    });
  }
}
