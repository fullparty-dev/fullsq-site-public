// WebSocket接続が失敗した場合のフォールバック設定
export const REALTIME_CONFIG = {
  // WebSocket接続タイムアウト (ms)
  CONNECTION_TIMEOUT: 10000,
  
  // 最大リトライ回数
  MAX_RETRIES: 3,
  
  // リトライ間隔 (ms)
  RETRY_INTERVALS: [2000, 5000, 10000],
  
  // WebSocket接続失敗時にポーリングにフォールバック
  FALLBACK_TO_POLLING: true,
  
  // ポーリング間隔 (ms) - リアルタイムの代替として
  POLLING_INTERVAL: 30000,
  
  // ネットワーク制限検知
  NETWORK_RESTRICTED_KEYWORDS: [
    'WebSocket is closed before the connection is established',
    'TIMED_OUT',
    'ERR_NETWORK',
    'ERR_INTERNET_DISCONNECTED'
  ]
};

// ネットワーク制限を検知する関数
export function isNetworkRestricted(error: string | Error): boolean {
  const errorMessage = typeof error === 'string' ? error : error.message;
  return REALTIME_CONFIG.NETWORK_RESTRICTED_KEYWORDS.some(keyword => 
    errorMessage.includes(keyword)
  );
}

// リアルタイム機能の代替としてポーリングを提供
export class RealtimeFallback {
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  
  constructor(private onUpdate: () => void) {}
  
  startPolling() {
    if (this.isPolling) return;
    
    console.log('🔄 リアルタイム接続失敗のため、ポーリングモードに切り替えます');
    this.isPolling = true;
    
    this.pollingInterval = setInterval(() => {
      console.log('📡 定期的にデータを更新中...');
      this.onUpdate();
    }, REALTIME_CONFIG.POLLING_INTERVAL);
  }
  
  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
    console.log('⏹️ ポーリングを停止しました');
  }
  
  get isActive() {
    return this.isPolling;
  }
}
