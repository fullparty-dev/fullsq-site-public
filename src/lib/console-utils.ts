// 本番環境でのconsole抑制ユーティリティ
// Phase 0.2: 本番環境の最適化

/* eslint-disable no-console */
const isDevelopment = process.env.NODE_ENV === 'development';

export const safeConsole = {
  log: (...args: unknown[]) => {
    if (isDevelopment) {
      console.log(...args);
    }
  },
  
  error: (...args: unknown[]) => {
    if (isDevelopment) {
      console.error(...args);
    }
  },
  
  warn: (...args: unknown[]) => {
    if (isDevelopment) {
      console.warn(...args);
    }
  },
  
  debug: (...args: unknown[]) => {
    if (isDevelopment) {
      console.debug(...args);
    }
  },
  
  info: (...args: unknown[]) => {
    if (isDevelopment) {
      console.info(...args);
    }
  }
};

// 本番環境でのconsole置換用
export function suppressConsoleInProduction() {
  if (!isDevelopment && typeof window !== 'undefined') {
    // 本番環境でconsoleを無効化
    console.log = () => {};
    console.error = () => {};
    console.warn = () => {};
    console.debug = () => {};
    console.info = () => {};
  }
}

// 開発環境でのみ実行する関数
export function devOnly<T>(fn: () => T): T | undefined {
  if (isDevelopment) {
    return fn();
  }
  return undefined;
}

// 本番環境でのパフォーマンス測定
export function measurePerformance<T>(name: string, fn: () => T): T {
  if (isDevelopment) {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    console.log(`[Performance] ${name}: ${end - start}ms`);
    return result;
  }
  return fn();
}
/* eslint-enable no-console */
