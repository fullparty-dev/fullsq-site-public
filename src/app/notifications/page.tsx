'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Bell, BellOff, MessageSquare, Users, Settings } from 'lucide-react';

export default function NotificationsPage() {
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [partyInvites, setPartyInvites] = useState(true);
  const [messages, setMessages] = useState(true);
  const [systemNotifications, setSystemNotifications] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const toast = useToast();

  const handleSave = async () => {
    try {
      setSaving(true);
      // TODO: 通知設定を保存するAPIを実装
      toast.success('保存完了', '通知設定が保存されました');
    } catch (error) {
      toast.error('保存失敗', '設定の保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8 pb-32">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold mb-2">通知設定</h1>
            <p className="text-muted-foreground">通知の種類と方法を管理します</p>
          </div>

          <div className="space-y-6">
            {/* プッシュ通知設定 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  プッシュ通知
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <Label htmlFor="push-notifications">プッシュ通知を有効にする</Label>
                <Switch
                  id="push-notifications"
                  checked={pushNotifications}
                  onCheckedChange={setPushNotifications}
                />
              </CardContent>
            </Card>

            {/* メール通知設定 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  メール通知
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <Label htmlFor="email-notifications">メール通知を有効にする</Label>
                <Switch
                  id="email-notifications"
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </CardContent>
            </Card>

            {/* 通知の種類設定 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  通知の種類
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="party-invites">パーティ招待</Label>
                  <Switch
                    id="party-invites"
                    checked={partyInvites}
                    onCheckedChange={setPartyInvites}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="messages">メッセージ</Label>
                  <Switch
                    id="messages"
                    checked={messages}
                    onCheckedChange={setMessages}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="system-notifications">システム通知</Label>
                  <Switch
                    id="system-notifications"
                    checked={systemNotifications}
                    onCheckedChange={setSystemNotifications}
                  />
                </div>
              </CardContent>
            </Card>

            {/* 保存ボタン */}
            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="w-full"
            >
              {saving ? '保存中...' : '設定を保存'}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
