

'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { AlertTriangle, LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function UserSettingsForm() {
  const [dmEnabled, setDmEnabled] = useState(true)
  const [friendRequestSetting, setFriendRequestSetting] = useState<'anyone' | 'mutualGameOnly' | 'none'>('anyone')
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const toast = useToast()

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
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
              <li>• データは保持されますが、アクセスできなくなります</li>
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
    } catch (error) {
      toast.error('退会失敗', '退会手続きに失敗しました');
    } finally {
      setWithdrawing(false);
      setWithdrawDialogOpen(false);
    }
  }
}