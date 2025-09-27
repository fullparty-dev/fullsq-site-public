'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { CommonHeader } from '@/components/home/HomeHeader';
import Image from 'next/image';
import { getImageUrl } from '@/lib/constants/defaultImages';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

interface User {
  id: string;
  displayID: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
}

export default function UserSearchPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 検索クエリをデバウンス
  const debouncedQuery = useDebouncedValue(searchQuery, 300);

  // ユーザー検索関数
  const searchUsers = useCallback(async (query: string) => {
    const trimmedQuery = query.trim();
    
    // 空文字列または2文字未満の場合は検索しない
    if (!trimmedQuery || trimmedQuery.length < 2) {
      setUsers([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    setUsers([]); // 新しい検索開始時は結果をクリア

    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(trimmedQuery)}&limit=20`);
      
      if (!response.ok) {
        throw new Error('検索に失敗しました');
      }

      const data = await response.json();
      setUsers(data.data.users || []);
    } catch (err) {
      console.error('ユーザー検索エラー:', err);
      setError('検索中にエラーが発生しました');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // デバウンスされたクエリで検索実行
  useEffect(() => {
    if (debouncedQuery && debouncedQuery.length >= 2) {
      searchUsers(debouncedQuery);
    } else if (debouncedQuery.length === 0) {
      setUsers([]);
      setLoading(false);
      setError(null);
    }
  }, [debouncedQuery, searchUsers]);

  // 入力開始時にローディング状態を設定（2文字以上の場合）
  useEffect(() => {
    if (searchQuery.length >= 2 && searchQuery !== debouncedQuery) {
      setLoading(true);
    }
  }, [searchQuery, debouncedQuery]);

  const handleUserClick = (displayID: string) => {
    router.push(`/profile/${displayID}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} backTo="/profile/me" showBorder={true} />
      </header>
      
      <main className="pt-16">
        <div className="p-4">
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <Input
                type="text"
                placeholder="サービスIDで検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
                autoFocus
              />
            </div>

            <div className="space-y-1">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">
                  検索中...
                </div>
              ) : error ? (
                <div className="p-4 text-center text-destructive">
                  {error}
                </div>
              ) : users.length > 0 ? (
                users.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => handleUserClick(user.displayID)}
                    className="w-full p-3 text-left hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-3 rounded-lg border border-transparent hover:border-border"
                  >
                    <Avatar className="w-12 h-12">
                      <Image
                        src={getImageUrl(user.avatarUrl, 'AVATAR')}
                        alt={`${user.name}のアバター`}
                        fill
                        sizes="48px"
                        className="object-cover object-center rounded-full"
                      />
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">
                        {user.name}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        @{user.displayID}
                      </div>
                      {user.bio && (
                        <div className="text-xs text-muted-foreground truncate mt-1">
                          {user.bio}
                        </div>
                      )}
                    </div>
                  </button>
                ))
              ) : searchQuery.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <p className="text-sm">サービスIDを入力して検索してください</p>
                </div>
              ) : searchQuery.length === 1 ? (
                <div className="p-4 text-center text-muted-foreground">
                  2文字以上入力してください
                </div>
              ) : (
                <div className="p-4 text-center text-muted-foreground">
                  ユーザーが見つかりませんでした
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
