'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { User } from '@prisma/client';
import { useCallback, useEffect, useState, Suspense } from 'react';

import { CommonHeader } from '@/components/home/HomeHeader';
import { Avatar } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchUsers } from '@/lib/api/users';
import { getImageUrl } from '@/lib/constants/defaultImages';

function DMUserSearchPageContent() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 検索クエリをデバウンス
  const debouncedQuery = useDebouncedValue(searchQuery, 300);

  // ユーザー検索関数
  const performSearch = useCallback(async (query: string) => {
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
      const result = await searchUsers({ q: trimmedQuery, limit: 20 });
      setUsers(result.data.users || []);
    } catch (_err) {
      setError('検索中にエラーが発生しました');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // デバウンスされたクエリで検索実行
  useEffect(() => {
    if (debouncedQuery && debouncedQuery.length >= 2) {
      void performSearch(debouncedQuery);
    } else if (debouncedQuery.length === 0) {
      setUsers([]);
      setLoading(false);
      setError(null);
    }
  }, [debouncedQuery, performSearch]);

  // 入力開始時にローディング状態を設定（2文字以上の場合）
  useEffect(() => {
    if (searchQuery.length >= 2 && searchQuery !== debouncedQuery) {
      setLoading(true);
    }
  }, [searchQuery, debouncedQuery]);

  const handleUserClick = (e: React.MouseEvent<HTMLButtonElement>, user: User) => {
    e.preventDefault();
    e.stopPropagation();
    // DM専用検索なので、タップでそのままDM画面を開く
    router.push(`/dm/${user.displayID}`);
  };

  return (
    <div className="bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader
          showBackButton={true}
          backTo="/dm"
          showBorder={true}
        />
      </header>

      {/* ヘッダーの下からフッターの上までを検索画面レイアウトとして固定し、その中だけスクロールさせる */}
      <main className="fixed inset-x-0 top-16 bottom-20 overflow-hidden">
        <div className="h-full p-4">
          <div className="max-w-2xl mx-auto h-full flex flex-col">
            <div className="mb-4">
              <Input
                type="text"
                placeholder="サービスIDで検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1">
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
                    onClick={(e) => handleUserClick(e, user)}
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

export default function DMUserSearchPage() {
  return (
    <Suspense fallback={<div className="bg-background min-h-screen" />}>
      <DMUserSearchPageContent />
    </Suspense>
  );
}


