import { Construction, LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface DevelopmentCardProps {
  title: string;
  description?: string;
  showBackButton?: boolean;
  icon?: LucideIcon;
}

export function DevelopmentCard({
  title,
  description = "この機能は現在開発中です。",
  showBackButton = false,
  icon: Icon = Construction
}: DevelopmentCardProps) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center gap-2">
          <Icon className="h-6 w-6" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-center space-y-4">
          <Construction className="h-16 w-16 mx-auto text-muted-foreground" />
          <div>
            <h2 className="text-lg font-semibold mb-2">開発中</h2>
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
