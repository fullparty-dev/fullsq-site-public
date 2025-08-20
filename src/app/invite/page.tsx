import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, Construction } from 'lucide-react'
import Link from 'next/link'
import { CommonHeader } from "@/components/home/HomeHeader";

export default function InvitePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 left-0 right-0 z-50 bg-card">
        <CommonHeader showBackButton={true} />
      </header>
      <div className="pt-16 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            <Users className="h-6 w-6" />
            友達紹介
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <Construction className="h-16 w-16 mx-auto text-muted-foreground" />
            <div>
              <h2 className="text-lg font-semibold mb-2">開発中</h2>
              <p className="text-muted-foreground">
                友達紹介機能は現在開発中です。
                <br />
                後日リリース予定です。
              </p>
            </div>
          </div>
          
          <Button variant="outline" asChild className="w-full">
            <Link href="/home">
              ホームに戻る
            </Link>
          </Button>
        </CardContent>
      </Card>
      </div>
    </div>
  )
}
