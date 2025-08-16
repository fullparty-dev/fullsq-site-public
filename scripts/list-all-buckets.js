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

async function listAllBuckets() {
  try {
    console.log('🔍 全てのSupabase Storageバケットを確認中...')

    // Service Role Keyでバケット一覧を取得
    const { data: buckets, error } = await supabase.storage.listBuckets()

    if (error) {
      console.error('❌ バケット一覧の取得に失敗:', error.message)
      return
    }

    console.log('\n📦 全てのバケット:')
    if (buckets && buckets.length > 0) {
      buckets.forEach((bucket, index) => {
        console.log(`  ${index + 1}. ${bucket.name}`)
        console.log(`     - ID: ${bucket.id}`)
        console.log(`     - Public: ${bucket.public}`)
        console.log(`     - File Size Limit: ${bucket.fileSizeLimit || 'No limit'}`)
        console.log(`     - Allowed MIME Types: ${bucket.allowedMimeTypes?.join(', ') || 'All types'}`)
        console.log(`     - Created: ${bucket.createdAt}`)
        console.log(`     - Updated: ${bucket.updatedAt}`)
        console.log('')
      })
    } else {
      console.log('  (バケットがありません)')
    }

    // 各バケットの詳細情報を確認
    if (buckets && buckets.length > 0) {
      console.log('🔍 各バケットの詳細確認:')
      for (const bucket of buckets) {
        console.log(`\n📁 バケット "${bucket.name}" のファイル一覧:`)
        
        try {
          const { data: files, error: listError } = await supabase.storage
            .from(bucket.name)
            .list('', { limit: 10 })

          if (listError) {
            console.log(`  ❌ ファイル一覧の取得に失敗: ${listError.message}`)
          } else if (files && files.length > 0) {
            files.forEach((file, index) => {
              console.log(`    ${index + 1}. ${file.name}`)
              console.log(`       - Size: ${file.metadata?.size || 'unknown'} bytes`)
              console.log(`       - Type: ${file.metadata?.mimetype || 'unknown'}`)
              console.log(`       - Updated: ${file.updatedAt}`)
            })
          } else {
            console.log('    (ファイルがありません)')
          }
        } catch (error) {
          console.log(`  ❌ エラー: ${error.message}`)
        }
      }
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

listAllBuckets()
