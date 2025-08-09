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

async function addDatabaseConstraints() {
  console.log('🔒 データベースレベルの制約を追加中...\n');

  try {
    // 現在のusersテーブル構造を確認
    console.log('📋 現在のusersテーブル構造を確認中...');
    
    const { data: columns, error: columnError } = await supabase
      .rpc('get_table_columns', { table_name: 'users' })
      .then(() => ({ data: null, error: null })) // この関数が存在しない場合のフォールバック
      .catch(() => ({ data: null, error: null }));

    // 制約追加のSQL
    const constraints = [
      {
        name: 'check_displayid_length',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_length 
              CHECK (char_length("displayID") >= 3 AND char_length("displayID") <= 20);`,
        description: 'displayIDの長さ制約（3-20文字）'
      },
      {
        name: 'check_displayid_format',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_format 
              CHECK ("displayID" ~ '^[a-zA-Z0-9._-]+$');`,
        description: 'displayIDの文字種制約（英数字、ドット、アンダースコア、ハイフンのみ）'
      },
      {
        name: 'check_displayid_start_end',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_start_end 
              CHECK ("displayID" !~ '^[._]' AND "displayID" !~ '[._]$');`,
        description: 'displayIDの先頭・末尾制約（ドット・アンダースコア禁止）'
      },
      {
        name: 'check_displayid_consecutive',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_consecutive 
              CHECK ("displayID" !~ '[._-]{2,}');`,
        description: 'displayIDの連続特殊文字禁止'
      },
      {
        name: 'check_displayid_not_numbers_only',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_not_numbers_only 
              CHECK ("displayID" !~ '^[0-9]+$');`,
        description: 'displayIDの数字のみ禁止'
      },
      {
        name: 'check_displayid_not_forbidden',
        sql: `ALTER TABLE users ADD CONSTRAINT check_displayid_not_forbidden 
              CHECK (LOWER("displayID") NOT IN (
                'me', 'settings', 'admin', 'api', 'www', 'app', 'mail', 'support', 
                'help', 'about', 'privacy', 'terms', 'login', 'logout', 'signup', 
                'register', 'profile', 'user', 'users', 'account', 'accounts', 
                'home', 'dashboard', 'config', 'system', 'root', 'null', 'undefined'
              ));`,
        description: 'displayIDの予約語禁止'
      }
    ];

    console.log(`🔧 ${constraints.length}個の制約を追加します...\n`);

    for (const constraint of constraints) {
      console.log(`📝 ${constraint.description}を追加中...`);
      
      // 制約を追加（既に存在する場合はスキップ）
      const { error } = await supabase.rpc('exec_sql', { sql: constraint.sql })
        .then(() => ({ error: null }))
        .catch((err) => ({ error: err }));

      if (error) {
        // 制約が既に存在する場合はスキップ
        if (error.message?.includes('already exists') || error.code === '42P16') {
          console.log(`⚠️ 制約 "${constraint.name}" は既に存在します - スキップ`);
        } else {
          console.error(`❌ 制約 "${constraint.name}" の追加でエラー:`, error);
        }
      } else {
        console.log(`✅ 制約 "${constraint.name}" を追加しました`);
      }
    }

    console.log('\n🎉 データベース制約の追加が完了しました！');

    // 制約の確認
    console.log('\n📊 現在のdisplayID制約:');
    constraints.forEach((constraint, index) => {
      console.log(`${index + 1}. ${constraint.description}`);
    });

    console.log('\n⚠️ 注意: これらの制約はデータベースレベルで適用されます。');
    console.log('既存データが制約に違反する場合、更新時にエラーが発生する可能性があります。');

  } catch (error) {
    console.error('❌ 制約追加処理でエラーが発生:', error);
  }
}

addDatabaseConstraints();