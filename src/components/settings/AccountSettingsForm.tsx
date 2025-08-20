'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toast'
import { AlertTriangle, LogOut, User, Mail } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

export default function AccountSettingsForm() {
  // アカウント管理用の状態
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [displayIdDialogOpen, setDisplayIdDialogOpen] = useState(false)
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [newEmail] = useState('')
  const [newDisplayId, setNewDisplayId] = useState('')
  const [password, setPassword] = useState('')
  const [withdrawing, setWithdrawing] = useState(false)
  
  const toast = useToast()
  const { userData, user } = useAuth()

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
              <p className="text-sm text-muted-foreground">{user?.email || '読み込み中...'}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEmailDialogOpen(true)}
              disabled
            >
              開発中
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">サービスID</p>
              <p className="text-sm text-muted-foreground">@{userData?.displayID || '読み込み中...'}</p>
            </div>
            <Button
              variant="outline"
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
              メールアドレス変更機能は現在開発中です。後日リリース予定です。
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                この機能は現在開発中です。
                <br />
                後日リリース予定です。
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                setEmailDialogOpen(false)
                setPassword('')
              }}
              className="w-full"
            >
              閉じる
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="パスワードを入力"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDisplayIdDialogOpen(false)
                setNewDisplayId('')
                setPassword('')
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
              variant="outline"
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

  // メールアドレス変更機能は現在開発中
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function handleEmailChange() {
    toast.error('開発中', 'メールアドレス変更機能は現在開発中です');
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
