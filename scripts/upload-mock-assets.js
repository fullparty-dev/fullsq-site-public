require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// Supabaseクライアント（管理者権限）
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// ファイル情報
const MOCK_FILES = {
  avatar: {
    path: 'public/mock/avatar.png',
    bucket: 'avatars',
    mimeType: 'image/png'
  },
  banner: {
    path: 'public/mock/banner.png', 
    bucket: 'banners',
    mimeType: 'image/png'
  },
  clip: {
    path: 'public/mock/clip.mp4',
    bucket: 'clips',
    mimeType: 'video/mp4'
  }
};

/**
 * ファイルをSupabase Storageにアップロード
 */
async function uploadFileToStorage(filePath, bucket, fileName, mimeType) {
  try {
    // ファイルが存在するかチェック
    if (!fs.existsSync(filePath)) {
      console.log(`⚠️ ファイルが見つかりません: ${filePath}`);
      return null;
    }

    // ファイルを読み込み
    const fileBuffer = fs.readFileSync(filePath);
    const file = new File([fileBuffer], path.basename(filePath), { type: mimeType });

    console.log(`📤 アップロード中: ${fileName} (${fileBuffer.length} bytes)`);

    // Storageにアップロード
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, fileBuffer, {
        cacheControl: '3600',
        upsert: true,
        contentType: mimeType
      });

    if (error) {
      console.error(`❌ アップロードエラー (${fileName}):`, error);
      return null;
    }

    // パブリックURLを取得
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    console.log(`✅ アップロード完了: ${urlData.publicUrl}`);
    return urlData.publicUrl;

  } catch (error) {
    console.error(`❌ ファイル処理エラー (${fileName}):`, error);
    return null;
  }
}

/**
 * メインアップロード処理
 */
async function uploadMockAssets() {
  console.log('📁 モックアセットをSupabase Storageにアップロード開始...\n');

  try {
    // アップロードされたファイルのURL
    const uploadedUrls = {};

    // 各ファイルをアップロード
    for (const [fileType, fileInfo] of Object.entries(MOCK_FILES)) {
      console.log(`\n🔄 ${fileType}ファイルの処理中...`);
      
      const fileName = `mock/${path.basename(fileInfo.path)}`;
      const uploadedUrl = await uploadFileToStorage(
        fileInfo.path,
        fileInfo.bucket,
        fileName,
        fileInfo.mimeType
      );

      if (uploadedUrl) {
        uploadedUrls[fileType] = uploadedUrl;
      }
    }

    console.log('\n📊 アップロード結果:');
    Object.entries(uploadedUrls).forEach(([type, url]) => {
      console.log(`  ${type}: ${url}`);
    });

    // データベースのモックユーザーを更新
    console.log('\n💾 データベースのユーザー情報を更新中...');

    // モックユーザーを取得（specialFlagsに'mock_user'が含まれるユーザー）
    const mockUsers = await prisma.user.findMany({
      include: {
        account: true
      },
      where: {
        account: {
          specialFlags: {
            has: 'mock_user'
          }
        }
      }
    });

    console.log(`📋 見つかったモックユーザー: ${mockUsers.length}人`);

    // 各モックユーザーのURLを更新
    for (const user of mockUsers) {
      console.log(`\n👤 ユーザー更新中: ${user.name}`);

      const updateData = {};
      
      // アバターURLを更新（既存がローカルパスの場合のみ）
      if (user.avatarUrl?.startsWith('/mock/') && uploadedUrls.avatar) {
        updateData.avatarUrl = uploadedUrls.avatar;
        console.log(`  🖼️ アバターURL更新: ${uploadedUrls.avatar}`);
      }

      // バナーURLを更新（既存がローカルパスの場合のみ）
      if (user.bannerUrl?.startsWith('/mock/') && uploadedUrls.banner) {
        updateData.bannerUrl = uploadedUrls.banner;
        console.log(`  🎨 バナーURL更新: ${uploadedUrls.banner}`);
      }

      // クリップURLを更新（既存がローカルパスの場合のみ）
      if (user.clipUrl?.startsWith('/mock/') && uploadedUrls.clip) {
        updateData.clipUrl = uploadedUrls.clip;
        console.log(`  🎬 クリップURL更新: ${uploadedUrls.clip}`);
      }

      // データベースを更新
      if (Object.keys(updateData).length > 0) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            ...updateData,
            updatedAt: new Date()
          }
        });
        console.log(`  ✅ ${user.name} の情報更新完了`);
      } else {
        console.log(`  ℹ️ ${user.name} は更新不要`);
      }
    }

    console.log('\n🎉 全てのモックアセットのアップロードと更新が完了しました！');
    
    console.log('\n📈 結果サマリー:');
    console.log(`  • アップロードファイル数: ${Object.keys(uploadedUrls).length}`);
    console.log(`  • 更新ユーザー数: ${mockUsers.length}`);
    console.log(`  • 利用可能なStorage URL: Supabase Dashboard で確認可能`);

  } catch (error) {
    console.error('❌ アップロード処理でエラーが発生:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
uploadMockAssets();