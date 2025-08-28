'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Crown, ThumbsUp, ThumbsDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { COLORS } from '@/lib/constants/colors'
import type { UserCardProps } from '@/types/schema'

export default function UserCard({
  member,
  party,
  currentUserId,
  showHost = true,
  showEvaluation = false,
  onEvaluation,
  currentRating,
  isEvaluating = false
}: UserCardProps) {
  const router = useRouter()
  const isHost = member.userId === party.hostId
  const isCurrentUser = member.userId === currentUserId

  const handleUserClick = () => {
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
            <Avatar 
              className="h-10 w-10 cursor-pointer"
              onClick={handleUserClick}
            >
              <AvatarImage src={member.user.avatarUrl} />
              <AvatarFallback>
                {member.user.name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center space-x-2">
                <span 
                  className="font-medium cursor-pointer"
                  onClick={handleUserClick}
                >
                  {member.user.name}
                  {isCurrentUser && <span className="text-xs text-muted-foreground">(あなた)</span>}
                </span>
                {showHost && isHost && <Crown className="h-4 w-4 text-yellow-500" />}
              </div>
              <div className="text-sm text-muted-foreground">
                @{member.user.displayID}
                {member.leftAt && (
                  <span className="ml-2 text-xs text-orange-500">
                    (退出済み)
                  </span>
                )}
              </div>
            </div>
          </div>
          
          {showEvaluation && onEvaluation && (
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onEvaluation(member.userId, 'up')
                }}
                disabled={isEvaluating}
              >
                <ThumbsUp 
                  className="h-4 w-4" 
                  style={{ color: currentRating === 'up' ? COLORS.secondary.main : undefined }}
                />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  onEvaluation(member.userId, 'down')
                }}
                disabled={isEvaluating}
              >
                <ThumbsDown 
                  className="h-4 w-4" 
                  style={{ color: currentRating === 'down' ? COLORS.secondary.main : undefined }}
                />
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
