import { MessageCircle, ExternalLink, Mail, ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-12 max-w-3xl mx-auto">
        {/* 戻るリンク */}
        <div className="mb-6">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            トップページに戻る
          </Link>
        </div>
        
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

          {/* メールでのお問い合わせ */}
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-start gap-4">
              <div className="bg-muted p-3 rounded-lg">
                <Mail className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground mb-2">
                  メールでのお問い合わせ
                </h2>
                <p className="text-muted-foreground text-sm mb-4">
                  緊急性が低い場合や、詳細な情報を送りたい場合はメールをご利用ください。
                </p>
                <a
                  href="mailto:support@fullsq.gg"
                  className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
                >
                  support@fullsq.gg
                  <ExternalLink className="h-4 w-4" />
                </a>
                <p className="text-xs text-muted-foreground mt-2">
                  ※回答までに1-2営業日かかる場合があります
                </p>
              </div>
            </div>
          </div>

          {/* よくあるご質問 */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-bold text-foreground mb-4">
              よくあるご質問
            </h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. FullSqとは何ですか？</h3>
                <p className="text-muted-foreground text-sm">
                  A. FPS専用のパーティマッチングサービスです。ランクやプレイスタイルが合う仲間を一度に集めて、すぐにゲームを始められます。
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. パーティが成立しない場合はどうなりますか？</h3>
                <p className="text-muted-foreground text-sm">
                  A. 開始時刻を過ぎてもメンバーが集まらない場合、パーティは自動的に解散されます。ペナルティはありません。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. 評価システムはどう機能しますか？</h3>
                <p className="text-muted-foreground text-sm">
                  A. パーティでプレイした後、マッチ履歴から一緒にプレイしたメンバーを評価できます。Good評価（👍）またはBad評価（👎）を送信できます。
                </p>
              </div>

              <div className="pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  その他のご質問は、<a href="https://discord.gg/aETGfuBgFy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Discordコミュニティ</a>でお気軽にご質問ください。
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
