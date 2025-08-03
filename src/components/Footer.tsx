'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Home, Search, User, ShoppingCart, MessageCircle } from 'lucide-react'

type FooterTab = 'home' | 'search' | 'profile' | 'shop' | 'message'

export default function Footer() {
  const [activeTab, setActiveTab] = useState<FooterTab>('home')

  const tabs = [
    {
      id: 'home' as FooterTab,
      icon: Home,
      label: 'ホーム',
      color: 'text-orange-500'
    },
    {
      id: 'search' as FooterTab,
      icon: Search,
      label: '検索',
      color: 'text-blue-500'
    },
    {
      id: 'profile' as FooterTab,
      icon: User,
      label: 'プロフィール',
      color: 'text-purple-500'
    },
    {
      id: 'shop' as FooterTab,
      icon: ShoppingCart,
      label: 'ショップ',
      color: 'text-cyan-400'
    },
    {
      id: 'message' as FooterTab,
      icon: MessageCircle,
      label: 'メッセージ',
      color: 'text-purple-400'
    }
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe">
      <div className="flex justify-around items-center py-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          
          return (
            <Button
              key={tab.id}
              variant="ghost"
              size="sm"
              className={`flex flex-col items-center gap-1 px-3 py-2 min-w-0 ${
                isActive ? tab.color : 'text-gray-500'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{tab.label}</span>
            </Button>
          )
        })}
      </div>
    </div>
  )
} 