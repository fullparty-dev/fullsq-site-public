

'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function UserSettingsForm() {
  const [dmEnabled, setDmEnabled] = useState(true)
  const [friendRequestSetting, setFriendRequestSetting] = useState<'anyone' | 'mutualGameOnly' | 'none'>('anyone')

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
    </div>
  )
}