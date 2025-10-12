import { MessageCircle, ExternalLink, HelpCircle } from "lucide-react";

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-12 max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <HelpCircle className="h-16 w-16 mx-auto mb-4 text-primary" />
          <h1 className="text-3xl font-bold text-foreground mb-4">よくある質問</h1>
          <p className="text-muted-foreground">
            現在、小規模ベータテスト中のため、FAQを準備しています
          </p>
        </div>

        <div className="space-y-6">
          {/* Discord案内 */}
          <div className="bg-primary/5 border-2 border-primary/20 rounded-lg p-8 text-center">
            <MessageCircle className="h-12 w-12 mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-bold text-foreground mb-3">
              ご質問はDiscordコミュニティへ
            </h2>
            <p className="text-muted-foreground mb-6">
              ベータテスト中は、Discordで直接サポートしています。<br />
              開発者「たすく」が迅速に対応します。
            </p>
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

          {/* 基本的なFAQ */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-bold text-foreground mb-6">基本的な質問</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. FullSqとは？</h3>
                <p className="text-muted-foreground text-sm">
                  A. FPS専用のパーティマッチングサービスです。ランク帯やプレイスタイルが合う仲間を一度に集めて、全員のID交換を行います。Discord募集より速く、確実にパーティを組めます。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. どうやって使うの？</h3>
                <p className="text-muted-foreground text-sm">
                  A. 3つのステップで完了します：<br />
                  <strong>1.</strong> パーティを作成（または参加）<br />
                  <strong>2.</strong> メンバーが集まったら自動成立<br />
                  <strong>3.</strong> 全員のゲームIDを確認してゲーム開始
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. 無料で使えますか？</h3>
                <p className="text-muted-foreground text-sm">
                  A. はい、完全無料でご利用いただけます。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. 対応ゲームは？</h3>
                <p className="text-muted-foreground text-sm">
                  A. 現在、Apex Legends、VALORANT、Overwatch 2に対応しています。今後、他のタイトルも順次追加予定です。
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-2">Q. パーティが成立しない場合は？</h3>
                <p className="text-muted-foreground text-sm">
                  A. 開始時刻を過ぎてもメンバーが集まらない場合、パーティは自動的に解散されます。ペナルティはありませんので、再度作成してください。
                </p>
              </div>

              <div className="pt-6 border-t border-border">
                <p className="text-sm text-muted-foreground text-center">
                  その他のご質問は、
                  <a href="https://discord.gg/aETGfuBgFy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline mx-1">
                    Discordコミュニティ
                  </a>
                  または
                  <a href="/support" className="text-primary hover:underline mx-1">
                    お問い合わせページ
                  </a>
                  からご連絡ください。
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
