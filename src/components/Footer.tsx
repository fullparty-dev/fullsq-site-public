'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Home, Search, User, ShoppingCart, MessageCircle } from 'lucide-react'

import { currentUserId } from '@/lib/mock/currentUserId'
import { useGameStore } from '@/store/useGameStore'

type FooterTab = 'home' | 'search' | 'profile' | 'shop' | 'message'

export default function Footer() {
  const pathname = usePathname()
  const router = useRouter()
  const currentUser = { id: currentUserId }
  const selectedGame = useGameStore((state) => state.selectedGame)

  if (pathname === '/') return null

  const tabs = [
    {
      id: 'home' as FooterTab,
      icon: Home,
      label: 'ホーム',
      path: '/home'
    },
    {
      id: 'search' as FooterTab,
      icon: Search,
      label: '検索',
      path: selectedGame ? `/search/${selectedGame.id}` : '/search'
    },
    {
      id: 'profile' as FooterTab,
      icon: User,
      label: 'プロフィール',
      path: ''
    },
    {
      id: 'shop' as FooterTab,
      icon: ShoppingCart,
      label: 'ショップ',
      path: '/shop'
    },
    {
      id: 'message' as FooterTab,
      icon: MessageCircle,
      label: 'メッセージ',
      path: '/dm'
    }
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-20 flex items-start">
      <div className="flex justify-between items-start px-6 py-4 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive =
            (tab.id === 'profile' && pathname === `/profile/${currentUser.id}`) ||
            (tab.path !== '' && pathname.startsWith(tab.path))

          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              className={`flex flex-col items-center justify-start gap-1 px-3 py-2 min-w-0 ${
                isActive ? '!text-green-500' : '!text-gray-400'
              }`}
              onClick={() => {
                if (tab.id === 'profile') {
                  if (currentUser?.id) {
                    router.push(`/profile/${currentUser.id}`)
                  }
                } else {
                  router.push(tab.path)
                }
              }}
            >
              <Icon className="h-5 w-5 mt-[-10px]" />
            </Button>
          )
        })}
      </div>
    </div>
  )
}