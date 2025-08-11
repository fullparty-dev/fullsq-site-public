'use client';


import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, Users, Clock, MessageSquare } from 'lucide-react';

export default function NotificationsPage() {
    return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">通知</h2>
          
          <div className="space-y-4">
            {/* 通知カード */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    パーティ招待
                  </CardTitle>
                  <Badge variant="default">新着</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm">
                    <strong>ユーザー名</strong>さんからApex Legendsのパーティに招待されました
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>5分前</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    メッセージ
                  </CardTitle>
                  <Badge variant="secondary">既読</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm">
                    パーティ「Apex Legends ランクマッチ」で新しいメッセージがあります
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>1時間前</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    システム通知
                  </CardTitle>
                  <Badge variant="secondary">既読</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm">
                    パーティ「Apex Legends カジュアル」が開始されました
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>2時間前</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 空の状態 */}
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>通知がありません</p>
              <p className="text-sm mt-2">新しい通知があるとここに表示されます</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
