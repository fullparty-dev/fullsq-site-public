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

async function checkMockFolders() {
  try {
    console.log('🔍 mockフォルダの詳細を確認中...\n')

    const buckets = ['avatars', 'banners', 'clips']

    for (const bucketName of buckets) {
      console.log(`📁 バケット "${bucketName}" のmockフォルダ:`)
      
      try {
        // mockフォルダ内のファイル一覧を取得
        const { data: files, error } = await supabase.storage
          .from(bucketName)
          .list('mock', { limit: 100 })

        if (error) {
          console.log(`  ❌ エラー: ${error.message}`)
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
      } catch (error) {
        console.log(`  ❌ エラー: ${error.message}`)
      }
      console.log('')
    }

    // データベースでmockユーザーを確認
    console.log('👥 データベースのmockユーザー確認:')
    const { PrismaClient } = require('@prisma/client')
    const prisma = new PrismaClient()

    try {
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
      })

      console.log(`  📊 mockユーザー数: ${mockUsers.length}`)
      
      if (mockUsers.length > 0) {
        mockUsers.forEach((user, index) => {
          console.log(`    ${index + 1}. ${user.name} (${user.displayID})`)
          console.log(`       - Avatar: ${user.avatarUrl || 'なし'}`)
          console.log(`       - Banner: ${user.bannerUrl || 'なし'}`)
          console.log(`       - Clip: ${user.clipUrl || 'なし'}`)
        })
      }

      await prisma.$disconnect()
    } catch (error) {
      console.log(`  ❌ データベースエラー: ${error.message}`)
    }

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
  }
}

checkMockFolders()
