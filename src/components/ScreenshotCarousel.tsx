'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

interface ScreenshotData {
  src: string
  alt: string
  description: string
}

const screenshots: ScreenshotData[] = [
  {
    src: '/image1.PNG',
    alt: 'ゲーム選択画面',
    description: 'パーティを組みたいゲームを選択'
  },
  {
    src: '/image2.PNG',
    alt: 'パーティ一覧画面',
    description: '募集中のパーティを確認'
  },
  {
    src: '/image3.PNG',
    alt: 'パーティ参加画面',
    description: 'ロールを選択しパーティに参加'
  },
  {
    src: '/image4.PNG',
    alt: 'パーティ作成画面',
    description: '自分でパーティを作成'
  },
  {
    src: '/image5.PNG',
    alt: 'ID交換画面',
    description: 'IDを交換しゲームをプレイ'
  },
  {
    src: '/image6.PNG',
    alt: '評価機能',
    description: 'パーティメンバーを評価'
  },
  {
    src: '/image7.PNG',
    alt: 'プロフィール画面',
    description: 'クリップで自分をアピール'
  }
]

export default function ScreenshotCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0)

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? screenshots.length - 1 : prevIndex - 1
    )
  }

  const goToNext = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === screenshots.length - 1 ? 0 : prevIndex + 1
    )
  }

  const goToSlide = (index: number) => {
    setCurrentIndex(index)
  }

  return (
    <div className="w-full max-w-xs sm:max-w-sm mx-auto">
      {/* 説明テキスト、インジケーター、カウンター */}
      <div className="text-center mb-6">
        <p className="text-[hsl(var(--theme-foreground))] font-bold text-lg mb-4">
          {screenshots[currentIndex]?.description || ''}
        </p>
        
        {/* ドットインジケーター */}
        <div className="flex justify-center space-x-2">
          {screenshots.map((screenshot, index) => (
            <button
              key={`dot-${screenshot.src}`}
              onClick={() => goToSlide(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex 
                  ? 'bg-[hsl(var(--theme-foreground))]' 
                  : 'bg-[hsl(var(--theme-foreground))]/50 hover:bg-[hsl(var(--theme-foreground))]/70'
              }`}
              aria-label={`画像${index + 1}に移動`}
            />
          ))}
        </div>
      </div>
      
      {/* メイン画像表示エリア */}
      <div className="relative bg-[hsl(var(--theme-card))] rounded-lg p-2 mb-4 shadow-lg max-w-[280px] sm:max-w-sm md:max-w-md lg:max-w-lg mx-auto">
        <div className="relative w-full aspect-[2/3] overflow-hidden rounded-lg">
          <Image
            src={screenshots[currentIndex]?.src || ''}
            alt={screenshots[currentIndex]?.alt || ''}
            fill
            className="object-cover"
            style={{ objectPosition: 'center center' }}
            priority={currentIndex === 0}
          />
        </div>
        
        {/* ナビゲーションボタン */}
        <button
          onClick={goToPrevious}
          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-[hsl(var(--theme-foreground))]/50 hover:bg-[hsl(var(--theme-foreground))]/70 text-[hsl(var(--theme-background))] rounded-full p-2 transition-colors"
          aria-label="前の画像"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        
        <button
          onClick={goToNext}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-[hsl(var(--theme-foreground))]/50 hover:bg-[hsl(var(--theme-foreground))]/70 text-[hsl(var(--theme-background))] rounded-full p-2 transition-colors"
          aria-label="次の画像"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}