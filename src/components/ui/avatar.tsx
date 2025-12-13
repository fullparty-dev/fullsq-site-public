"use client"

import * as AvatarPrimitive from "@radix-ui/react-avatar"
import Image from "next/image"
import * as React from "react"
import { forwardRef } from 'react';

import { cn } from "@/lib/utils"

const Avatar = forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full",
      className
    )}
    {...props}
  />
))
Avatar.displayName = AvatarPrimitive.Root.displayName

const AvatarImage = forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full", className)}
    {...props}
  />
))
AvatarImage.displayName = AvatarPrimitive.Image.displayName

const AvatarFallback = forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full bg-muted text-muted-foreground",
      className
    )}
    {...props}
  />
))
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName

// 初期アイコンを自動表示するカスタムAvatarコンポーネント
interface SmartAvatarProps {
  src?: string | null
  alt?: string
  fallback?: React.ReactNode
  className?: string
  size?: number
  onClick?: ((e?: React.MouseEvent) => void) | undefined
}

const SmartAvatar = forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  SmartAvatarProps
>(({ src, alt, fallback, className, size = 40, onClick, ...props }, ref) => {
  const hasValidAvatar = src && src.trim() !== ''
  
  return (
    <Avatar 
      className={cn("relative flex shrink-0 overflow-hidden rounded-full", className)} 
      ref={ref} 
      onClick={(e) => onClick?.(e)}
      {...props}
    >
      {hasValidAvatar ? (
        <AvatarImage src={src} alt={alt} />
      ) : (
        // 初期アイコンを表示
        <div className="flex h-full w-full items-center justify-center rounded-full bg-muted">
          <Image
            src="/assets/defaults/default-avatar.svg"
            alt="デフォルトアバター"
            width={size}
            height={size}
            className="h-full w-full object-cover"
          />
        </div>
      )}
      {/* フォールバックは初期アイコンがある場合は非表示 */}
      {hasValidAvatar && fallback && (
        <AvatarFallback>
          {fallback}
        </AvatarFallback>
      )}
    </Avatar>
  )
})
SmartAvatar.displayName = "SmartAvatar"

export { Avatar, AvatarImage, AvatarFallback, SmartAvatar }
