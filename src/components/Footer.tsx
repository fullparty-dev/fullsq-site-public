'use client'

import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Home, Search, User, ShoppingCart, MessageCircle } from 'lucide-react'

import { currentUserId } from '@/lib/mock/currentUserId'

type FooterTab = 'home' | 'search' | 'profile' | 'shop' | 'message'

export default function Footer() {
  const pathname = usePathname()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<FooterTab>('home')
  const currentUser = { id: currentUserId }

  if (pathname === '/') return null

  const tabs = [
    {
      id: 'home' as FooterTab,
      icon: Home,
      label: 'ホーム',
      color: 'text-orange-500',
      path: '/home'
    },
    {
      id: 'search' as FooterTab,
      icon: Search,
      label: '検索',
      color: 'text-blue-500',
      path: '/search'
    },
    {
      id: 'profile' as FooterTab,
      icon: User,
      label: 'プロフィール',
      color: 'text-purple-500',
      path: ''
    },
    {
      id: 'shop' as FooterTab,
      icon: ShoppingCart,
      label: 'ショップ',
      color: 'text-cyan-400',
      path: '/shop'
    },
    {
      id: 'message' as FooterTab,
      icon: MessageCircle,
      label: 'メッセージ',
      color: 'text-purple-400',
      path: '/dm'
    }
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-20 flex items-start">
      <div className="flex justify-between items-start px-6 py-4 w-full">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              className={`flex flex-col items-center justify-start gap-1 px-3 py-2 min-w-0 ${
                isActive ? tab.color : 'text-gray-500'
              }`}
              onClick={() => {
                setActiveTab(tab.id)
                if (tab.id === 'profile') {
                  if (currentUser?.id) {
                    router.push(`/profile/${currentUser.id}`)
                  }
                } else {
                  router.push(tab.path)
                }
              }}
            >
              <Icon className="h-5 w-5" />
            </Button>
          )
        })}
      </div>
    </div>
  )
}