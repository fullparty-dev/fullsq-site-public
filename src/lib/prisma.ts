import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

// グローバル型の定義
interface GlobalWithPrisma {
  prisma: PrismaClient | undefined
}

const globalForPrisma = globalThis as unknown as GlobalWithPrisma

// Prisma 7では、PostgreSQLアダプターが必要
// engine type "client"を使用する場合、adapterまたはaccelerateUrlを指定する必要がある
function createPrismaClient() {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    const error = new Error('DATABASE_URL environment variable is not set');
    console.error('PrismaClient initialization error:', {
      error: error.message,
      hasDatabaseUrl: false,
      nodeEnv: process.env.NODE_ENV
    });
    throw error;
  }

  try {
    // PostgreSQLアダプターを作成
    // PrismaPgはPoolオブジェクトを受け取ることができる
    // SSL証明書の検証をスキップする設定（開発環境のみ）
    
    // 接続文字列を解析して修正
    let connectionString = databaseUrl;
    if (process.env.NODE_ENV === 'development') {
      try {
        // PostgreSQL接続文字列を解析
        // 形式: postgresql://user:password@host:port/database?param1=value1&param2=value2
        const urlMatch = connectionString.match(/^(postgresql?:\/\/[^\/]+)\/([^?]+)(\?.*)?$/);
        
        if (urlMatch) {
          const baseUrl = urlMatch[1];
          const database = urlMatch[2];
          const queryString = urlMatch[3] || '';
          
          // クエリパラメータを解析
          const params = new URLSearchParams(queryString.replace(/^\?/, ''));
          
          // sslmodeパラメータを削除して、no-verifyに設定
          params.delete('sslmode');
          params.set('sslmode', 'no-verify');
          
          // pool_modeパラメータは保持（Supabaseで使用されるが、pgドライバーでは無視される）
          
          // 修正した接続文字列を構築
          const newQueryString = params.toString();
          connectionString = `${baseUrl}/${database}${newQueryString ? '?' + newQueryString : ''}`;
        } else {
          // パースに失敗した場合は、単純な文字列置換を使用
          console.warn('Failed to parse DATABASE_URL format, using simple string replacement');
          connectionString = databaseUrl.replace(/[?&]sslmode=[^&]*/gi, '');
          if (connectionString.includes('?')) {
            connectionString += '&sslmode=no-verify';
          } else {
            connectionString += '?sslmode=no-verify';
          }
        }
      } catch (error) {
        // エラーが発生した場合は、単純な文字列置換を使用
        console.warn('Failed to parse DATABASE_URL, using simple string replacement:', error);
        connectionString = databaseUrl.replace(/[?&]sslmode=[^&]*/gi, '');
        if (connectionString.includes('?')) {
          connectionString += '&sslmode=no-verify';
        } else {
          connectionString += '?sslmode=no-verify';
        }
      }
    }
    
    const poolConfig: { connectionString: string; ssl?: { rejectUnauthorized: boolean } } = {
      connectionString: connectionString,
    };
    
    // 開発環境ではSSL証明書の検証をスキップ（自己署名証明書の問題を回避）
    // Poolの設定でも明示的に設定
    if (process.env.NODE_ENV === 'development') {
      poolConfig.ssl = { rejectUnauthorized: false };
    }
    
    // Poolを作成してからPrismaPgに渡す
    const pool = new Pool(poolConfig);
    const adapter = new PrismaPg(pool);
    
    // Prisma 7では、adapterを指定してPrismaClientを作成
    const client = new PrismaClient({ adapter } as any);
    
    // 接続テスト（開発環境のみ）
    if (process.env.NODE_ENV === 'development') {
      // 非同期で接続テストを実行（初期化をブロックしない）
      client.$connect().catch((error) => {
        console.error('PrismaClient connection test failed:', {
          error: error instanceof Error ? error.message : String(error),
          code: (error as any)?.code,
        });
      });
    }
    
    return client;
  } catch (error) {
    console.error('PrismaClient creation failed:', {
      error: error instanceof Error ? error.message : String(error),
      hasDatabaseUrl: !!databaseUrl,
      databaseUrlLength: databaseUrl?.length || 0,
      code: (error as any)?.code,
    });
    throw error;
  }
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma 