import { execSync } from 'child_process';
import fs from 'fs';
import dotenv from 'dotenv';

// .envファイルから環境変数を読み込む
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

function restoreDatabase(backupFilePath: string) {
  try {
    console.log('🔄 データベースの復元を開始...');
    
    // バックアップファイルが存在するか確認
    if (!fs.existsSync(backupFilePath)) {
      throw new Error(`バックアップファイルが見つかりません: ${backupFilePath}`);
    }
    
    // .sql.gzファイルか確認
    if (!backupFilePath.endsWith('.sql.gz') && !backupFilePath.endsWith('.sql')) {
      throw new Error('バックアップファイルは.sqlまたは.sql.gz形式である必要があります');
    }
    
    console.log(`📁 バックアップファイル: ${backupFilePath}`);
    const fileStats = fs.statSync(backupFilePath);
    const fileSizeMB = (fileStats.size / (1024 * 1024)).toFixed(2);
    console.log(`📊 ファイルサイズ: ${fileSizeMB} MB`);
    
    // DATABASE_URLを取得
    const databaseUrl = process.env.DATABASE_URL || process.env.DATABASE_DIRECT_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URLまたはDATABASE_DIRECT_URL環境変数が設定されていません');
    }
    
    // 接続URLを処理
    let cleanDatabaseUrl = process.env.DATABASE_DIRECT_URL;
    
    if (!cleanDatabaseUrl) {
      try {
        const urlObj = new URL(databaseUrl);
        let user = urlObj.username;
        const password = urlObj.password;
        const host = urlObj.hostname;
        const port = urlObj.port || '5432';
        const database = urlObj.pathname.replace(/^\//, '') || 'postgres';
        
        // 接続プール経由（*.pooler.supabase.com）の場合、ユーザー名をSession Pooler形式に変換
        let sessionUser = user;
        if (host.includes('.pooler.supabase.com')) {
          let projectRef = process.env.SUPABASE_PROJECT_REF;
          
          if (!projectRef && process.env.NEXT_PUBLIC_SUPABASE_URL) {
            const supabaseUrlMatch = process.env.NEXT_PUBLIC_SUPABASE_URL.match(/https?:\/\/([^.]+)\.supabase\.co/);
            if (supabaseUrlMatch) {
              projectRef = supabaseUrlMatch[1];
            }
          }
          
          if (!projectRef) {
            projectRef = 'ipiihjvyizmhbssctcny';
          }
          
          if (projectRef && !user.includes('.')) {
            sessionUser = `${user}.${projectRef}`;
          }
        }
        
        cleanDatabaseUrl = `postgresql://${sessionUser}:${password}@${host}:${port}/${database}`;
        cleanDatabaseUrl = cleanDatabaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
        
        console.log(`🔍 接続情報: ${sessionUser}@${host}:${port}/${database}`);
      } catch (error) {
        console.error('URL解析エラー、pgbouncerパラメータのみ削除します:', error);
        cleanDatabaseUrl = databaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
      }
    } else {
      cleanDatabaseUrl = cleanDatabaseUrl.replace(/[?&]pgbouncer=[^&]*/gi, '').replace(/[?&]$/, '');
    }
    
    // 警告: 本番環境での復元は注意が必要
    console.warn('⚠️  警告: この操作は現在のデータベースを上書きします！');
    console.warn('⚠️  復元を続行する前に、現在のデータベースをバックアップすることを推奨します。');
    
    console.log('📦 バックアップを復元中...');
    
    // PostgreSQL 17のpsqlを探す
    let psqlCmd: string | null = null;
    const possiblePaths = [
      // macOS (Homebrew)
      '/opt/homebrew/opt/postgresql@17/bin/psql',
      '/usr/local/opt/postgresql@17/bin/psql',
      // Linux
      '/usr/lib/postgresql/17/bin/psql',
      '/usr/bin/psql17',
      // PATH経由（最後にチェック）
      'psql'
    ];
    
    for (const path of possiblePaths) {
      try {
        if (path === 'psql') {
          const versionOutput = execSync(`psql --version`, { encoding: 'utf-8', stdio: 'pipe' });
          if (versionOutput.includes('17.')) {
            psqlCmd = path;
            break;
          }
        } else {
          if (fs.existsSync(path)) {
            const versionOutput = execSync(`"${path}" --version`, { encoding: 'utf-8', stdio: 'pipe' });
            if (versionOutput.includes('17.')) {
              psqlCmd = path;
              break;
            }
          }
        }
      } catch {
        continue;
      }
    }
    
    if (!psqlCmd) {
      throw new Error('PostgreSQL 17のpsqlが見つかりません。PostgreSQL 17のクライアントをインストールしてください。');
    }
    
    // .gzファイルの場合はgunzipで展開してからpsqlで実行
    if (backupFilePath.endsWith('.gz')) {
      execSync(
        `set -o pipefail && gunzip -c "${backupFilePath}" | "${psqlCmd}" "${cleanDatabaseUrl}"`,
        { stdio: 'inherit', maxBuffer: 1024 * 1024 * 100, shell: '/bin/bash' }
      );
    } else {
      // .sqlファイルの場合は直接psqlで実行
      execSync(
        `"${psqlCmd}" "${cleanDatabaseUrl}" < "${backupFilePath}"`,
        { stdio: 'inherit', maxBuffer: 1024 * 1024 * 100, shell: '/bin/bash' }
      );
    }
    
    console.log('\n✅ データベースの復元が完了しました！');
    
  } catch (error) {
    console.error('\n❌ 復元中にエラーが発生しました:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('psql') || error.message.includes('command not found')) {
        console.error('💡 psqlまたはgunzipが見つかりません。postgresql-clientとgzipがインストールされているか確認してください。');
      }
    }
    
    process.exit(1);
  }
}

// コマンドライン引数からバックアップファイルパスを取得
const backupFilePath = process.argv[2];

if (!backupFilePath) {
  console.error('❌ エラー: バックアップファイルパスを指定してください');
  console.error('使用方法: npm run restore:db <バックアップファイルパス>');
  console.error('例: npm run restore:db backups/backup-2025-11-20T00-05-57-015Z.sql.gz');
  process.exit(1);
}

restoreDatabase(backupFilePath);

