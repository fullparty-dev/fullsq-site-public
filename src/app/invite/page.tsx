'use client';

import { useEffect, useState } from 'react';
import { Copy, Users, TicketCheck, TicketX, CheckCircle2 } from 'lucide-react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuthStore } from '@/store/authStore';
import { requestJsonWithAuth } from '@/lib/http';
import { cn } from '@/lib/utils';

type ReferralStatusResponse = {
  success: boolean;
  data: {
    inviteCode: string;
    usedInviteCode: string | null;
    referralCount: number;
    isBetaTester: boolean;
    hasLifetimeFree: boolean;
    hasGoldenTimePost: boolean;
  };
};

export default function InvitePage() {
  const { isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [inviteCode, setInviteCode] = useState<string>('');
  const [usedInviteCode, setUsedInviteCode] = useState<string | null>(null);
  const [referralCount, setReferralCount] = useState(0);
  const [inputCode, setInputCode] = useState('');
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [inputMessage, setInputMessage] = useState<string | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isBetaTester, setIsBetaTester] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [checkMessage, setCheckMessage] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [hasGoldenTimePost, setHasGoldenTimePost] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    const fetchStatus = async () => {
      try {
        const res = await requestJsonWithAuth<ReferralStatusResponse>('/api/user/referral');
        setInviteCode(res.data.inviteCode);
        setUsedInviteCode(res.data.usedInviteCode);
        setReferralCount(res.data.referralCount);
        setIsBetaTester(res.data.isBetaTester);
        setHasGoldenTimePost(res.data.hasGoldenTimePost);
      } catch (e: unknown) {
        const err = e as { message?: string };
        // 認証エラーなどは画面で簡易表示
        setGlobalError(err?.message || '紹介情報の取得に失敗しました');
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, [isAuthenticated]);

  const handleCopy = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopyMessage('招待コードをコピーしました');
      setCopyError(null);
    } catch {
      setCopyError('コピーに失敗しました');
      setCopyMessage(null);
    }
  };

  const handleSubmitCode = async () => {
    if (!inputCode.trim() || usedInviteCode) return;
    setSubmitting(true);
    setInputMessage(null);
    setInputError(null);
    try {
      await requestJsonWithAuth('/api/user/referral', {
        method: 'POST',
        body: JSON.stringify({ inviteCode: inputCode.trim() }),
      });
      setUsedInviteCode(inputCode.trim());
      setInputMessage('招待コードを登録しました。');
    } catch (e: unknown) {
      const err = e as { message?: string };
      setInputError(err?.message || '招待コードの登録に失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckEligibility = async () => {
    setCheckingEligibility(true);
    setCheckMessage(null);
    setCheckError(null);
    try {
      const res = await requestJsonWithAuth<{
        success: boolean;
        data: {
          isEligible: boolean;
          alreadyHasReward?: boolean;
          reason?: string;
          message: string;
          referralCount?: number;
        };
      }>('/api/user/referral/check', {
        method: 'POST',
      });

      if (res.data.isEligible) {
        setCheckMessage(res.data.message);
        setIsBetaTester(true);
        // 状態を再取得
        const statusRes = await requestJsonWithAuth<ReferralStatusResponse>('/api/user/referral');
        setReferralCount(statusRes.data.referralCount);
        setHasGoldenTimePost(statusRes.data.hasGoldenTimePost);
      } else {
        setCheckError(res.data.message);
      }
    } catch (e: unknown) {
      const err = e as { message?: string };
      setCheckError(err?.message || '達成チェックに失敗しました');
    } finally {
      setCheckingEligibility(false);
    }
  };

  const progressSlots = [0].map((index) => {
    const filled = referralCount > index;
    return (
      <div
        key={index}
        className={cn(
          'flex items-center justify-center h-10 w-10 rounded-md border',
          filled
            ? 'bg-emerald-600/10 text-emerald-500 border-emerald-500'
            : 'bg-muted text-muted-foreground border-muted'
        )}
      >
        {filled ? <TicketCheck className="h-5 w-5" /> : <TicketX className="h-5 w-5" />}
      </div>
    );
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/home/participating" showBorder={true} />
      </header>
      <main className="pt-16 px-4 pb-6 max-w-lg mx-auto space-y-4">
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Users className="h-4 w-4 text-secondary-foreground" />
            <div>
              <CardTitle className="text-base">特典受け取り</CardTitle>
              <div className="mt-1 space-y-1">
                <p className="text-sm font-medium text-foreground">
                  友達を紹介して、βテスター特典を受け取りましょう!
                </p>
                <p className="text-xs text-muted-foreground">
                  今なら<span className="font-semibold">紹介1人</span>＋
                  <span className="font-semibold">ゴールデンタイム初投稿</span>
                  <br />
                  （金・土の20:00-24:00 startの投稿）で
                  <br />
                  <span className="font-semibold text-amber-300">プレミアム機能が永年無料</span>
                  と
                  <span className="font-semibold text-amber-300"> βテスタータグ</span>
                  をプレゼント!!
                </p>
                <div className="flex items-center justify-center pt-1">
                  <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/70 bg-amber-900/60 px-3 py-1 text-[11px] text-amber-200 backdrop-blur-[2px]">
                    <Copy className="h-3 w-3 text-amber-300" />
                    <span className="font-medium tracking-wide">βテスター</span>
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 text-sm">
            {loading ? (
              <LoadingSpinner text="読み込み中です..." size="sm" />
            ) : !isAuthenticated ? (
              <p className="text-muted-foreground">ログインすると友達紹介機能が利用できます。</p>
            ) : (
              <>
                {/* セクション1: 自分の招待コード + 紹介達成状況 */}
                <div className="space-y-4">
                  {/* あなたの招待コード */}
                  <section className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">あなたの招待コード</h3>
                    <div className="flex items-center gap-2">
                      <Input value={inviteCode} readOnly className="font-mono text-sm" />
                      <Button type="button" variant="outline" size="icon" onClick={handleCopy}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    {copyMessage && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">{copyMessage}</p>
                    )}
                    {copyError && <p className="text-xs text-destructive">{copyError}</p>}
                    <p className="text-xs text-muted-foreground">
                      友達にこのコードを渡して、入力してもらってください。（各ユーザーは一人分のコードのみ入力できます）
                    </p>
                  </section>

                  {/* 紹介達成状況（あなたの招待コードのすぐ下） */}
                  <section className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">紹介達成状況</h3>
                    <div className="flex items-center gap-2">
                      {progressSlots}
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {Math.min(referralCount, 1)}/1人
                      </span>
                    </div>
                    {isBetaTester && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400">
                        ✓ βテスター特典を獲得済みです！
                      </p>
                    )}
                  </section>

                  {/* ゴールデンタイム初投稿の状況 */}
                  <section className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">ゴールデンタイム初投稿</h3>
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          'flex items-center justify-center h-10 w-10 rounded-md border',
                          hasGoldenTimePost
                            ? 'bg-emerald-600/10 text-emerald-500 border-emerald-500'
                            : 'bg-muted text-muted-foreground border-muted'
                        )}
                      >
                        {hasGoldenTimePost ? <TicketCheck className="h-5 w-5" /> : <TicketX className="h-5 w-5" />}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {hasGoldenTimePost ? '達成' : '未達成'}
                      </span>
                    </div>
                    {!hasGoldenTimePost && (
                      <p className="text-xs text-muted-foreground">
                        金・土の20:00-24:00 startの投稿が必要です
                      </p>
                    )}
                  </section>

                  {/* 達成チェックボタン */}
                  {!isBetaTester && (
                    <section className="space-y-2 pt-2">
                      <Button
                        type="button"
                        variant="default"
                        className="w-full"
                        onClick={handleCheckEligibility}
                        disabled={checkingEligibility}
                      >
                        {checkingEligibility ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-2" />
                            チェック中...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4 mr-2" />
                            達成チェック
                          </>
                        )}
                      </Button>
                      {checkMessage && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">{checkMessage}</p>
                      )}
                      {checkError && <p className="text-xs text-destructive">{checkError}</p>}
                      <p className="text-xs text-muted-foreground">
                        条件を満たしているか確認します。紹介1人以上かつゴールデンタイム初投稿が必要です。
                      </p>
                    </section>
                  )}
                </div>

                {/* セクション2: 友達の招待コードを登録（下部にブロック分け） */}
                <div className="pt-4 mt-2 border-t border-border space-y-2">
                  <section className="space-y-2">
                    <h3 className="text-sm font-medium text-foreground">友達の招待コードを登録</h3>
                    {usedInviteCode ? (
                      <p className="text-xs text-muted-foreground">
                        すでに<strong className="ml-1">{usedInviteCode}</strong>で参加済みです。
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <Input
                            placeholder="友達の招待コードを入力"
                            value={inputCode}
                            onChange={(e) => setInputCode(e.target.value)}
        />
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            disabled={submitting || !inputCode.trim()}
                            onClick={handleSubmitCode}
                          >
                            登録
                          </Button>
                        </div>
                        {inputMessage && (
                          <p className="text-xs text-emerald-600 dark:text-emerald-400">{inputMessage}</p>
                        )}
                        {inputError && <p className="text-xs text-destructive">{inputError}</p>}
                        <p className="text-xs text-muted-foreground">
                          招待コードは一度だけ登録できます。あとから変更はできません。
                        </p>
                      </>
                    )}
                  </section>
      </div>
                {globalError && <p className="text-xs text-destructive">{globalError}</p>}
              </>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

