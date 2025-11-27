import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { processMatching } from '@/lib/solosq/process-matching';

/**
 * SoloSqマッチングバッチ処理
 * GitHub Actionsから5分ごとに実行される想定
 * 
 * 注意: GitHub Actionsの最小間隔は5分のため、実際には5分ごとの実行になります。
 * ただし、マッチング開始APIから即座にマッチング処理が実行されるため、
 * このエンドポイントは補助的な役割（定期的なクリーンアップとマッチング）を担います。
 * 
 * より頻繁なマッチングが必要な場合は、マッチング開始時の即座実行を活用してください。
 */
function isAuthorized(request: Request): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  // CRON_SECRETが設定されている場合は認証が必要
  if (cronSecret) {
    return authHeader === `Bearer ${cronSecret}`;
  }
  
  // CRON_SECRETが設定されていない場合は、Vercel Cronからのリクエストを許可
  // Vercel Cronは自動的に認証ヘッダーを付与する
  return true;
}

export async function GET(request: NextRequest) {
  try {
    // 認証チェック
    if (!isAuthorized(request)) {
      logger.security('Unauthorized SoloSq matching batch request', {
        userAgent: request.headers.get('user-agent'),
        ip: request.headers.get('x-forwarded-for')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    logger.info('SoloSq matching batch started');

    // マッチング処理を実行
    const matchedCount = await processMatching();

    logger.info('SoloSq matching batch completed', {
      matched: matchedCount
    });

    return NextResponse.json({
      success: true,
      matched: matchedCount,
      message: `${matchedCount}組のマッチングが成立しました`
    });

  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    logger.error('SoloSq matching batch error', err);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: err.message
      },
      { status: 500 }
    );
  }
}
