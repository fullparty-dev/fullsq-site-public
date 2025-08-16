import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import SecurityRequestLogger from '@/lib/security/requestLogger';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetUserId } = await params;

    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized admin delete attempt', {
        userId: user.id,
        targetUserId,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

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
    SecurityRequestLogger.logAuthEvent('admin_user_delete_start', user.id, {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }, true);

    // 1. ストレージファイルを削除
    console.log(`🗑️ ストレージファイルを削除中: ${targetUserId}`);
    await deleteUserStorageFiles(supabase, targetUserId, targetUser.displayID);

    // 2. データベースからユーザーを削除（Cascadeで関連データも削除）
    console.log(`🗑️ データベースからユーザーを削除中: ${targetUserId}`);
    await prisma.user.delete({
      where: { id: targetUserId }
    });

    // 3. Supabase Authからユーザーを削除
    console.log(`🗑️ Supabase Authからユーザーを削除中: ${targetUserId}`);
    const { error: authDeleteError } = await supabase.auth.admin.deleteUser(targetUserId);
    if (authDeleteError) {
      console.error('❌ Supabase Auth削除エラー:', authDeleteError);
      // Auth削除に失敗しても、データベースは削除済みなので警告のみ
      logger.security('Supabase Auth deletion failed', {
        targetUserId,
        error: authDeleteError.message
      });
    }

    // セキュリティログ - 削除完了
    SecurityRequestLogger.logAuthEvent('admin_user_delete_complete', user.id, {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }, true);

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
    console.error('❌ Admin user delete error:', error);
    
    // エラーログ
    const { id: targetUserId } = await params;
    logger.security('Admin user delete error', {
      targetUserId,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });

    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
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
          console.log(`  ⚠️ ${bucketName}バケットの確認に失敗: ${listError.message}`);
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
            console.log(`  📁 ${bucketName}バケットから${userFiles.length}個のファイルを削除中...`);
            
            // ファイルを削除
            const { error: deleteError } = await supabase.storage
              .from(bucketName)
              .remove(userFiles.map(f => f.name));

            if (deleteError) {
              console.log(`  ❌ ${bucketName}バケットのファイル削除に失敗: ${deleteError.message}`);
            } else {
              console.log(`  ✅ ${bucketName}バケットのファイル削除完了`);
            }
          }
        }
      } catch (bucketError) {
        console.log(`  ⚠️ ${bucketName}バケットの処理中にエラー: ${bucketError instanceof Error ? bucketError.message : 'Unknown error'}`);
      }
    }
  } catch (error) {
    console.log(`  ⚠️ ストレージ削除処理中にエラー: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
