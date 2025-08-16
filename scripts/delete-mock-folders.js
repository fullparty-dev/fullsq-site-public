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

async function deleteMockFolders() {
  try {
    console.log('🗑️ mockフォルダの削除を開始します...\n')

    const buckets = ['avatars', 'banners', 'clips']
    let totalDeleted = 0

    for (const bucketName of buckets) {
      console.log(`📁 バケット "${bucketName}" のmockフォルダを削除中...`)
      
      try {
        // mockフォルダ内のファイル一覧を取得
        const { data: files, error: listError } = await supabase.storage
          .from(bucketName)
          .list('mock', { limit: 100 })

        if (listError) {
          console.log(`  ❌ ファイル一覧の取得に失敗: ${listError.message}`)
          continue
        }

        if (!files || files.length === 0) {
          console.log(`  ℹ️ mockフォルダは既に空です`)
          continue
        }

        console.log(`  📋 削除対象ファイル数: ${files.length}`)

        // 各ファイルを削除
        for (const file of files) {
          const filePath = `mock/${file.name}`
          console.log(`    🗑️ 削除中: ${filePath}`)
          
          const { error: deleteError } = await supabase.storage
            .from(bucketName)
            .remove([filePath])

          if (deleteError) {
            console.log(`      ❌ 削除エラー: ${deleteError.message}`)
          } else {
            console.log(`      ✅ 削除完了: ${filePath}`)
            totalDeleted++
          }
        }

        console.log(`  ✅ ${bucketName} のmockフォルダ削除完了\n`)

      } catch (error) {
        console.log(`  ❌ エラー: ${error.message}`)
      }
    }

    console.log('🎉 mockフォルダの削除が完了しました！')
    console.log(`📊 削除されたファイル数: ${totalDeleted}`)

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

// 確認プロンプト
console.log('⚠️ このスクリプトは以下のmockフォルダを削除します:')
console.log('  - avatars/mock/')
console.log('  - banners/mock/')
console.log('  - clips/mock/')
console.log('')
console.log('続行しますか？ (y/N): ')

process.stdin.once('data', (data) => {
  const input = data.toString().trim().toLowerCase()
  if (input === 'y' || input === 'yes') {
    deleteMockFolders()
  } else {
    console.log('❌ 削除をキャンセルしました')
    process.exit(0)
  }
})
