import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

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
    logger.security('Admin auth user delete', {
      userId: user.id,
      targetUserId: userId,
      method: request.method,
      url: request.url,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown'
    });

    // Supabase Authからユーザーを削除
    const { error: deleteError } = await supabase.auth.admin.deleteUser(userId);
    
    if (deleteError) {
      const body: { error: string; details?: string } = { error: 'Failed to delete auth user' };
      if (process.env.NODE_ENV === 'development') {
        body.details = deleteError.message;
      }
      return NextResponse.json(body, { status: 500 });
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
          const { data: files } = await supabase.storage.from(bucketName).list('', { limit: 1000 });
          if (files && files.length > 0) {
            const userFiles = files.filter(file => 
              file.name.toLowerCase().includes(userId.toLowerCase()) || 
              (dbUser?.displayID && file.name.toLowerCase().includes(dbUser.displayID.toLowerCase()))
            );
            if (userFiles.length > 0) {
              await supabase.storage.from(bucketName).remove(userFiles.map(f => f.name));
            }
          }
        } catch (_bucketError) {
          // ストレージクリーンアップエラーは無視（オプショナル処理）
        }
      }
    } catch (_storageError) {
      // ストレージクリーンアップエラーは無視（オプショナル処理）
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

  } catch (_error) {
    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}
