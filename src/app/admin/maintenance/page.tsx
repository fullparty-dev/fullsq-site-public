'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { Clock, AlertTriangle, Save, Shield } from 'lucide-react';
import { CommonHeader } from '@/components/home/HomeHeader';

interface MaintenanceInfo {
  id: string;
  isAnnouncement: boolean;
  isMaintenance: boolean;
  status: string; // "emergency", "scheduled", "active"
  startAt: string | null;
  endAt: string | null;
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AdminMaintenancePage() {
  const { userData, isInitialized } = useAuth();
  const toast = useToast();
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // フォーム状態
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [status, setStatus] = useState('emergency'); // "emergency", "scheduled", "active"
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isInitialized) return;
    if (userData === null && isAuthenticated) return;
    
    // 管理者権限チェック
    if (userData?.account?.role !== 'admin') {
      window.location.href = '/';
      return;
    }
    
    fetchMaintenanceInfo();
  }, [isInitialized, userData, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMaintenanceInfo = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch('/api/admin/maintenance', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      
      if (data.success && data.data) {
        const info = data.data;
        console.log('Fetched maintenance info:', info);
        setMaintenanceInfo(info);
        setIsAnnouncement(info.isAnnouncement);
        setIsMaintenance(info.isMaintenance);
        const statusValue = info.status && info.status !== 'none' ? info.status : 'emergency';
        console.log('Setting status to:', statusValue);
        setStatus(statusValue);
        setStartAt(formatDateTimeForInput(info.startAt));
        setEndAt(formatDateTimeForInput(info.endAt));
        setMessage(info.message || '');
      }
    } catch (error) {
      console.error('Failed to fetch maintenance info:', error);
        toast.error('エラー', 'メンテナンス情報の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const token = await getAuthToken();
    if (!token) return;


    setSaving(true);
    try {
      const response = await fetch('/api/admin/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          isAnnouncement,
          isMaintenance,
          status,
          startAt: startAt ? new Date(startAt).toISOString() : null,
          endAt: endAt ? new Date(endAt).toISOString() : null,
          message: message.trim() || null
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('成功', 'メンテナンス情報を更新しました');
        await fetchMaintenanceInfo();
      } else {
        throw new Error(data.error || '更新に失敗しました');
      }
    } catch (error) {
      console.error('Failed to update maintenance info:', error);
      toast.error('エラー', 'メンテナンス情報の更新に失敗しました');
    } finally {
      setSaving(false);
    }
  };



  const formatDateTimeForDisplay = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleString('ja-JP', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateTimeForInput = (dateString: string | null) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    // ローカル時間でフォーマット（タイムゾーンオフセットを考慮）
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">読み込み中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/admin" showBorder={true} />
      </header>
      <main className="pt-16 px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-foreground mb-2">メンテナンス管理</h1>
            <p className="text-muted-foreground">システムメンテナンスの告知と制御を行います</p>
          </div>

          {/* 現在の状態表示 */}
          {maintenanceInfo && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  現在の状態
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">告知:</span>
                    <Badge variant={maintenanceInfo.isAnnouncement ? 'destructive' : 'secondary'}>
                      {maintenanceInfo.isAnnouncement ? 'ON' : 'OFF'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">アクセス制限:</span>
                    <Badge variant={maintenanceInfo.isMaintenance ? 'destructive' : 'secondary'}>
                      {maintenanceInfo.isMaintenance ? 'ON' : 'OFF'}
                    </Badge>
                  </div>
                  {maintenanceInfo.isAnnouncement && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">状態:</span>
                      <Badge variant={
                        maintenanceInfo?.status === 'emergency' ? 'destructive' :
                        maintenanceInfo?.status === 'active' ? 'default' : 'secondary'
                      }>
                        {maintenanceInfo?.status === 'emergency' ? (
                          <>
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            緊急メンテナンス中
                          </>
                        ) : maintenanceInfo?.status === 'active' ? (
                          <>
                            <Clock className="h-3 w-3 mr-1" />
                            メンテナンス中
                          </>
                        ) : (
                          <>
                            <Clock className="h-3 w-3 mr-1" />
                            メンテナンス予定
                          </>
                        )}
                      </Badge>
                    </div>
                  )}
                  {maintenanceInfo.isAnnouncement && (
                    <>
                      {/* 緊急メンテナンス以外の場合のみ時間を表示 */}
                      {maintenanceInfo?.status !== 'emergency' && (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">開始時刻:</span>
                            <span className="text-sm text-muted-foreground">
                              {maintenanceInfo?.startAt ? formatDateTimeForDisplay(maintenanceInfo.startAt) : '未設定'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">終了時刻:</span>
                            <span className="text-sm text-muted-foreground">
                              {maintenanceInfo?.endAt ? formatDateTimeForDisplay(maintenanceInfo.endAt) : '未設定'}
                            </span>
                          </div>
                        </>
                      )}
                      {/* メンテナンス中の場合のみ終了時刻を表示 */}
                      {maintenanceInfo?.status === 'active' && maintenanceInfo?.endAt && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">終了時刻:</span>
                          <span className="text-sm text-muted-foreground">
                            {formatDateTimeForDisplay(maintenanceInfo.endAt)}
                          </span>
                        </div>
                      )}
                      {maintenanceInfo?.message && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">メッセージ:</span>
                          <span className="text-sm text-muted-foreground">
                            {maintenanceInfo.message}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 告知制御セクション */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                告知制御
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 告知制御のON/OFF */}
              <div className="flex items-center justify-between">
                <Label htmlFor="announcement-switch">告知制御</Label>
                <Switch
                  id="announcement-switch"
                  checked={isAnnouncement}
                  onCheckedChange={setIsAnnouncement}
                />
              </div>

              {/* メンテナンス状態 */}
              {isAnnouncement && (
                <div className="space-y-2">
                  <Label>メンテナンス状態</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="メンテナンス状態を選択">
                        {status === 'emergency' && (
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            緊急メンテナンス中
                          </div>
                        )}
                        {status === 'scheduled' && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            メンテナンス予定
                          </div>
                        )}
                        {status === 'active' && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            メンテナンス中
                          </div>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="emergency">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4" />
                          緊急メンテナンス中
                        </div>
                      </SelectItem>
                      <SelectItem value="scheduled">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          メンテナンス予定
                        </div>
                      </SelectItem>
                      <SelectItem value="active">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          メンテナンス中
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* 日時設定 */}
              {isAnnouncement && status !== 'emergency' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startAt">開始時刻 (JST)</Label>
                    <Input
                      id="startAt"
                      type="datetime-local"
                      value={startAt}
                      onChange={(e) => setStartAt(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endAt">終了時刻 (JST)</Label>
                    <Input
                      id="endAt"
                      type="datetime-local"
                      value={endAt}
                      onChange={(e) => setEndAt(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* メッセージ */}
              {isAnnouncement && (
                <div className="space-y-2">
                  <Label htmlFor="message">メッセージ</Label>
                  <Textarea
                    id="message"
                    placeholder="メンテナンスに関するメッセージを入力してください"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                  />
                </div>
              )}


              {/* 保存ボタン */}
              <Button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : '告知設定を保存'}
              </Button>
            </CardContent>
          </Card>

          {/* アクセス制限制御セクション */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                アクセス制限制御
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* アクセス制限 */}
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="maintenance">アクセス制限</Label>
                  <p className="text-sm text-muted-foreground">管理者とdeveloperフラグを持つユーザー以外のアクセスを制限します</p>
                </div>
                <Switch
                  id="maintenance"
                  checked={isMaintenance}
                  onCheckedChange={setIsMaintenance}
                />
              </div>

              {/* 注意事項 */}
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  アクセス制限時は、管理者とdeveloperフラグを持つユーザー以外のアクセスが制限されます。
                  告知表示と独立して制御できます。
                </AlertDescription>
              </Alert>

              {/* 保存ボタン */}
              <Button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? '保存中...' : 'アクセス制限設定を保存'}
              </Button>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  );
}
