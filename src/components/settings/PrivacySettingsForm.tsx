'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

import { useToast } from '@/components/ui/toast'
import { Shield } from 'lucide-react'

export default function PrivacySettingsForm() {
  const [dmEnabled, setDmEnabled] = useState(true)
  const [friendRequestSetting, setFriendRequestSetting] = useState<'anyone' | 'mutualGameOnly' | 'none'>('anyone')
  const toast = useToast()

  const handleDmChange = async (enabled: boolean) => {
    setDmEnabled(enabled)
    try {
      // TODO: 設定を保存するAPIを実装
      toast.success('保存完了', 'DM設定が保存されました')
    } catch {
      toast.error('保存失敗', '設定の保存に失敗しました')
    }
  }

  const handleFriendRequestChange = async (setting: 'anyone' | 'mutualGameOnly' | 'none') => {
    setFriendRequestSetting(setting)
    try {
      // TODO: 設定を保存するAPIを実装
      toast.success('保存完了', 'フレンド申請設定が保存されました')
    } catch {
      toast.error('保存失敗', '設定の保存に失敗しました')
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">プライバシー設定</h1>
        <p className="text-sm text-muted-foreground mt-2">この機能は現在開発中です</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            ダイレクトメッセージ設定
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <Label htmlFor="dm-switch">DMを受け取る</Label>
          <Switch
            id="dm-switch"
            checked={dmEnabled}
            onCheckedChange={handleDmChange}
            disabled
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>フレンド申請設定</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <label className="flex items-center justify-between opacity-50">
              <span>誰でも許可</span>
              <input
                type="radio"
                name="friend-request"
                value="anyone"
                checked={friendRequestSetting === 'anyone'}
                onChange={() => handleFriendRequestChange('anyone')}
                disabled
              />
            </label>
            <label className="flex items-center justify-between opacity-50">
              <span>同じゲームを遊ぶ人のみ</span>
              <input
                type="radio"
                name="friend-request"
                value="mutualGameOnly"
                checked={friendRequestSetting === 'mutualGameOnly'}
                onChange={() => handleFriendRequestChange('mutualGameOnly')}
                disabled
              />
            </label>
            <label className="flex items-center justify-between opacity-50">
              <span>すべて拒否</span>
              <input
                type="radio"
                name="friend-request"
                value="none"
                checked={friendRequestSetting === 'none'}
                onChange={() => handleFriendRequestChange('none')}
                disabled
              />
            </label>
          </div>
        </CardContent>
      </Card>


    </div>
  )
}
