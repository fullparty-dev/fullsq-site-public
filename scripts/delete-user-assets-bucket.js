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

async function deleteUserAssetsBucket() {
  try {
    console.log('🗑️ user-assetsバケットの削除を開始します...\n')

    // バケット内のファイルを確認
    console.log('📁 user-assetsバケット内のファイルを確認中...')
    
    const { data: files, error: listError } = await supabase.storage
      .from('user-assets')
      .list('', { limit: 100 })

    if (listError) {
      console.log(`  ❌ ファイル一覧の取得に失敗: ${listError.message}`)
      return
    }

    if (files && files.length > 0) {
      console.log(`  ⚠️ バケット内に${files.length}個のファイルが存在します`)
      console.log('  ❌ ファイルが存在するため削除を中止します')
      return
    } else {
      console.log('  ✅ バケット内にファイルはありません')
    }

    // バケットを削除
    console.log('\n🗑️ user-assetsバケットを削除中...')
    
    const { error: deleteError } = await supabase.storage.deleteBucket('user-assets')

    if (deleteError) {
      console.error(`❌ バケット削除に失敗: ${deleteError.message}`)
      return
    }

    console.log('✅ user-assetsバケットの削除が完了しました！')

    // 削除確認
    console.log('\n🔍 削除確認中...')
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
    
    if (bucketError) {
      console.log('❌ バケット一覧の取得に失敗')
      return
    }

    const userAssetsBucket = buckets.find(b => b.name === 'user-assets')
    
    if (userAssetsBucket) {
      console.log('❌ バケットがまだ存在しています')
    } else {
      console.log('✅ バケットが正常に削除されました')
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

// 確認プロンプト
console.log('⚠️ このスクリプトはuser-assetsバケットを削除します')
console.log('')
console.log('user-assetsバケットの状況:')
console.log('  - ファイル数: 0個')
console.log('  - コードベースでの使用: なし')
console.log('  - 他のバケットで代替可能: はい')
console.log('')
console.log('続行しますか？ (y/N): ')

process.stdin.once('data', (data) => {
  const input = data.toString().trim().toLowerCase()
  if (input === 'y' || input === 'yes') {
    deleteUserAssetsBucket()
  } else {
    console.log('❌ 削除をキャンセルしました')
    process.exit(0)
  }
})
