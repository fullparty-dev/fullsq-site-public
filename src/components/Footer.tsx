'use client'

import { Home, Search, User, Mail, type LucideIcon } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, type ReactElement } from 'react'

import { Button } from '@/components/ui/button'
import { SoloSqIcon } from '@/components/ui/solosq-icon'

type FooterTab = 'home' | 'search' | 'solosq' | 'profile' | 'message'
type IconType = LucideIcon | (() => ReactElement)

export default function Footer() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [lastSearchPath, setLastSearchPath] = useState<string>(() => {
    // 初期値をlocalStorageから取得
    if (typeof window !== 'undefined') {
      return localStorage.getItem('lastSearchPath') || '/search';
    }
    return '/search';
  })


  // 検索ページの履歴を記録（クエリパラメータも含む）
  useEffect(() => {
    if (pathname.startsWith('/search/') && pathname !== '/search') {
      const fullPath = searchParams.toString() 
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      setLastSearchPath(fullPath);
      localStorage.setItem('lastSearchPath', fullPath);
    }
  }, [pathname, searchParams]);

  // フッターを非表示にするページ
  if (
    pathname === '/' || 
    pathname === '/how-to-ios' || 
    pathname === '/how-to-android' ||
    pathname === '/maintenance' ||
    pathname === '/banned' ||
    pathname === '/terms' ||
    pathname === '/privacy-policy' ||
    pathname === '/cookies' ||
    pathname === '/support' ||
    pathname.startsWith('/auth/')
  ) return null

  // 現在のURLから適切な検索パスを決定
  const getSearchPath = () => {
    // 既に特定のゲームの検索ページにいる場合はクエリパラメータも含む
    if (pathname.startsWith('/search/') && pathname !== '/search') {
      return searchParams.toString() 
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
    }
    
    // 投稿ページにいる場合は対応する検索ページに（クエリパラメータも維持）
    if (pathname.startsWith('/post/')) {
      const gameId = pathname.split('/')[2];
      return searchParams.toString()
        ? `/search/${gameId}?${searchParams.toString()}`
        : `/search/${gameId}`;
    }
    
    // その他の場合は最後の検索ページまたは検索トップ
    return lastSearchPath;
  };

  const tabs: Array<{
    id: FooterTab;
    icon: IconType;
    label: string;
    path: string;
  }> = [
    {
      id: 'home' as FooterTab,
      icon: Home,
      label: 'ホーム',
      path: '/home/participating'
    },
    {
      id: 'search' as FooterTab,
      icon: Search,
      label: '検索',
      path: getSearchPath()
    },
    {
      id: 'solosq' as FooterTab,
      icon: () => <SoloSqIcon />,
      label: 'ソロスク',
      path: '/solosq'
    },
    {
      id: 'profile' as FooterTab,
      icon: User,
      label: 'プロフィール',
      path: '/profile/me'
    },
    {
      id: 'message' as FooterTab,
      icon: Mail,
      label: 'メッセージ',
      path: '/dm'
    }
  ]


  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border h-20 flex items-start">
      <div className="flex justify-between items-start px-6 py-2 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive =
            (tab.id === 'profile' && pathname.startsWith('/profile')) ||
            (tab.id === 'search' && pathname.startsWith('/search')) ||
            (tab.id === 'home' && (pathname.startsWith('/home') || pathname === '/home')) ||
            (tab.id === 'solosq' && pathname.startsWith('/solosq')) ||
            (tab.id === 'message' && pathname.startsWith('/dm'))

          const renderIcon = () => {
            if (typeof Icon === 'function' && Icon.prototype === undefined) {
              // Reactコンポーネント関数の場合（SoloSqIconなど）
              const Component = Icon as () => ReactElement;
              return <Component />;
            }
            // LucideIconの場合
            const LucideIcon = Icon as LucideIcon;
            return <LucideIcon className="!h-5 !w-5" style={{ height: '20px', width: '20px' }} />;
          };

          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              className={`flex flex-col items-center justify-start gap-1 px-3 py-1 min-w-0 hover:bg-transparent ${
                isActive ? '!text-[hsl(var(--theme-foreground))]' : '!text-muted-foreground'
              }`}
              onClick={() => {
                router.push(tab.path)
              }}
            >
              {renderIcon()}
            </Button>
          )
        })}
      </div>
    </div>
  )
}