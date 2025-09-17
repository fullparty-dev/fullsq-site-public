import { createServerSupabaseClient } from '../src/lib/supabase'
import { prisma } from '../src/lib/prisma'

async function investigateUserSync() {
  console.log('🔍 ユーザー同期状況の調査を開始します...\n')

  try {
    // Supabase Authから全ユーザーを取得
    const supabase = createServerSupabaseClient()
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Supabase Auth ユーザー取得エラー:', authError)
      return
    }

    // データベースから全ユーザーを取得
    const dbUsers = await prisma.user.findMany({
      select: { 
        id: true, 
        displayID: true, 
        name: true, 
        createdAt: true,
        deletedAt: true
      }
    })

    console.log('📊 基本統計:')
    console.log(`- Supabase Auth ユーザー数: ${authUsers.users.length}`)
    console.log(`- データベース ユーザー数: ${dbUsers.length}`)
    console.log(`- 削除済みユーザー数: ${dbUsers.filter(u => u.deletedAt).length}`)
    console.log(`- アクティブユーザー数: ${dbUsers.filter(u => !u.deletedAt).length}\n`)

    // Supabase AuthのユーザーIDセット
    const authUserIds = new Set(authUsers.users.map(u => u.id))
    
    // データベースのユーザーIDセット
    const dbUserIds = new Set(dbUsers.map(u => u.id))

    // DBにあってSupabase Authにないユーザー（Supabase Authの方が少ない場合）
    const dbOnlyUsers = dbUsers.filter(user => !authUserIds.has(user.id))
    
    // Supabase AuthにあってDBにないユーザー（DBの方が少ない場合）
    const authOnlyUsers = authUsers.users.filter(user => !dbUserIds.has(user.id))

    console.log('🔍 詳細分析:')
    
    if (dbOnlyUsers.length > 0) {
      console.log(`\n⚠️  DBにあってSupabase Authにないユーザー (${dbOnlyUsers.length}人):`)
      console.log('='.repeat(60))
      dbOnlyUsers.forEach((user, index) => {
        console.log(`${index + 1}. ID: ${user.id}`)
        console.log(`   DisplayID: ${user.displayID}`)
        console.log(`   Name: ${user.name}`)
        console.log(`   Created: ${user.createdAt.toISOString()}`)
        console.log(`   Deleted: ${user.deletedAt ? user.deletedAt.toISOString() : 'No'}`)
        console.log('')
      })
    }

    if (authOnlyUsers.length > 0) {
      console.log(`\n⚠️  Supabase AuthにあってDBにないユーザー (${authOnlyUsers.length}人):`)
      console.log('='.repeat(60))
      authOnlyUsers.forEach((user, index) => {
        console.log(`${index + 1}. ID: ${user.id}`)
        console.log(`   Email: ${user.email || 'No email'}`)
        console.log(`   Created: ${user.created_at}`)
        console.log(`   Email Confirmed: ${user.email_confirmed_at || 'No'}`)
        console.log(`   Last Sign In: ${user.last_sign_in_at || 'Never'}`)
        console.log('')
      })
    }

    // 削除済みユーザーの分析
    const deletedUsers = dbUsers.filter(u => u.deletedAt)
    if (deletedUsers.length > 0) {
      console.log(`\n🗑️  削除済みユーザーの分析 (${deletedUsers.length}人):`)
      console.log('='.repeat(60))
      
      // 削除済みユーザーのうち、Supabase Authにまだ存在するもの
      const deletedButStillInAuth = deletedUsers.filter(user => authUserIds.has(user.id))
      
      if (deletedButStillInAuth.length > 0) {
        console.log(`⚠️  削除済みだがSupabase Authに残っているユーザー (${deletedButStillInAuth.length}人):`)
        deletedButStillInAuth.forEach((user, index) => {
          console.log(`${index + 1}. ID: ${user.id} (${user.displayID}) - 削除日: ${user.deletedAt?.toISOString()}`)
        })
      } else {
        console.log('✅ 削除済みユーザーはSupabase Authからも適切に削除されています')
      }
    }

    // メール認証状況の分析
    console.log(`\n📧 メール認証状況の分析:`)
    console.log('='.repeat(60))
    
    const emailConfirmed = authUsers.users.filter(u => u.email_confirmed_at).length
    const emailNotConfirmed = authUsers.users.length - emailConfirmed
    
    console.log(`- メール認証済み: ${emailConfirmed}人`)
    console.log(`- メール認証未完了: ${emailNotConfirmed}人`)
    
    if (emailNotConfirmed > 0) {
      console.log('\n📋 メール認証未完了のユーザー:')
      authUsers.users
        .filter(u => !u.email_confirmed_at)
        .forEach((user, index) => {
          console.log(`${index + 1}. ${user.email || 'No email'} (ID: ${user.id})`)
        })
    }

    // 最終的な推奨アクション
    console.log(`\n🎯 推奨アクション:`)
    console.log('='.repeat(60))
    
    if (dbOnlyUsers.length > 0) {
      console.log(`1. DBにあってSupabase Authにないユーザー (${dbOnlyUsers.length}人) について:`)
      console.log('   - これらは手動でDBに作成されたユーザーの可能性があります')
      console.log('   - または、Supabase Authから削除されたユーザーです')
      console.log('   - 必要に応じてSupabase Authにユーザーを作成するか、DBから削除を検討してください')
    }
    
    if (authOnlyUsers.length > 0) {
      console.log(`2. Supabase AuthにあってDBにないユーザー (${authOnlyUsers.length}人) について:`)
      console.log('   - これらはメール認証済みだがDBにユーザー情報が作成されていないユーザーです')
      console.log('   - 管理者画面で手動でユーザー情報を作成するか、ユーザーに再ログインを促してください')
    }

    if (dbOnlyUsers.length === 0 && authOnlyUsers.length === 0) {
      console.log('✅ ユーザー同期は正常です！')
    }

  } catch (error) {
    console.error('❌ 調査中にエラーが発生しました:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// スクリプト実行
investigateUserSync()
  .then(() => {
    console.log('\n🏁 調査完了')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ スクリプト実行エラー:', error)
    process.exit(1)
  })
