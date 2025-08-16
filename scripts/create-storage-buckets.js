require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 環境変数が設定されていません')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl)
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey)
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function createStorageBuckets() {
  try {
    console.log('🚀 Supabase Storageバケットの作成を開始...')

    // バケット設定
    const buckets = [
      {
        name: 'user-assets',
        public: true,
        fileSizeLimit: 50 * 1024 * 1024, // 50MB
        allowedMimeTypes: [
          'image/jpeg',
          'image/png', 
          'image/webp',
          'video/mp4',
          'video/webm',
          'video/ogg'
        ]
      }
    ]

    for (const bucketConfig of buckets) {
      console.log(`\n📦 バケット "${bucketConfig.name}" を作成中...`)
      
      const { data, error } = await supabase.storage.createBucket(bucketConfig.name, {
        public: bucketConfig.public,
        fileSizeLimit: bucketConfig.fileSizeLimit,
        allowedMimeTypes: bucketConfig.allowedMimeTypes
      })

      if (error) {
        if (error.message.includes('already exists')) {
          console.log(`✅ バケット "${bucketConfig.name}" は既に存在します`)
        } else {
          console.error(`❌ バケット "${bucketConfig.name}" の作成に失敗:`, error.message)
        }
      } else {
        console.log(`✅ バケット "${bucketConfig.name}" を作成しました`)
      }
    }

    console.log('\n🎉 バケット作成が完了しました！')

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

createStorageBuckets()
