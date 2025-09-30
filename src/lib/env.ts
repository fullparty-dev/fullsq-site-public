// 環境変数の型安全化ユーティリティ
// Phase 0.3: セキュリティ・品質の緊急修正

interface EnvConfig {
  // データベース
  DATABASE_URL: string;
  
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  
  // アプリケーション
  NEXT_PUBLIC_SITE_URL: string;
  NODE_ENV: 'development' | 'production' | 'test';
  
  // デプロイ
  NEXT_PUBLIC_DEPLOY_TIME?: string;
}

// 環境変数の検証と型安全化
function validateEnv(): EnvConfig {
  const requiredEnvVars = [
    'DATABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_SITE_URL',
    'NODE_ENV',
  ] as const;

  const missingVars: string[] = [];
  
  for (const varName of requiredEnvVars) {
    if (!process.env[varName]) {
      missingVars.push(varName);
    }
  }

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // NODE_ENVの検証
  const nodeEnv = process.env.NODE_ENV;
  if (!['development', 'production', 'test'].includes(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV: ${nodeEnv}. Must be one of: development, production, test`);
  }

  return {
    DATABASE_URL: process.env.DATABASE_URL!,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL!,
    NODE_ENV: process.env.NODE_ENV as 'development' | 'production' | 'test',
    NEXT_PUBLIC_DEPLOY_TIME: process.env.NEXT_PUBLIC_DEPLOY_TIME,
  };
}

// 型安全な環境変数
export const env = validateEnv();

// 環境判定のヘルパー
export const isDevelopment = env.NODE_ENV === 'development';
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

// 環境変数の安全な取得
export function getEnvVar(key: keyof EnvConfig): string {
  return env[key] as string;
}

export function getEnvVarWithDefault(key: keyof EnvConfig, defaultValue: string): string {
  const value = env[key];
  return value || defaultValue;
}

// オプショナルな環境変数の取得
export function getOptionalEnvVar(key: string): string | undefined {
  return process.env[key];
}

// 環境変数の検証（開発時のみ）
if (isDevelopment) {
  console.log('Environment variables loaded successfully');
  console.log('NODE_ENV:', env.NODE_ENV);
  console.log('SITE_URL:', env.NEXT_PUBLIC_SITE_URL);
}
