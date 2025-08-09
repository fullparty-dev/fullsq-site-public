require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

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

// バケット設定
const BUCKETS = [
  { name: 'avatars', maxSize: 5 * 1024 * 1024, allowedTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  { name: 'banners', maxSize: 10 * 1024 * 1024, allowedTypes: ['image/jpeg', 'image/png', 'image/webp'] },
  { name: 'clips', maxSize: 100 * 1024 * 1024, allowedTypes: ['video/mp4', 'video/webm', 'video/quicktime'] }
];

async function initStorageBuckets() {
  console.log('🗄️ Supabase Storageバケットの初期化を開始...\n');

  try {
    // 既存バケット一覧を取得
    const { data: existingBuckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      console.error('❌ バケット一覧取得エラー:', listError);
      return;
    }

    console.log('📋 既存バケット:', existingBuckets?.map(b => b.name).join(', ') || 'なし');

    // 各バケットを作成
    for (const bucket of BUCKETS) {
      const bucketExists = existingBuckets?.some(b => b.name === bucket.name);

      if (bucketExists) {
        console.log(`✅ バケット "${bucket.name}" は既に存在します`);
      } else {
        console.log(`📁 バケット "${bucket.name}" を作成中...`);
        
        const { error: createError } = await supabase.storage.createBucket(bucket.name, {
          public: true,
          fileSizeLimit: bucket.maxSize,
          allowedMimeTypes: bucket.allowedTypes
        });

        if (createError) {
          console.error(`❌ バケット "${bucket.name}" 作成エラー:`, createError);
        } else {
          console.log(`✅ バケット "${bucket.name}" 作成完了`);
        }
      }
    }

    console.log('\n✅ Supabase Storageバケットの初期化が完了しました！');
    
    console.log('\n📁 利用可能なバケット:');
    console.log('  - avatars (アバター画像用、最大5MB)');
    console.log('  - banners (バナー画像用、最大10MB)');
    console.log('  - clips (ゲームクリップ動画用、最大100MB)');
    
    console.log('\n🔧 使用方法:');
    console.log('  POST /api/upload/avatar - アバター画像アップロード');
    console.log('  POST /api/upload/banner - バナー画像アップロード');
    console.log('  POST /api/upload/clip - クリップ動画アップロード');
    console.log('  DELETE /api/upload/[type] - ファイル削除');

  } catch (error) {
    console.error('❌ バケット初期化エラー:', error);
    process.exit(1);
  }
}

initStorageBuckets();