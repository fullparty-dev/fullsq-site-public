import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { uploadFile, FileType } from '@/lib/storage';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(
  request: NextRequest,
  { params }: { params: { type: string } }
) {
  try {
    // 認証チェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    const supabase = createServerSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: '無効な認証トークンです' },
        { status: 401 }
      );
    }

    // ファイルタイプの検証
    const fileType = params.type as FileType;
    if (!['avatar', 'banner', 'clip'].includes(fileType)) {
      return NextResponse.json(
        { success: false, message: '無効なファイルタイプです' },
        { status: 400 }
      );
    }

    // FormDataからファイルを取得
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'ファイルが選択されていません' },
        { status: 400 }
      );
    }

    console.log(`📤 ${fileType}ファイルアップロード開始: ${file.name} (${file.size} bytes)`);

    // ファイルをSupabase Storageにアップロード
    const uploadResult = await uploadFile(file, fileType, user.id);

    if (!uploadResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: uploadResult.error || 'ファイルのアップロードに失敗しました' 
        },
        { status: 400 }
      );
    }

    console.log(`✅ ファイルアップロード成功: ${uploadResult.url}`);

    // データベースのユーザー情報を更新
    const updateData: any = {};
    switch (fileType) {
      case 'avatar':
        updateData.avatarUrl = uploadResult.url;
        break;
      case 'banner':
        updateData.bannerUrl = uploadResult.url;
        break;
      case 'clip':
        updateData.clipUrl = uploadResult.url;
        break;
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...updateData,
        updatedAt: new Date()
      },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        bannerUrl: true,
        clipUrl: true,
        updatedAt: true
      }
    });

    console.log(`✅ データベース更新完了: ${fileType} -> ${uploadResult.url}`);

    return NextResponse.json({
      success: true,
      message: `${fileType}が正常にアップロードされました`,
      data: {
        [fileType + 'Url']: uploadResult.url,
        user: updatedUser
      }
    });

  } catch (error) {
    console.error(`❌ ${params.type}アップロードエラー:`, error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'サーバーエラーが発生しました',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// ファイル削除エンドポイント
export async function DELETE(
  request: NextRequest,
  { params }: { params: { type: string } }
) {
  try {
    // 認証チェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, message: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.split(' ')[1];
    const supabase = createServerSupabaseClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: '無効な認証トークンです' },
        { status: 401 }
      );
    }

    const fileType = params.type as FileType;
    if (!['avatar', 'banner', 'clip'].includes(fileType)) {
      return NextResponse.json(
        { success: false, message: '無効なファイルタイプです' },
        { status: 400 }
      );
    }

    // Storage からファイル削除
    const { deleteUserFile } = await import('@/lib/storage');
    const deleteResult = await deleteUserFile(fileType, user.id);

    if (!deleteResult.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: deleteResult.error || 'ファイルの削除に失敗しました' 
        },
        { status: 400 }
      );
    }

    // データベースのURLをクリア
    const updateData: any = {};
    switch (fileType) {
      case 'avatar':
        updateData.avatarUrl = null;
        break;
      case 'banner':
        updateData.bannerUrl = null;
        break;
      case 'clip':
        updateData.clipUrl = null;
        break;
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...updateData,
        updatedAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: `${fileType}が正常に削除されました`
    });

  } catch (error) {
    console.error(`❌ ${params.type}削除エラー:`, error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'サーバーエラーが発生しました',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}