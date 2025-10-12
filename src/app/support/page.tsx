import { MessageCircle, ExternalLink } from "lucide-react";
import Image from "next/image";

import { BackButton } from "@/components/ui/back-button";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <BackButton href="/" />
      <main className="px-4 py-12 max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4">お問い合わせ</h1>
          <p className="text-muted-foreground">
            FullSqに関するご質問やフィードバックをお待ちしています
          </p>
        </div>

        <div className="space-y-6">
          {/* Discord コミュニティ（推奨） */}
          <div className="bg-card border border-border rounded-lg p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-4">
              <div className="bg-primary/10 p-3 rounded-lg">
                <MessageCircle className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground mb-2">
                  Discordコミュニティ（推奨）
                </h2>
                <p className="text-muted-foreground text-sm mb-4">
                  最も早く回答が得られる方法です。<br />
                  バグ報告、機能要望、使い方の質問など、何でもお気軽にどうぞ。
                </p>
                
                <div className="bg-muted/50 p-4 rounded-lg mb-4">
                  <p className="text-sm text-foreground mb-2">
                    <strong>開発者に直接連絡：</strong>
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Image 
                      src="/icon.svg" 
                      alt="Developer" 
                      width={24} 
                      height={24}
                      className="rounded-full"
                    />
                    <span>Discord ID: <code className="bg-background px-2 py-1 rounded text-primary font-mono">@tasu9ex</code></span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    ※Discordサーバーに参加後、開発者「たすく」にDMしてください
                  </p>
                </div>

                <a
                  href="https://discord.gg/aETGfuBgFy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity"
                >
                  <MessageCircle className="h-5 w-5" />
                  Discordコミュニティに参加
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
