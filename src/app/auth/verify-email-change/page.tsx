'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

function VerifyEmailChangeContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const router = useRouter()

  useEffect(() => {
    const handleEmailChange = async () => {
      try {
        // Supabaseの認証リンクからセッションを取得
        const { data, error } = await supabase.auth.getSession()
        
        if (error) {
          console.error('Session error:', error)
          setStatus('error')
          setMessage('認証エラーが発生しました')
          return
        }

        if (data.session) {
          // セッションが存在する場合、メールアドレス変更が成功している
          setStatus('success')
          setMessage('メールアドレスが正常に変更されました')
        } else {
          // フラグメントからセッションを設定
          if (window.location.hash && window.location.hash.includes('access_token')) {
            const hash = window.location.hash.substring(1)
            const hashParams = new URLSearchParams(hash)
            const accessToken = hashParams.get('access_token')
            const refreshToken = hashParams.get('refresh_token')
            
            if (accessToken) {
              const { error: setSessionError } = await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken || '',
              })
              
              if (setSessionError) {
                console.error('Set session error:', setSessionError)
                setStatus('error')
                setMessage('認証セッションの設定に失敗しました')
                return
              }
              
              setStatus('success')
              setMessage('メールアドレスが正常に変更されました')
            } else {
              setStatus('error')
              setMessage('認証トークンが見つかりません')
            }
          } else {
            setStatus('error')
            setMessage('無効なリンクです')
          }
        }
      } catch (error) {
        console.error('Email change verification error:', error)
        setStatus('error')
        setMessage('メールアドレス変更の確認に失敗しました')
      }
    }

    handleEmailChange()
  }, [])

  const handleGoToAccount = () => {
    router.push('/account')
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">メールアドレス変更確認</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === 'loading' && (
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <p>メールアドレスの変更を確認中...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center space-y-4">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
              <p className="text-green-700">{message}</p>
              <Button variant="outline" onClick={handleGoToAccount} className="w-full">
                アカウント管理へ
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center space-y-4">
              <XCircle className="h-12 w-12 mx-auto text-red-500" />
              <p className="text-red-700">{message}</p>
              <Button variant="outline" onClick={handleGoToAccount} className="w-full">
                アカウント管理へ
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function VerifyEmailChangePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">メールアドレス変更確認</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <p>読み込み中...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyEmailChangeContent />
    </Suspense>
  )
}
