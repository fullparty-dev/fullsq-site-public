import { NextRequest, NextResponse } from 'next/server';

import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let userId: string | undefined;
  try {
    const { id: targetUserId } = await params;

    // 認証済みユーザーを取得（route-interceptorで認証・管理者権限チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    const supabase = createServerSupabaseClient();

    // 削除対象ユーザーの存在確認
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        account: true,
        gameProfile: true
      }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // 自分自身の削除を防止
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 400 }
      );
    }

    // セキュリティログ - 削除開始
    logger.security('Admin user delete started', {
      userId: user.id,
      targetUserId,
      method: request.method,
      url: request.url,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    });

    // 1. ストレージファイルを削除
    await deleteUserStorageFiles(supabase, targetUserId, targetUser.displayID);

    // 2. データベースからユーザーを削除（Cascadeで関連データも削除）
    await prisma.user.delete({
      where: { id: targetUserId }
    });

    // 3. Supabase Authからユーザーを削除
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(targetUserId);
    if (authDeleteError) {
      // Auth削除に失敗しても、データベースは削除済みなので警告のみ
      logger.security('Supabase Auth deletion failed', {
        targetUserId,
        error: authDeleteError.message
      });
    }

    // セキュリティログ - 削除完了
    logger.security('Admin user delete completed', {
      userId: user.id,
      targetUserId,
      method: request.method,
      url: request.url,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    });

    // 管理者アクションログ
    logger.userAction('admin_user_delete', user.id, 'user', {
      targetUserId,
      targetUserDisplayID: targetUser.displayID,
      targetUserName: targetUser.name,
      targetUserCreatedAt: targetUser.createdAt,
      targetUserLoginCount: targetUser.account?.loginCount || 0,
      targetUserHostedPartyCount: targetUser.gameProfile?.hostedPartyCount || 0,
      targetUserJoinedPartyCount: targetUser.gameProfile?.joinedPartyCount || 0
    });

    return NextResponse.json({
      success: true,
      message: `ユーザー "${targetUser.name}" (@${targetUser.displayID}) を削除しました`,
      deletedUser: {
        id: targetUserId,
        displayID: targetUser.displayID,
        name: targetUser.name
      }
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'admin_user_delete',
      targetUserId: await params.then(p => p.id)
    });
  }
}

async function deleteUserStorageFiles(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string, displayID: string) {
  try {
    // ユーザー関連のファイルパスを構築（未使用だが将来の拡張用）
    // const userPaths = [
    //   `avatars/${userId}`,
    //   `banners/${userId}`,
    //   `clips/${userId}`,
    //   `avatars/${displayID}`,
    //   `banners/${displayID}`,
    //   `clips/${displayID}`
    // ];

    // 各ストレージバケットをチェック
    const buckets = ['user-assets', 'avatars', 'banners', 'clips'];
    
    for (const bucketName of buckets) {
      try {
        // バケット内のファイルを確認
        const { data: files, error: listError } = await supabase.storage
          .from(bucketName)
          .list('', { limit: 1000 });

        if (listError) {
          continue;
        }

        if (files && files.length > 0) {
          // ユーザー関連のファイルを特定
          const userFiles = files.filter(file => {
            const filePath = file.name.toLowerCase();
            return filePath.includes(userId.toLowerCase()) || 
                   filePath.includes(displayID.toLowerCase());
          });

          if (userFiles.length > 0) {
            // ファイルを削除
            await supabase.storage
              .from(bucketName)
              .remove(userFiles.map(f => f.name));
          }
        }
      } catch {
        // バケット処理エラーは無視
      }
    }
  } catch {
    // ストレージ削除エラーは無視
  }
}
