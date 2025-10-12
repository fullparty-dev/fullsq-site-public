import { MessageCircle, ExternalLink } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton href="/" />
      <main className="px-4 py-12 max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-6">お問い合わせ</h1>
          <p className="text-xl font-semibold text-foreground mb-4">
            バグ報告・機能要望・質問など、<br />お気軽にどうぞ
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <MessageCircle className="h-16 w-16 mx-auto mb-6 text-primary" />
          
          <h2 className="text-xl font-bold text-foreground mb-6">
            Discordで開発者に直接連絡
          </h2>

          <div className="bg-muted p-4 rounded-lg mb-6 inline-block">
            <p className="text-sm text-muted-foreground mb-2">開発者 Discord ID</p>
            <code className="text-2xl font-bold text-foreground">@plas9</code>
            <p className="text-sm text-muted-foreground mt-2">（名前: たすく）</p>
          </div>

          <a
            href="https://discord.gg/aETGfuBgFy"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cta no-underline font-semibold py-2 px-4 text-xs rounded-full text-center shadow min-w-[180px] hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-3 h-3" />
            Discordコミュニティに参加
          </a>
        </div>
      </main>
    </div>
  );
}
