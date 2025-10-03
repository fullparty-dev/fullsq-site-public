'use client'

import { useEffect, useState } from 'react'

export default function LPFooter() {
  const [lastUpdated, setLastUpdated] = useState<string>('')

  useEffect(() => {
    // デプロイ時の時刻を優先、なければ現在時刻を使用
    const deployTime = process.env.NEXT_PUBLIC_DEPLOY_TIME
    if (deployTime) {
      // デプロイ時刻をJSTでフォーマット
      const deployDate = new Date(deployTime)
      const jstTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(deployDate)
      
      setLastUpdated(jstTime)
    } else {
      // フォールバック: 現在時刻
      const now = new Date()
      const jstTime = new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(now)
      
      setLastUpdated(jstTime)
    }
  }, [])

  return (
    <footer className="bg-[var(--header-color)] text-[hsl(var(--ui-white))] py-4 px-8 text-center" style={{ margin: 0, marginTop: 'auto' }}>
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-sm text-[hsl(var(--system-gray-300))]">
            <p>© 2025 FullSq. All rights reserved.</p>
          </div>
          <div className="text-sm text-[hsl(var(--system-gray-300))]">
            <p>最終更新: {lastUpdated} (JST)</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-[hsl(var(--system-gray-600))]">
          <div className="flex flex-col sm:flex-row justify-center items-center gap-6 text-sm text-[hsl(var(--system-gray-400))]">
            <a href="/terms" className="hover:text-[hsl(var(--ui-white))] transition-colors">
              利用規約
            </a>
            <a href="/privacy-policy" className="hover:text-[hsl(var(--ui-white))] transition-colors">
              プライバシーポリシー
            </a>
            <a href="/cookies" className="hover:text-[hsl(var(--ui-white))] transition-colors">
              Cookieポリシー
            </a>
            <a href="/support" className="hover:text-[hsl(var(--ui-white))] transition-colors">
              サポート
            </a>
            <a href="/faq" className="hover:text-[hsl(var(--ui-white))] transition-colors">
              よくある質問
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
