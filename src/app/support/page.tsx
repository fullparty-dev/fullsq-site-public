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

          <div className="pt-4">
            <p className="text-muted-foreground mb-6">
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
      </main>
    </div>
  );
}
