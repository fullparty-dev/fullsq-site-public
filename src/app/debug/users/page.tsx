'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function DebugUsersPage() {
  const [displayId, setDisplayId] = useState('');
  const [result, setResult] = useState<{ status?: number; data?: unknown; error?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const searchUser = async () => {
    if (!displayId) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/auth/get-email-by-id', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ displayId }),
      });
      
      const data = await response.json();
      setResult({ status: response.status, data });
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : 'Unknown error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>ユーザーデバッグ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="displayIDを入力"
                value={displayId}
                onChange={(e) => setDisplayId(e.target.value)}
              />
              <Button onClick={searchUser} disabled={loading}>
                {loading ? '検索中...' : '検索'}
              </Button>
            </div>
            
            {result && (
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <h3 className="font-semibold mb-2">結果:</h3>
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
