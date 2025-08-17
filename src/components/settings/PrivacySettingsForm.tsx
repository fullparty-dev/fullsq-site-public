'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { Shield } from 'lucide-react'

export default function PrivacySettingsForm() {
  const [dmEnabled, setDmEnabled] = useState(true)
  const [friendRequestSetting, setFriendRequestSetting] = useState<'anyone' | 'mutualGameOnly' | 'none'>('anyone')
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const handleSave = async () => {
    try {
      setSaving(true)
      // TODO: 設定を保存するAPIを実装
      toast.success('保存完了', 'プライバシー設定が保存されました')
    } catch (error) {
      toast.error('保存失敗', '設定の保存に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold mb-2">プライバシー設定</h1>
        <p className="text-muted-foreground">プライバシーとセキュリティの設定を管理します</p>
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

      <Button 
        onClick={handleSave} 
        disabled={saving}
        className="w-full"
      >
        {saving ? '保存中...' : '設定を保存'}
      </Button>
    </div>
  )
}
