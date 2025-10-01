'use client'

import { Crown, ThumbsUp, ThumbsDown } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { SmartAvatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
// colors.tsは削除され、globals.cssで一元管理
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
            <SmartAvatar 
              src={member.user.avatarUrl || null} 
              alt={member.user.name}
              className="h-10 w-10 cursor-pointer"
              size={40}
              onClick={handleUserClick}
            />
            <div>
              <div className="flex items-center space-x-2">
                <span 
                  className="font-medium cursor-pointer"
                  onClick={handleUserClick}
                >
                  {member.user.name}
                  {isCurrentUser && <span className="text-xs text-muted-foreground">(あなた)</span>}
                </span>
                {showHost && isHost && <Crown className="h-4 w-4 text-[hsl(var(--state-warning))]" />}
              </div>
              <div className="text-sm text-muted-foreground">
                @{member.user.displayID}
                {member.leftAt && (
                  <span className="ml-2 text-xs text-[hsl(var(--state-warning))]">
                    (退出済み)
                  </span>
                )}
              </div>
            </div>
          </div>
          
          {showEvaluation && onEvaluation && (
            <div className="flex space-x-2">
              <Badge
                variant={currentRating === 'up' ? 'filterSelected' : 'filter'}
                className={`p-2 ${isEvaluating ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                onClick={isEvaluating ? undefined : (e) => {
                  e.stopPropagation()
                  onEvaluation(member.userId, 'up')
                }}
              >
                <ThumbsUp className="h-4 w-4" />
              </Badge>
              <Badge
                variant={currentRating === 'down' ? 'filterSelected' : 'filter'}
                className={`p-2 ${isEvaluating ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                onClick={isEvaluating ? undefined : (e) => {
                  e.stopPropagation()
                  onEvaluation(member.userId, 'down')
                }}
              >
                <ThumbsDown className="h-4 w-4" />
              </Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
