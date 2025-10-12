import { MessageCircle, ExternalLink } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton href="/" />
      <main className="px-4 py-12 max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-4">お問い合わせ</h1>
          <p className="text-lg text-foreground mb-2">
            バグ報告・機能要望・質問など、お気軽にどうぞ
          </p>
          <p className="text-muted-foreground">
            Discordで開発者に直接連絡できます
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <MessageCircle className="h-12 w-12 mx-auto mb-4 text-primary" />

          <div className="bg-muted/50 p-4 rounded-lg mb-6 inline-block">
            <p className="text-sm text-muted-foreground mb-1">開発者 Discord ID</p>
            <code className="text-2xl font-bold text-primary">@plas9</code>
            <p className="text-xs text-muted-foreground mt-1">（名前: たすく）</p>
          </div>

          <a
            href="https://discord.gg/aETGfuBgFy"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-lg font-bold text-lg hover:opacity-90 transition-opacity shadow-lg"
          >
            <MessageCircle className="h-6 w-6" />
            Discordサーバーに参加
            <ExternalLink className="h-5 w-5" />
          </a>
        </div>
      </main>
    </div>
  );
}
