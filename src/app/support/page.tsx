import { MessageCircle, ExternalLink } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton href="/" />
      <main className="px-4 py-12 max-w-2xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4">お問い合わせ</h1>
          <p className="text-muted-foreground">
            バグ報告・機能要望・質問など、お気軽にどうぞ
          </p>
        </div>

        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <MessageCircle className="h-16 w-16 mx-auto mb-6 text-primary" />
          
          <h2 className="text-2xl font-bold text-foreground mb-3">
            Discordで開発者に直接連絡
          </h2>
          
          <p className="text-muted-foreground mb-6">
            以下のサーバーに参加して、開発者にDMしてください
          </p>

          <div className="bg-muted/50 p-4 rounded-lg mb-6 inline-block">
            <p className="text-sm text-muted-foreground mb-2">開発者 Discord ID</p>
            <code className="text-xl font-bold text-primary">@plas9</code>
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

          <p className="text-sm text-muted-foreground mt-6">
            サーバー参加後、開発者「たすく」（@plas9）にDMを送ってください
          </p>
        </div>
      </main>
    </div>
  );
}
