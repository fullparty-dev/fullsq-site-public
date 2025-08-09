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

async function createClipsBucket() {
  console.log('📁 clipsバケットを作成中...');

  try {
    // clipsバケットを作成（より小さなサイズ制限で）
    const { error: createError } = await supabase.storage.createBucket('clips', {
      public: true,
      fileSizeLimit: 50 * 1024 * 1024, // 50MBに制限を下げる
      allowedMimeTypes: ['video/mp4', 'video/webm', 'video/quicktime']
    });

    if (createError) {
      console.error('❌ clipsバケット作成エラー:', createError);
    } else {
      console.log('✅ clipsバケット作成完了');
    }

  } catch (error) {
    console.error('❌ バケット作成でエラー:', error);
  }
}

createClipsBucket();