import { Smartphone, Menu, Download, Check } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function HowToAndroidPage() {
  return (
    <main className="max-w-screen-md mx-auto px-4 py-12 text-[var(--foreground)]">
      <BackButton href="/" />
      <div className="text-center mb-8">
        <Smartphone className="w-16 h-16 mx-auto mb-4 text-primary" />
        <h1 className="text-2xl font-bold mb-2">Androidでのインストール方法</h1>
        <p className="text-muted-foreground">
          AndroidのChromeでFullSqをアプリとしてインストール
        </p>
      </div>

      <div className="bg-card border rounded-lg p-6">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">1.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">ChromeでFullSqを開く</h3>
              <p className="text-sm mb-1">
                Chromeで <code className="bg-muted px-1 py-0.5 rounded text-xs">https://fullsq.gg</code> を開く
              </p>
              <p className="text-xs text-muted-foreground">※Chrome最新版が必要</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">2.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">メニューボタンをタップ</h3>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-primary text-primary-foreground p-2 rounded-full">
                  <Menu className="w-4 h-4" />
                </div>
                <p className="text-sm">アドレスバー右側の「︙」ボタンをタップ</p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">3.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">アプリをインストール</h3>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-primary text-primary-foreground p-2 rounded-full">
                  <Download className="w-4 h-4" />
                </div>
                <p className="text-sm">「アプリをインストール」または「ホーム画面に追加」を選択</p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">4.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">完了</h3>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-primary text-primary-foreground p-2 rounded-full">
                  <Check className="w-4 h-4" />
                </div>
                <p className="text-sm">「インストール」をタップして完了</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mt-8 text-center">
        ※Android 5.0以降が必要です
      </p>
    </main>
  );
}