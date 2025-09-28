import { NextRequest, NextResponse } from 'next/server';
import { checkMaintenanceStatus } from '@/lib/maintenance-check';

/**
 * APIルート用の共通ラッパー関数
 * メンテナンスチェックを自動的に実行
 */
export function withMaintenanceCheck(
  handler: (request: NextRequest, ...args: any[]) => Promise<NextResponse>
) {
  return async (request: NextRequest, ...args: any[]) => {
    // 認証ヘッダーからユーザーIDを取得
    const authHeader = request.headers.get('authorization');
    let userId: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const { createServerSupabaseClient } = await import('@/lib/supabase');
        const supabase = createServerSupabaseClient();
        const { data: { user } } = await supabase.auth.getUser(token);
        userId = user?.id;
      } catch (error) {
        // 認証エラーは無視してメンテナンスチェックに進む
      }
    }

    // メンテナンス状態をチェック
    const maintenanceResponse = await checkMaintenanceStatus(userId);
    if (maintenanceResponse) {
      return maintenanceResponse;
    }

    // メンテナンス中でない場合は元のハンドラーを実行
    return handler(request, ...args);
  };
}
