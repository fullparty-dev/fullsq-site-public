'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, Mail, CheckCircle } from 'lucide-react';

export default function DevEmailHelper() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleConfirmEmail = async () => {
    if (!email) {
      setMessage('メールアドレスを入力してください');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/dev/confirm-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('✅ メール確認が完了しました！ログインしてください。');
      } else {
        setMessage(`❌ エラー: ${data.error || 'メール確認に失敗しました'}`);
      }
    } catch (error) {
      console.error('DevEmailHelper error:', error);
      setMessage('❌ エラー: サーバーとの通信に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  // 開発環境でのみ表示
  // if (process.env.NODE_ENV !== 'development') {
  //   return null;
  // }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Info className="h-5 w-5" />
          開発環境用ヘルパー
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <Mail className="h-4 w-4" />
          <AlertDescription>
            開発環境では、メール確認を手動で完了できます。
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <Label htmlFor="email">メールアドレス</Label>
          <Input
            id="email"
            type="email"
            placeholder="test@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <Button 
          onClick={handleConfirmEmail} 
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? '確認中...' : 'メール確認を完了'}
        </Button>

        {message && (
          <Alert className={message.includes('✅') ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}

        <div className="text-xs text-muted-foreground">
          <p>または、ターミナルで以下を実行:</p>
          <code className="block bg-muted p-2 rounded mt-1">
            node scripts/confirm-user-email.js {email || 'your-email@example.com'}
          </code>
        </div>
      </CardContent>
    </Card>
  );
}
