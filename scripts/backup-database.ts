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
      try {
        // DATABASE_URLから接続情報を抽出
        const urlObj = new URL(databaseUrl);
        const user = urlObj.username;
        const password = urlObj.password;
        const host = urlObj.hostname;
        const port = urlObj.port || '5432';
        const database = urlObj.pathname.replace(/^\//, '') || 'postgres';
        
        // 接続プール経由（*.pooler.supabase.com）の場合、ユーザー名をSession Pooler形式に変換
        let sessionUser = user;
        if (host.includes('.pooler.supabase.com')) {
          // プロジェクト参照IDを取得
          let projectRef = process.env.SUPABASE_PROJECT_REF;
          
          if (!projectRef && process.env.NEXT_PUBLIC_SUPABASE_URL) {
            // NEXT_PUBLIC_SUPABASE_URLからプロジェクト参照IDを抽出
            const supabaseUrlMatch = process.env.NEXT_PUBLIC_SUPABASE_URL.match(/https?:\/\/([^.]+)\.supabase\.co/);
            if (supabaseUrlMatch) {
              projectRef = supabaseUrlMatch[1];
            }
          }
          
          // プロジェクト参照IDが見つからない場合は、画面から確認済みの値を使用
          if (!projectRef) {
            projectRef = 'ipiihjvyizmhbssctcny'; // 画面から確認済みのプロジェクト参照ID
          }
          
          if (projectRef && !user.includes('.')) {
            // ユーザー名がプロジェクト参照IDを含んでいない場合、追加
            // 例: postgres → postgres.ipiihjvyizmhbssctcny
            sessionUser = `${user}.${projectRef}`;
          }
        }
        
        // 接続URLを再構築
        cleanDatabaseUrl = `postgresql://${sessionUser}:${password}@${host}:${port}/${database}`;
        
        // pgbouncerパラメータを削除（pg_dumpが認識できないため）
        cleanDatabaseUrl = cleanDatabaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
        
        // デバッグ情報（パスワードは表示しない）
        console.log(`🔍 接続情報: ${sessionUser}@${host}:${port}/${database}`);
        
        // 接続プール経由のURLでない場合（直接接続URLの場合）は警告
        if (!host.includes('.pooler.supabase.com') && host.includes('.supabase.co')) {
          console.warn('⚠️  直接接続URLが検出されました。IPv6のみのため、GitHub Actionsでは接続できない可能性があります。');
          console.warn('💡 Session Pooler経由のURL（*.pooler.supabase.com）を使用するか、DATABASE_DIRECT_URLにSession Pooler URLを設定してください。');
        }
      } catch (error) {
        console.error('URL解析エラー、pgbouncerパラメータのみ削除します:', error);
        // URLパースに失敗した場合は、pgbouncerパラメータだけ削除
        cleanDatabaseUrl = databaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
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
