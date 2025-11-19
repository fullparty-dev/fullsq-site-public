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
    
    // Supabaseの接続プール形式を直接接続形式に変換
    let cleanDatabaseUrl = databaseUrl;
    
    // pgbouncerパラメータを削除（pg_dumpが認識できないため）
    cleanDatabaseUrl = cleanDatabaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
    
    // Supabase接続プーラー（*.pooler.supabase.com）を直接接続用に変換
    // pooler経由の場合は、poolerを削除して直接接続用ホストに変換
    // 例: aws-0-ap-northeast-1.pooler.supabase.com → aws-0-ap-northeast-1.supabase.co
    cleanDatabaseUrl = cleanDatabaseUrl.replace(/\.pooler\.supabase\.com/g, '.supabase.co');
    
    // 接続プール用のポート（6543）を直接接続用ポート（5432）に変換
    cleanDatabaseUrl = cleanDatabaseUrl.replace(/:6543\//g, ':5432/').replace(/:6543$/g, ':5432');
    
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
