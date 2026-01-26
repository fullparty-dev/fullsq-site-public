/**
 * Prisma 7対応のPrismaClient作成ヘルパー
 * scriptsディレクトリ内のスクリプトで使用
 */

import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

export function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  // 接続文字列を解析して修正
  let connectionString = databaseUrl;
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
      
      // sslmodeパラメータを削除して、no-verifyに設定（開発環境用）
      params.delete('sslmode');
      params.set('sslmode', 'no-verify');
      
      // 修正した接続文字列を構築
      const newQueryString = params.toString();
      connectionString = `${baseUrl}/${database}${newQueryString ? '?' + newQueryString : ''}`;
    } else {
      // パースに失敗した場合は、単純な文字列置換を使用
      connectionString = databaseUrl.replace(/[?&]sslmode=[^&]*/gi, '');
      if (connectionString.includes('?')) {
        connectionString += '&sslmode=no-verify';
      } else {
        connectionString += '?sslmode=no-verify';
      }
    }
  } catch (error) {
    // エラーが発生した場合は、単純な文字列置換を使用
    connectionString = databaseUrl.replace(/[?&]sslmode=[^&]*/gi, '');
    if (connectionString.includes('?')) {
      connectionString += '&sslmode=no-verify';
    } else {
      connectionString += '?sslmode=no-verify';
    }
  }
  
  const poolConfig: { connectionString: string; ssl?: { rejectUnauthorized: boolean } } = {
    connectionString: connectionString,
  };
  
  // SSL証明書の検証をスキップ（開発環境用）
  poolConfig.ssl = { rejectUnauthorized: false };
  
  // Poolを作成してからPrismaPgに渡す
  const pool = new Pool(poolConfig);
  const adapter = new PrismaPg(pool);
  
  // Prisma 7では、adapterを指定してPrismaClientを作成
  return new PrismaClient({ adapter } as any);
}
