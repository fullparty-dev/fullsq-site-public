import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { forwardRef } from "react"

import { cn } from "@/lib/utils"
import { analytics } from "@/lib/analytics"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-secondary text-secondary-foreground shadow hover:bg-secondary/80",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  disableTracking?: boolean // イベント追跡を無効化するオプション
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, disableTracking = false, onClick, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    
    // ボタンのラベルを取得するヘルパー関数
    const getButtonLabel = (): string => {
      // 1. aria-labelを優先
      const ariaLabel = (props as React.ButtonHTMLAttributes<HTMLButtonElement>)['aria-label']
      if (ariaLabel) {
        return ariaLabel
      }
      // 2. data-button-label属性を確認
      const dataLabel = (props as React.ButtonHTMLAttributes<HTMLButtonElement> & { 'data-button-label'?: string })['data-button-label']
      if (dataLabel) {
        return dataLabel
      }
      // 3. childrenからテキストを抽出
      if (props.children) {
        if (typeof props.children === 'string') {
          return props.children.trim() || 'button'
        }
        if (typeof props.children === 'number') {
          return String(props.children)
        }
        if (React.isValidElement(props.children)) {
          // React要素の場合、再帰的にテキストを取得
          const getTextFromElement = (element: React.ReactNode): string => {
            if (typeof element === 'string' || typeof element === 'number') {
              return String(element).trim()
            }
            if (React.isValidElement(element)) {
              const props = element.props as { children?: React.ReactNode };
              if (props.children) {
                return getTextFromElement(props.children)
              }
            }
            if (Array.isArray(element)) {
              return element.map(getTextFromElement).filter(Boolean).join(' ').trim()
            }
            return ''
          }
          const text = getTextFromElement(props.children)
          return text || 'button'
        }
        if (Array.isArray(props.children)) {
          const text = props.children
            .map(child => {
              if (typeof child === 'string' || typeof child === 'number') {
                return String(child).trim()
              }
              return ''
            })
            .filter(Boolean)
            .join(' ')
          return text || 'button'
        }
      }
      return 'button'
    }

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      // イベント追跡（無効化されていない場合）
      if (!disableTracking && !asChild) {
        const buttonLabel = getButtonLabel()
        const buttonVariant = variant || 'default'
        const location = typeof window !== 'undefined' ? window.location.pathname : ''
        analytics.trackButtonClick(buttonLabel, buttonVariant, location)
      }
      
      // 元のonClickハンドラーを実行
      onClick?.(e)
    }

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        onClick={handleClick}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
