import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

function createBackup() {
  try {
    console.log('🔄 データベースのバックアップを作成中...');
    
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL環境変数が設定されていません');
    }
    
    // Supabaseの接続URLを処理
    // DATABASE_DIRECT_URLが設定されている場合はそれを使用（IPv4対応のSession Pooler推奨）
    // なければDATABASE_URLからpgbouncerパラメータを削除して使用
    // 注意: 直接接続（db.*.supabase.co）はIPv6のみのため、GitHub ActionsではSession Pooler経由が推奨
    let cleanDatabaseUrl = process.env.DATABASE_DIRECT_URL;
    
    if (!cleanDatabaseUrl) {
      // DATABASE_URLからpgbouncerパラメータを削除
      // 接続プール経由（*.pooler.supabase.com）のURLをそのまま使用（IPv4対応）
      cleanDatabaseUrl = databaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
      
      // 接続プール経由のURLでない場合（直接接続URLの場合）は警告
      if (!cleanDatabaseUrl.includes('.pooler.supabase.com') && cleanDatabaseUrl.includes('.supabase.co')) {
        console.warn('⚠️  直接接続URLが検出されました。IPv6のみのため、GitHub Actionsでは接続できない可能性があります。');
        console.warn('💡 Session Pooler経由のURL（*.pooler.supabase.com）を使用するか、DATABASE_DIRECT_URLにSession Pooler URLを設定してください。');
      }
    } else {
      // pgbouncerパラメータを削除（pg_dumpが認識できないため）
      cleanDatabaseUrl = cleanDatabaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.sql.gz`;
    const backupPath = path.join('backups', backupFileName);
    
    // バックアップディレクトリが存在しない場合は作成
    if (!fs.existsSync('backups')) {
      fs.mkdirSync('backups');
    }
    
    console.log('📦 pg_dumpでデータベース全体をバックアップ中...');
    
    // pg_dumpでSQLダンプを取得し、gzipで圧縮して保存（シェルで直接パイプ）
    execSync(
      `pg_dump "${cleanDatabaseUrl}" --no-owner --no-acl --format=plain | gzip > "${backupPath}"`,
      { stdio: 'inherit', maxBuffer: 1024 * 1024 * 100 } // 100MB buffer
    );
    
    const fileStats = fs.statSync(backupPath);
    const fileSizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);
    
    console.log(`\\n✅ バックアップが完了しました！`);
    console.log(`📁 ファイル: ${backupPath}`);
    console.log(`📊 ファイルサイズ: ${fileSizeMB} MB`);
    console.log(`🕐 作成時刻: ${new Date().toISOString()}`);
    
  } catch (error) {
    console.error('❌ バックアップ作成中にエラーが発生しました:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('pg_dump') || error.message.includes('command not found')) {
        console.error('💡 pg_dumpまたはgzipが見つかりません。postgresql-clientとgzipがインストールされているか確認してください。');
      }
    }
    
    process.exit(1);
  }
}

createBackup();
