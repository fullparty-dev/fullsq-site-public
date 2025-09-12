'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { AlertTriangle, LogOut, User, Lock, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

export default function AccountSettingsForm() {
  // アカウント管理用の状態
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [displayIdDialogOpen, setDisplayIdDialogOpen] = useState(false)
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  const [newDisplayId, setNewDisplayId] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [withdrawing, setWithdrawing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  const toast = useToast()
  const { userData, user, fetchUserData } = useAuth()

  // ページ読み込み時にユーザー情報を更新
  useEffect(() => {
    fetchUserData()
  }, [fetchUserData])

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">アカウント管理</h1>
      </div>

      {/* アカウント情報セクション */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            アカウント情報
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">メールアドレス</p>
              <p className="text-sm text-muted-foreground">{userData?.email || '読み込み中...'}</p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setEmailDialogOpen(true)}
            >
              変更
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">パスワード</p>
              <p className="text-sm text-muted-foreground">••••••••</p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setPasswordDialogOpen(true)}
            >
              変更
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">サービスID</p>
              <p className="text-sm text-muted-foreground">@{userData?.displayID || '読み込み中...'}</p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setDisplayIdDialogOpen(true)}
            >
              変更
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 退会セクション */}
      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <LogOut className="h-5 w-5" />
            退会手続き
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive mb-4">
            退会すると、アカウントは無効化され、アクティブなパーティから自動的に退出します。
            この操作は取り消せません。
          </p>
          <Button
            variant="destructive"
            onClick={() => setWithdrawDialogOpen(true)}
            className="w-full"
          >
            退会する
          </Button>
        </CardContent>
      </Card>



      {/* メールアドレス変更ダイアログ */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              メールアドレス変更
            </DialogTitle>
            <DialogDescription>
              新しいメールアドレスを入力してください。確認メールが送信されます。
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="new-email">新しいメールアドレス</Label>
              <Input
                id="new-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="新しいメールアドレスを入力"
              />
            </div>
            <div>
              <Label htmlFor="password-email">現在のパスワード</Label>
              <Input
                id="password-email"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="パスワードを入力"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="default"
              onClick={() => {
                setEmailDialogOpen(false)
                setNewEmail('')
                setCurrentPassword('')
              }}
              disabled={isLoading}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleEmailChange}
              disabled={isLoading || !newEmail || !currentPassword}
            >
              {isLoading ? '送信中...' : '確認メールを送信'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* パスワード変更ダイアログ */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              パスワード変更
            </DialogTitle>
            <DialogDescription>
              新しいパスワードを入力してください。
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="current-password">現在のパスワード</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="現在のパスワードを入力"
              />
            </div>
            <div>
              <Label htmlFor="new-password">新しいパスワード</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="新しいパスワードを入力"
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">新しいパスワード（確認）</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="新しいパスワードを再入力"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="default"
              onClick={() => {
                setPasswordDialogOpen(false)
                setCurrentPassword('')
                setNewPassword('')
                setConfirmPassword('')
              }}
              disabled={isLoading}
            >
              キャンセル
            </Button>
            <Button
              onClick={handlePasswordChange}
              disabled={isLoading || !currentPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword}
            >
              {isLoading ? '変更中...' : '変更する'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* サービスID変更ダイアログ */}
      <Dialog open={displayIdDialogOpen} onOpenChange={setDisplayIdDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              サービスID変更
            </DialogTitle>
            <DialogDescription>
              新しいサービスIDを入力してください。サービスIDは他のユーザーに表示される名前です。
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="new-display-id">新しいサービスID</Label>
              <Input
                id="new-display-id"
                value={newDisplayId}
                onChange={(e) => setNewDisplayId(e.target.value)}
                placeholder="新しいID"
              />
            </div>
            <div>
              <Label htmlFor="password-display-id">現在のパスワード</Label>
              <Input
                id="password-display-id"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="パスワードを入力"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="default"
              onClick={() => {
                setDisplayIdDialogOpen(false)
                setNewDisplayId('')
                setCurrentPassword('')
              }}
              disabled={false}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleDisplayIdChange}
              disabled={false}
            >
              変更する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 退会確認ダイアログ */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              退会手続きの確認
            </DialogTitle>
            <DialogDescription>
              本当に退会しますか？この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-destructive/5 border border-destructive/20 p-4 rounded-lg">
            <h4 className="font-semibold text-destructive mb-2">退会後の影響</h4>
            <ul className="text-sm text-destructive space-y-1">
              <li>• アカウントが無効化されます</li>
              <li>• アクティブなパーティから自動退出します</li>
              <li>• ホストしているパーティはキャンセルされます</li>
              <li>• 表示IDは再利用できなくなります</li>
              <li>• データは保持されますが、二度とアクセスできなくなります</li>
            </ul>
          </div>

          <DialogFooter>
            <Button
              variant="default"
              onClick={() => setWithdrawDialogOpen(false)}
              disabled={withdrawing}
            >
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={handleWithdraw}
              disabled={withdrawing}
            >
              {withdrawing ? '退会処理中...' : '退会を実行'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )



  // メールアドレス変更機能
  async function handleEmailChange() {
    if (!newEmail || !currentPassword) {
      toast.error('エラー', 'すべての項目を入力してください');
      return;
    }

    // メールアドレスの形式チェック
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      toast.error('エラー', '有効なメールアドレスを入力してください');
      return;
    }

    // 現在のメールアドレスと同じ場合はエラー
    // ただし、pendingEmailChangeがある場合は以前のメールアドレスに戻す可能性があるので許可
    if (user?.email === newEmail) {
      // バックエンドでpendingEmailChangeをチェックするので、ここではエラーを表示しない
      // バックエンドからのエラーレスポンスを待つ
    }

    setIsLoading(true);
    try {
      // 認証トークンを取得
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/auth/change-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          newEmail,
          password: currentPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('確認メール送信完了', data.message);
        setEmailDialogOpen(false);
        setNewEmail('');
        setCurrentPassword('');
        
        // メールアドレス変更成功後にユーザー情報を再取得
        await fetchUserData();
        
        // Supabaseのセッションを手動で更新
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (session && !error) {
            // セッションを手動で更新してUSER_UPDATEDイベントをトリガー
            await supabase.auth.refreshSession();
          }
        } catch (refreshError) {
          console.warn('Session refresh failed:', refreshError);
        }
      } else {
        toast.error('エラー', data.error || 'メールアドレス変更のリクエストに失敗しました');
      }
    } catch (error) {
      console.error('Email change error:', error);
      toast.error('エラー', 'メールアドレス変更のリクエストに失敗しました');
    } finally {
      setIsLoading(false);
    }
  }

  // パスワード変更機能
  async function handlePasswordChange() {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('エラー', 'すべての項目を入力してください');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('エラー', '新しいパスワードが一致しません');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('エラー', 'パスワードは6文字以上で入力してください');
      return;
    }

    setIsLoading(true);
    try {
      // 現在のパスワードで再認証
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user?.email || '',
        password: currentPassword,
      });

      if (reauthError) {
        toast.error('エラー', '現在のパスワードが正しくありません');
        return;
      }

      // パスワード変更
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        toast.error('エラー', error.message || 'パスワード変更に失敗しました');
      } else {
        toast.success('パスワード変更完了', 'パスワードが正常に変更されました');
        setPasswordDialogOpen(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error) {
      console.error('Password change error:', error);
      toast.error('エラー', 'パスワード変更に失敗しました');
    } finally {
      setIsLoading(false);
    }
  }

  // サービスID変更機能は現在開発中
  async function handleDisplayIdChange() {
    toast.error('開発中', 'サービスID変更機能は現在開発中です');
  }

  async function handleWithdraw() {
    try {
      setWithdrawing(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/user/withdraw', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('退会完了', data.message);
        
        // ログアウト
        await supabase.auth.signOut();
        
        // ホームページにリダイレクト
        window.location.href = '/';
      } else {
        const error = await response.json();
        toast.error('退会失敗', error.message || '退会手続きに失敗しました');
      }
    } catch {
      toast.error('退会失敗', '退会手続きに失敗しました');
    } finally {
      setWithdrawing(false);
      setWithdrawDialogOpen(false);
    }
  }
}
