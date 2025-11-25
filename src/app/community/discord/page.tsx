import type { Metadata } from 'next';
import { ExternalLink, MessageCircle, Users } from 'lucide-react';

import { CommonHeader } from '@/components/home/HomeHeader';

const DISCORD_INVITE_URL = 'https://discord.gg/aETGfuBgFy';

export const metadata: Metadata = {
  title: 'Discordコミュニティ | FULLSQ',
  description:
    '開発者と直接つながって、フィードバックや質問、新機能の要望を共有できるFULLSQのDiscordコミュニティページ。',
};

export default function DiscordCommunityPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home/participating" showBorder={true} />
      </header>
      <main className="pt-16 px-4 pb-20 flex flex-col items-center justify-center min-h-screen">
        <div className="w-full max-w-2xl space-y-8 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground flex items-center justify-center gap-2">
              <Users className="w-7 h-7 text-secondary" />
              コミュニティに参加
            </h1>
            <p className="text-base text-foreground/90 font-semibold">開発者と直接つながる</p>
            <p className="text-sm text-foreground/80 leading-relaxed">
              フィードバックや質問、新機能の要望など、コミュニティで一緒にサービスを育てませんか？
            </p>
          </div>

          <div className="bg-black/30 rounded-2xl border border-amber-400/70 px-5 py-8 text-center space-y-6">
            <div className="space-y-4 text-left">
              <div className="rounded-2xl border border-secondary/60 bg-black/40 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <MessageCircle className="w-4 h-4 text-secondary" />
                  いつでも相談OK
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed">
                  サービスの使い方から細かな不具合まで、開発チームに直接声を届けられます。
                </p>
                <div className="border-t border-white/10 pt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <ExternalLink className="w-4 h-4 text-secondary" />
                    サポートも充実
                  </div>
                  <p className="text-xs text-foreground/80 leading-relaxed">
                    困りごとがあれば Discord 内で <strong className="text-amber-200">たすく / @plas9</strong> にDMするか、投稿フォームへお気軽にご連絡ください。
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-cta border border-amber-400/80 no-underline font-semibold py-3 px-6 text-base rounded-full text-center shadow-lg hover:shadow-xl transition-shadow inline-flex items-center justify-center gap-2 min-w-[220px]"
              >
                <ExternalLink className="w-4 h-4" />
                Discordコミュニティに参加
              </a>
              <p className="text-xs text-foreground/70">ボタンを押すとDiscordが新しいタブで開きます</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}


