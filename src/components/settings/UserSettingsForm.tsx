

'use client'

import { useState, useEffect } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { AlertTriangle, LogOut, User, Mail, Settings } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

export default function UserSettingsForm() {
  const [dmEnabled, setDmEnabled] = useState(true)
  const [friendRequestSetting, setFriendRequestSetting] = useState<'anyone' | 'mutualGameOnly' | 'none'>('anyone')
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  
  // アカウント管理用の状態
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [displayIdDialogOpen, setDisplayIdDialogOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newDisplayId, setNewDisplayId] = useState('')
  const [password, setPassword] = useState('')
  const [updating, setUpdating] = useState(false)
  
  const toast = useToast()
  const { userData, user } = useAuth()

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      {/* アカウント管理セクション */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            アカウント管理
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
              variant="outline"
              size="sm"
              onClick={() => setDisplayIdDialogOpen(true)}
            >
              変更
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ダイレクトメッセージ設定</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <Label htmlFor="dm-switch">DMを受け取る</Label>
          <Switch
            id="dm-switch"
            checked={dmEnabled}
            onCheckedChange={setDmEnabled}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>フレンド申請設定</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <label className="flex items-center justify-between">
              <span>誰でも許可</span>
              <input
                type="radio"
                name="friend-request"
                value="anyone"
                checked={friendRequestSetting === 'anyone'}
                onChange={() => setFriendRequestSetting('anyone')}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>同じゲームを遊ぶ人のみ</span>
              <input
                type="radio"
                name="friend-request"
                value="mutualGameOnly"
                checked={friendRequestSetting === 'mutualGameOnly'}
                onChange={() => setFriendRequestSetting('mutualGameOnly')}
              />
            </label>
            <label className="flex items-center justify-between">
              <span>すべて拒否</span>
              <input
                type="radio"
                name="friend-request"
                value="none"
                checked={friendRequestSetting === 'none'}
                onChange={() => setFriendRequestSetting('none')}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* 退会セクション */}
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="text-red-800 flex items-center gap-2">
            <LogOut className="h-5 w-5" />
            退会手続き
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-700 mb-4">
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
              新しいメールアドレスを入力してください。変更後、新しいメールアドレスでログインするようになります。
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
                placeholder="new@example.com"
              />
            </div>
            <div>
              <Label htmlFor="password-email">現在のパスワード</Label>
              <Input
                id="password-email"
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
                setEmailDialogOpen(false)
                setNewEmail('')
                setPassword('')
              }}
              disabled={updating}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleEmailChange}
              disabled={updating || !newEmail || !password}
            >
              {updating ? '変更中...' : '変更する'}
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
              disabled={updating}
            >
              キャンセル
            </Button>
            <Button
              onClick={handleDisplayIdChange}
              disabled={updating || !newDisplayId || !password}
            >
              {updating ? '変更中...' : '変更する'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 退会確認ダイアログ */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              退会手続きの確認
            </DialogTitle>
            <DialogDescription>
              本当に退会しますか？この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
            <h4 className="font-semibold text-red-800 mb-2">退会後の影響</h4>
            <ul className="text-sm text-red-700 space-y-1">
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

  async function handleEmailChange() {
    try {
      setUpdating(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/user/email', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          newEmail,
          password,
        }),
      });

      if (response.ok) {
        toast.success('変更完了', 'メールアドレスが変更されました');
        setEmailDialogOpen(false);
        setNewEmail('');
        setPassword('');
        // ページをリロードしてユーザー情報を更新
        window.location.reload();
      } else {
        const error = await response.json();
        toast.error('変更失敗', error.message || 'メールアドレスの変更に失敗しました');
      }
    } catch {
      toast.error('変更失敗', 'メールアドレスの変更に失敗しました');
    } finally {
      setUpdating(false);
    }
  }

  async function handleDisplayIdChange() {
    try {
      setUpdating(true);
      
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error('エラー', '認証トークンが取得できません');
        return;
      }

      const response = await fetch('/api/user/display-id', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          newDisplayId,
          password,
        }),
      });

      if (response.ok) {
        toast.success('変更完了', 'サービスIDが変更されました');
        setDisplayIdDialogOpen(false);
        setNewDisplayId('');
        setPassword('');
        // ページをリロードしてユーザー情報を更新
        window.location.reload();
      } else {
        const error = await response.json();
        toast.error('変更失敗', error.message || 'サービスIDの変更に失敗しました');
      }
    } catch {
      toast.error('変更失敗', 'サービスIDの変更に失敗しました');
    } finally {
      setUpdating(false);
    }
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