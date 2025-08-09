require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

// Supabaseクライアント（管理者権限）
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

async function addDisplayIdColumn() {
  console.log('🔧 displayIDカラムをusersテーブルに追加中...\n');

  try {
    // 1. まずdisplayIDカラムを追加（NULL許可）
    console.log('📝 displayIDカラムを追加（一時的にNULL許可）...');
    const { error: addColumnError } = await supabase.rpc('sql', {
      query: `ALTER TABLE users ADD COLUMN IF NOT EXISTS "displayID" TEXT;`
    });

    if (addColumnError) {
      console.error('❌ カラム追加エラー:', addColumnError);
      return;
    }
    console.log('✅ displayIDカラム追加完了');

    // 2. 既存ユーザーのdisplayIDを設定
    console.log('\n👥 既存ユーザーのdisplayIDを設定中...');
    
    // 全ユーザーを取得
    const { data: users, error: fetchError } = await supabase
      .from('users')
      .select('id, name');

    if (fetchError) {
      console.error('❌ ユーザー取得エラー:', fetchError);
      return;
    }

    console.log(`📋 見つかったユーザー: ${users.length}人`);

    // 各ユーザーにdisplayIDを設定
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const displayID = `P${i + 1}`; // P1, P2, P3...
      
      const { error: updateError } = await supabase
        .from('users')
        .update({ displayID: displayID })
        .eq('id', user.id);

      if (updateError) {
        console.error(`❌ ${user.name} の更新エラー:`, updateError);
      } else {
        console.log(`✅ ${user.name} → displayID: ${displayID}`);
      }
    }

    // 3. displayIDをユニーク制約付きでNOT NULLに変更
    console.log('\n🔒 displayIDにユニーク制約とNOT NULL制約を追加中...');
    
    const { error: constraintError } = await supabase.rpc('sql', {
      query: `
        ALTER TABLE users 
        ALTER COLUMN "displayID" SET NOT NULL,
        ADD CONSTRAINT users_displayid_unique UNIQUE ("displayID");
      `
    });

    if (constraintError) {
      console.error('❌ 制約追加エラー:', constraintError);
      // 制約追加に失敗した場合、個別に実行
      console.log('🔄 個別に制約を追加中...');
      
      const { error: notNullError } = await supabase.rpc('sql', {
        query: `ALTER TABLE users ALTER COLUMN "displayID" SET NOT NULL;`
      });
      
      if (notNullError) {
        console.error('❌ NOT NULL制約エラー:', notNullError);
      } else {
        console.log('✅ NOT NULL制約追加完了');
      }
      
      const { error: uniqueError } = await supabase.rpc('sql', {
        query: `ALTER TABLE users ADD CONSTRAINT users_displayid_unique UNIQUE ("displayID");`
      });
      
      if (uniqueError) {
        console.error('❌ UNIQUE制約エラー:', uniqueError);
      } else {
        console.log('✅ UNIQUE制約追加完了');
      }
    } else {
      console.log('✅ 制約追加完了');
    }

    console.log('\n🎉 displayIDの設定が完了しました！');

    // 最終確認
    const { data: finalUsers, error: finalError } = await supabase
      .from('users')
      .select('id, displayID, name');

    if (!finalError && finalUsers) {
      console.log('\n📊 最終結果:');
      finalUsers.forEach(user => {
        console.log(`  ${user.displayID} - ${user.name}`);
      });
    }

  } catch (error) {
    console.error('❌ 処理中にエラーが発生:', error);
  }
}

addDisplayIdColumn();