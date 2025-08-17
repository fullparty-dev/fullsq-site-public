'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { Bell, MessageSquare, Settings } from 'lucide-react';

export default function NotificationSettingsForm() {
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [partyInvites, setPartyInvites] = useState(true);
  const [messages, setMessages] = useState(true);
  const [systemNotifications, setSystemNotifications] = useState(true);
  
  const toast = useToast();

  const handleSettingChange = async (settingName: string) => {
    try {
      // TODO: 設定を保存するAPIを実装
      toast.success('保存完了', `${settingName}が保存されました`);
    } catch {
      toast.error('保存失敗', '設定の保存に失敗しました');
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">通知設定</h1>
        <p className="text-sm text-muted-foreground mt-2">この機能は現在開発中です</p>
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
              onCheckedChange={(value) => {
                setPushNotifications(value);
                handleSettingChange('プッシュ通知');
              }}
              disabled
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
              onCheckedChange={(value) => {
                setEmailNotifications(value);
                handleSettingChange('メール通知');
              }}
              disabled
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
                    onCheckedChange={(value) => {
                      setPartyInvites(value);
                      handleSettingChange('パーティ招待');
                    }}
                    disabled
                  />
            </div>
                            <div className="flex items-center justify-between">
                  <Label htmlFor="messages">メッセージ</Label>
                  <Switch
                    id="messages"
                    checked={messages}
                    onCheckedChange={(value) => {
                      setMessages(value);
                      handleSettingChange('メッセージ');
                    }}
                    disabled
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="system-notifications">システム通知</Label>
                  <Switch
                    id="system-notifications"
                    checked={systemNotifications}
                    onCheckedChange={(value) => {
                      setSystemNotifications(value);
                      handleSettingChange('システム通知');
                    }}
                    disabled
                  />
                </div>
          </CardContent>
        </Card>

        
      </div>
    </div>
  );
}
