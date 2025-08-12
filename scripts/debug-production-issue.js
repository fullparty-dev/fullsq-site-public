require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const prisma = new PrismaClient();

// Supabaseクライアント（Service Role Key使用）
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

async function debugProductionIssue() {
  console.log('🔍 本番環境問題のデバッグ開始...\n');

  try {
    // 1. 環境変数の確認
    console.log('📋 環境変数確認:');
    console.log('  NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL ? '✅ 設定済み' : '❌ 未設定');
    console.log('  NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✅ 設定済み' : '❌ 未設定');
    console.log('  SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ 設定済み' : '❌ 未設定');
    console.log('  DATABASE_URL:', process.env.DATABASE_URL ? '✅ 設定済み' : '❌ 未設定');
    console.log('  NODE_ENV:', process.env.NODE_ENV || '未設定');

    // 2. Supabase接続テスト
    console.log('\n🔗 Supabase接続テスト...');
    try {
      const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
      if (authError) {
        console.error('❌ Supabase接続エラー:', authError);
      } else {
        console.log(`✅ Supabase接続成功: ${authUsers.users.length}人のユーザーを確認`);
      }
    } catch (error) {
      console.error('❌ Supabase接続エラー:', error);
    }

    // 3. Prisma接続テスト
    console.log('\n🗄️ Prisma接続テスト...');
    try {
      const userCount = await prisma.user.count();
      console.log(`✅ Prisma接続成功: ${userCount}人のユーザーを確認`);
    } catch (error) {
      console.error('❌ Prisma接続エラー:', error);
    }

    // 4. 特定ユーザーの詳細確認
    console.log('\n👤 特定ユーザーの詳細確認...');
    const targetUserId = '6be47d40-32c1-44c9-bcb0-fa022a78f262'; // tasu9ex
    
    try {
      // Supabase Authでの確認
      const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(targetUserId);
      if (authError) {
        console.error('❌ Supabase Authユーザー取得エラー:', authError);
      } else {
        console.log('✅ Supabase Authユーザー:', {
          id: authUser.user.id,
          email: authUser.user.email,
          email_confirmed_at: authUser.user.email_confirmed_at,
          created_at: authUser.user.created_at
        });
      }

      // Prismaでの確認
      const dbUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          account: true,
          gameProfile: true,
          settings: true,
          profile: true,
        },
      });

      if (!dbUser) {
        console.error('❌ Prismaでユーザーが見つかりません');
      } else {
        console.log('✅ Prismaユーザー:', {
          id: dbUser.id,
          displayID: dbUser.displayID,
          name: dbUser.name,
          account: dbUser.account ? '存在' : 'なし',
          gameProfile: dbUser.gameProfile ? '存在' : 'なし',
          settings: dbUser.settings ? '存在' : 'なし',
          profile: dbUser.profile ? '存在' : 'なし'
        });
      }
    } catch (error) {
      console.error('❌ ユーザー詳細確認エラー:', error);
    }

    // 5. データベーススキーマ確認
    console.log('\n📊 データベーススキーマ確認...');
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          displayID: true,
          name: true,
          account: { select: { userId: true } },
          gameProfile: { select: { userId: true } },
          settings: { select: { userId: true } },
          profile: { select: { userId: true } },
        },
        take: 3
      });

      console.log('📋 ユーザーデータ構造:');
      users.forEach((user, index) => {
        console.log(`  ${index + 1}. ${user.displayID} (${user.name})`);
        console.log(`     - account: ${user.account ? '✅' : '❌'}`);
        console.log(`     - gameProfile: ${user.gameProfile ? '✅' : '❌'}`);
        console.log(`     - settings: ${user.settings ? '✅' : '❌'}`);
        console.log(`     - profile: ${user.profile ? '✅' : '❌'}`);
      });
    } catch (error) {
      console.error('❌ スキーマ確認エラー:', error);
    }

  } catch (error) {
    console.error('❌ デバッグ処理でエラーが発生:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugProductionIssue();
