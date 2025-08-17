const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');

const prisma = new PrismaClient();

// Supabaseクライアントの初期化
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ 環境変数が設定されていません');
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function initializeLoginCount() {
  try {
    console.log('🔄 ログイン回数の初期化を開始します...');

    // すべてのユーザーを取得
    const users = await prisma.user.findMany({
      include: {
        account: true
      }
    });

    console.log(`📊 対象ユーザー数: ${users.length}`);

    let updatedCount = 0;
    let errorCount = 0;

    for (const user of users) {
      try {
        // Supabase Authからユーザーの最終ログイン情報を取得
        const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(user.id);
        
        if (authError) {
          console.warn(`⚠️ ユーザー ${user.displayID} (${user.id}) のAuth情報取得に失敗:`, authError.message);
          continue;
        }

        // ログイン回数を推定（最終ログイン日時がある場合は1回以上ログインしていると仮定）
        let estimatedLoginCount = 0;
        if (authUser.user.last_sign_in_at) {
          estimatedLoginCount = 1;
        }

        // 既存のloginCountが0より大きい場合はそのまま保持
        const currentLoginCount = user.account?.loginCount || 0;
        const finalLoginCount = currentLoginCount > 0 ? currentLoginCount : estimatedLoginCount;

        // ユーザーアカウントを更新
        await prisma.userAccount.upsert({
          where: { userId: user.id },
          update: {
            loginCount: finalLoginCount,
            lastLoginAt: authUser.user.last_sign_in_at ? new Date(authUser.user.last_sign_in_at) : null,
            firstLoginAt: authUser.user.created_at ? new Date(authUser.user.created_at) : null
          },
          create: {
            userId: user.id,
            accountStatus: 'active',
            planType: 'free',
            coinBalance: 0,
            role: 'user',
            accountRestrictionLevel: 'none',
            specialFlags: [],
            promoCodeHistory: [],
            loginCount: finalLoginCount,
            lastLoginAt: authUser.user.last_sign_in_at ? new Date(authUser.user.last_sign_in_at) : null,
            firstLoginAt: authUser.user.created_at ? new Date(authUser.user.created_at) : null
          }
        });

        console.log(`✅ ${user.displayID}: ${finalLoginCount}回 (最終ログイン: ${authUser.user.last_sign_in_at || 'なし'})`);
        updatedCount++;

      } catch (error) {
        console.error(`❌ ユーザー ${user.displayID} (${user.id}) の更新に失敗:`, error.message);
        errorCount++;
      }
    }

    console.log('\n📈 初期化完了!');
    console.log(`✅ 更新成功: ${updatedCount}件`);
    console.log(`❌ エラー: ${errorCount}件`);

  } catch (error) {
    console.error('❌ 初期化中にエラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
initializeLoginCount();
