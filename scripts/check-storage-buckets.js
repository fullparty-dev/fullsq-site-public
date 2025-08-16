require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ 環境変数が設定されていません')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl)
  console.error('NEXT_PUBLIC_SUPABASE_ANON_KEY:', !!supabaseAnonKey)
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function checkStorageBuckets() {
  try {
    console.log('🔍 Supabase Storageバケットを確認中...')

    // バケット一覧を取得
    const { data: buckets, error } = await supabase.storage.listBuckets()

    if (error) {
      console.error('❌ バケット一覧の取得に失敗:', error.message)
      return
    }

    console.log('\n📦 既存のバケット:')
    if (buckets && buckets.length > 0) {
      buckets.forEach(bucket => {
        console.log(`  - ${bucket.name} (public: ${bucket.public})`)
      })
    } else {
      console.log('  (バケットがありません)')
    }

    // user-assetsバケットの詳細を確認
    console.log('\n🔍 user-assetsバケットの詳細:')
    const { data: userAssetsFiles, error: listError } = await supabase.storage
      .from('user-assets')
      .list('', { limit: 10 })

    if (listError) {
      console.log('  ❌ user-assetsバケットにアクセスできません:', listError.message)
    } else {
      console.log('  ✅ user-assetsバケットにアクセス可能')
      if (userAssetsFiles && userAssetsFiles.length > 0) {
        console.log('  📁 ファイル一覧:')
        userAssetsFiles.forEach(file => {
          console.log(`    - ${file.name} (${file.metadata?.size || 'unknown'} bytes)`)
        })
      } else {
        console.log('  📁 (ファイルがありません)')
      }
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

checkStorageBuckets()
