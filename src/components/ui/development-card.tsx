import { Calendar, LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { ReactElement } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface DevelopmentCardProps {
  title: string;
  description?: string;
  showBackButton?: boolean;
  icon?: LucideIcon | (() => ReactElement);
}

export function DevelopmentCard({
  title,
  description = "この機能は近日公開予定です。",
  showBackButton = false,
  icon: Icon = Calendar
}: DevelopmentCardProps) {
  const renderIcon = () => {
    if (typeof Icon === 'function' && Icon.prototype === undefined) {
      // Reactコンポーネント関数の場合（SoloSqIconなど）
      // DevelopmentCardでは24px (h-6 w-6)に合わせるため、scale=1.2で拡大
      // ベースサイズ20px * 1.2 = 24px（矢印サイズのみ拡大、配置間隔は固定）
      const Component = Icon as (props: { scale?: number }) => ReactElement;
      return <Component scale={1.2} />;
    }
    // LucideIconの場合
    const LucideIcon = Icon as LucideIcon;
    return <LucideIcon className="h-6 w-6" />;
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          {renderIcon()}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-center space-y-4">
          <Calendar className="h-16 w-16 mx-auto text-muted-foreground" />
          <div>
            <h2 className="text-lg font-semibold mb-2">近日公開</h2>
            <p className="text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        {showBackButton && (
          <Button variant="outline" asChild className="w-full">
            <Link href="/home/participating">
              ホームに戻る
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
