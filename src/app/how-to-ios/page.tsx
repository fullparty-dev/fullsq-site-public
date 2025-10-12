import { Share, Smartphone, SquarePlus, Check } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function HowToIOSPage() {
  return (
    <main className="max-w-screen-md mx-auto px-4 py-12 text-[var(--foreground)]">
      <BackButton href="/" />
      <div className="text-center mb-8">
        <Smartphone className="w-16 h-16 mx-auto mb-4 text-primary" />
        <h1 className="text-2xl font-bold mb-2">iOSでのホーム追加方法</h1>
        <p className="text-muted-foreground">
          iPhoneのSafariでFullSqをホーム画面に追加
        </p>
      </div>

      <div className="bg-card border rounded-lg p-6">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">1.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">SafariでFullSqを開く</h3>
              <p className="text-sm text-muted-foreground mb-1">
                Safariで <code className="bg-muted px-1 py-0.5 rounded text-xs">https://fullsq.gg</code> を開く
              </p>
              <p className="text-xs text-muted-foreground">※Chromeでは追加できません</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">2.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">共有ボタンをタップ</h3>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-primary text-primary-foreground p-2 rounded-full">
                  <Share className="w-4 h-4" />
                </div>
                <p className="text-sm">画面下部の共有ボタン <Share className="w-3 h-3 inline" /> をタップ</p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-[var(--theme-accent)] font-semibold text-sm">3.</span>
            <div className="flex-1">
              <h3 className="font-semibold text-sm mb-1">ホーム画面に追加</h3>
              <div className="flex items-center gap-2 mb-1">
                <div className="bg-primary text-primary-foreground p-2 rounded-full">
                  <SquarePlus className="w-4 h-4" />
                </div>
                <p className="text-sm">「ホーム画面に追加」を選択</p>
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
                <p className="text-sm">「追加」をタップして完了</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mt-8 text-center">
        ※iOS 11以降が必要です
      </p>
    </main>
  );
}