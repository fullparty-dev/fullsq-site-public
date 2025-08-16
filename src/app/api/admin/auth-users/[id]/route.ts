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
    const { id: userId } = await params;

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
      logger.security('Unauthorized admin auth-user delete attempt', {
        userId: user.id,
        targetUserId: userId,
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // 削除対象のユーザー情報を取得
    const { data: targetAuthUser, error: fetchError } = await supabase.auth.admin.getUserById(userId);
    
    if (fetchError || !targetAuthUser.user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // セキュリティログ
    SecurityRequestLogger.logAuthEvent('admin_auth_user_delete', user.id, {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }, true);

    // Supabase Authからユーザーを削除
    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
    
    if (deleteError) {
      console.error('Supabase Auth user delete error:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete auth user', details: deleteError.message },
        { status: 500 }
      );
    }

    // データベースにも存在する場合は削除
    const dbUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (dbUser) {
      await prisma.user.delete({
        where: { id: userId }
      });
    }

    // ストレージファイルも削除
    try {
      const buckets = ['user-assets', 'avatars', 'banners', 'clips'];
      for (const bucketName of buckets) {
        try {
          const { data: files, error: listError } = await supabase.storage.from(bucketName).list('', { limit: 1000 });
          if (files && files.length > 0) {
            const userFiles = files.filter(file => 
              file.name.toLowerCase().includes(userId.toLowerCase()) || 
              (dbUser?.displayID && file.name.toLowerCase().includes(dbUser.displayID.toLowerCase()))
            );
            if (userFiles.length > 0) {
              await supabase.storage.from(bucketName).remove(userFiles.map(f => f.name));
            }
          }
        } catch (bucketError) {
          console.error(`Bucket ${bucketName} error:`, bucketError);
        }
      }
    } catch (storageError) {
      console.error('Storage cleanup error:', storageError);
    }

    // アクションログ
    logger.userAction('auth_user_deleted', user.id, 'user', {
      targetUserId: userId,
      targetUserEmail: targetAuthUser.user.email,
      wasInDatabase: !!dbUser,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      message: 'Auth user deleted successfully',
      deletedUser: {
        id: userId,
        email: targetAuthUser.user.email,
        wasInDatabase: !!dbUser
      }
    });

  } catch (error) {
    console.error('❌ Admin auth user delete error:', error);
    
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
