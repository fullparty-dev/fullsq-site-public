import { ExternalLink } from "lucide-react";

import { BackButton } from "@/components/ui/back-button";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton href="/" />
      <main className="px-4 py-12 max-w-xl mx-auto">
        <div className="text-center space-y-6">
          <h1 className="text-3xl font-bold text-foreground">お問い合わせ</h1>
          
          <p className="text-lg text-foreground">
            バグ報告・機能要望・質問など、<br />お気軽になんでもどうぞ
          </p>

          <div className="pt-4 space-y-6">
            <div className="bg-card border border-border rounded-lg p-6 space-y-4">
              <h2 className="text-xl font-semibold text-foreground">連絡先情報</h2>
              
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-foreground mb-2">メールアドレス</h3>
                  <p className="text-muted-foreground mb-2">
                    お問い合わせやご質問は、以下のメールアドレスまでご連絡ください：
                  </p>
                  <a
                    href="mailto:fullparty.dev@gmail.com"
                    className="text-secondary hover:text-secondary/80 underline font-medium"
                  >
                    fullparty.dev@gmail.com
                  </a>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="font-semibold text-foreground mb-2">Discordコミュニティ</h3>
                  <p className="text-muted-foreground mb-4">
                    Discordサーバーに参加して、<br />
                    開発者DM（<strong className="text-foreground">たすく / @plas9</strong>）<br />
                    または各チャンネルでお知らせください
                  </p>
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
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
