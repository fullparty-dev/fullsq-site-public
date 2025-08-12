require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const path = require('path');

function setDeployTime() {
  console.log('🕐 デプロイ時刻を設定中...');

  try {
    // 現在時刻をJSTで取得
    const now = new Date();
    const jstTime = new Intl.DateTimeFormat('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(now);

    // ISO形式の時刻も保存（より正確な時刻管理のため）
    const isoTime = now.toISOString();

    console.log(`📅 デプロイ時刻: ${jstTime} (JST)`);
    console.log(`📅 ISO時刻: ${isoTime}`);

    // .env.localファイルを読み込み
    const envPath = path.join(process.cwd(), '.env.local');
    let envContent = '';

    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    // 既存のNEXT_PUBLIC_DEPLOY_TIMEを削除または更新
    const lines = envContent.split('\n');
    const filteredLines = lines.filter(line => !line.startsWith('NEXT_PUBLIC_DEPLOY_TIME='));
    
    // 新しいデプロイ時刻を追加
    filteredLines.push(`NEXT_PUBLIC_DEPLOY_TIME=${isoTime}`);

    // ファイルに書き込み
    fs.writeFileSync(envPath, filteredLines.join('\n'));

    console.log('✅ デプロイ時刻を .env.local に設定しました');
    console.log('📝 環境変数: NEXT_PUBLIC_DEPLOY_TIME');

    // package.jsonのscriptsセクションにデプロイ時刻設定を追加する例
    console.log('\n📋 デプロイ時の使用方法:');
    console.log('1. デプロイ前にこのスクリプトを実行:');
    console.log('   node scripts/set-deploy-time.js');
    console.log('2. その後、通常通りデプロイを実行');

  } catch (error) {
    console.error('❌ デプロイ時刻設定でエラーが発生:', error);
    process.exit(1);
  }
}

setDeployTime();
