require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 環境変数が設定されていません')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function checkUserAssets() {
  try {
    console.log('🔍 user-assetsバケットの詳細を確認中...\n')

    // user-assetsバケットの情報を取得
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
    
    if (bucketError) {
      console.error('❌ バケット一覧の取得に失敗:', bucketError.message)
      return
    }

    const userAssetsBucket = buckets.find(b => b.name === 'user-assets')
    
    if (!userAssetsBucket) {
      console.log('❌ user-assetsバケットが見つかりません')
      return
    }

    console.log('📦 user-assetsバケット情報:')
    console.log(`  - ID: ${userAssetsBucket.id}`)
    console.log(`  - Public: ${userAssetsBucket.public}`)
    console.log(`  - File Size Limit: ${userAssetsBucket.fileSizeLimit || 'No limit'}`)
    console.log(`  - Allowed MIME Types: ${userAssetsBucket.allowedMimeTypes?.join(', ') || 'All types'}`)
    console.log(`  - Created: ${userAssetsBucket.createdAt}`)
    console.log(`  - Updated: ${userAssetsBucket.updatedAt}`)
    console.log('')

    // user-assetsバケット内のファイル一覧を取得
    console.log('📁 user-assetsバケット内のファイル:')
    
    const { data: files, error: listError } = await supabase.storage
      .from('user-assets')
      .list('', { limit: 100 })

    if (listError) {
      console.log(`  ❌ ファイル一覧の取得に失敗: ${listError.message}`)
    } else if (files && files.length > 0) {
      console.log(`  📋 ファイル数: ${files.length}`)
      files.forEach((file, index) => {
        console.log(`    ${index + 1}. ${file.name}`)
        console.log(`       - Size: ${file.metadata?.size || 'unknown'} bytes`)
        console.log(`       - Type: ${file.metadata?.mimetype || 'unknown'}`)
        console.log(`       - Updated: ${file.updatedAt || 'unknown'}`)
      })
    } else {
      console.log('  (ファイルがありません)')
    }

    // コードベースでの使用状況を確認
    console.log('\n🔍 コードベースでの使用状況:')
    
    const { execSync } = require('child_process')
    
    try {
      // user-assetsの使用箇所を検索
      const grepResult = execSync('grep -r "user-assets" src/ lib/ --include="*.ts" --include="*.tsx" --include="*.js" 2>/dev/null || echo "No matches found"', { encoding: 'utf8' })
      
      if (grepResult.includes('No matches found')) {
        console.log('  ❌ コードベースでuser-assetsは使用されていません')
      } else {
        console.log('  ✅ コードベースでuser-assetsが使用されています:')
        console.log(grepResult)
      }
    } catch (error) {
      console.log('  ❌ コードベース検索でエラーが発生しました')
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

checkUserAssets()
