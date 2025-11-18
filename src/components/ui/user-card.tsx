'use client'

import { Crown } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { SmartAvatar } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
// colors.tsは削除され、globals.cssで一元管理
// UserCardPropsは削除されたため、直接定義
interface UserCardProps {
  member: {
    id: string;
    userId: string;
    user: {
      id: string;
      name: string;
      displayID: string;
      avatarUrl?: string;
    };
  };
}

export default function UserCard({
  member
}: UserCardProps) {
  const router = useRouter()
  const isHost = false // partyが削除されたため常にfalse
  const isCurrentUser = false // currentUserIdが削除されたため常にfalse

  const handleUserClick = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    router.push(`/profile/${member.user.displayID}`)
  }

  return (
    <Card 
      className={`border border-border ${
        isCurrentUser ? 'ring-2 ring-primary/20' : ''
      }`}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <SmartAvatar 
              src={member.user.avatarUrl || null} 
              alt={member.user.name}
              className="h-10 w-10 cursor-pointer"
              size={40}
              onClick={(e) => handleUserClick(e)}
            />
            <div>
              <div className="flex items-center space-x-2">
                <span 
                  className="font-medium cursor-pointer"
                  onClick={(e) => handleUserClick(e)}
                >
                  {member.user.name}
                  {isCurrentUser && <span className="text-xs text-muted-foreground">(あなた)</span>}
                </span>
                {false && isHost && <Crown className="h-4 w-4 text-[hsl(var(--state-warning))]" />}
              </div>
              <div className="text-sm text-muted-foreground">
                @{member.user.displayID}
              </div>
            </div>
          </div>
          
        </div>
      </CardContent>
    </Card>
  )
}



