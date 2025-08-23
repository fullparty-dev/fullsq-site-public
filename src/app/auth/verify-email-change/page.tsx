'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

function VerifyEmailChangeContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const router = useRouter()
  const { fetchUserData } = useAuth()

  useEffect(() => {
    const handleEmailChange = async () => {
      try {
        // URLパラメータとフラグメントを確認
        const urlParams = new URLSearchParams(window.location.search)
        let token = urlParams.get('token')
        let type = urlParams.get('type')
        const hash = window.location.hash
        
        // URL全体からトークンを抽出（Supabase認証リンク対応）
        if (!token && typeof window !== 'undefined') {
          const urlToken = window.location.href.match(/[?&]token=([^&]+)/)?.[1]
          const urlType = window.location.href.match(/[?&]type=([^&]+)/)?.[1]
          if (urlToken) {
            token = urlToken
            type = urlType || type
          }
        }
        
        console.log('Email change verification:', { 
          token, 
          type, 
          hash: hash ? 'present' : 'none',
          fullUrl: window.location.href,
          searchParams: window.location.search,
          hashParams: hash ? new URLSearchParams(hash.substring(1)).toString() : 'none'
        })
        
        // フラグメントがある場合は、パスワードリセットと同様の処理
        if (hash && hash.includes('access_token')) {
          const hashParams = new URLSearchParams(hash.substring(1))
          const accessToken = hashParams.get('access_token')
          const refreshToken = hashParams.get('refresh_token')
          const type = hashParams.get('type')
          
          console.log('Hash tokens:', { accessToken: !!accessToken, refreshToken: !!refreshToken, type })
          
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
            
            // メールアドレス変更の最終確認
            if (type === 'email_change') {
              setStatus('success')
              setMessage('メールアドレスが正常に変更されました')
            } else {
              setStatus('success')
              setMessage('確認メールを送信しました。新しいメールアドレスをご確認ください。')
            }
            return
          }
        }
        
        // 通常のトークンベースの確認
        if (!token || type !== 'email_change') {
          setStatus('error')
          setMessage('無効なリンクです')
          return
        }

        // メールアドレス変更の確認
        // トークンを使用してメールアドレス変更を確認
        const { error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'email_change'
        })

        if (error) {
          console.error('Email change verification error:', error)
          setStatus('error')
          setMessage('メールアドレス変更の確認に失敗しました')
        } else {
          setStatus('success')
          setMessage('メールアドレスが正常に変更されました。アカウント管理ページで新しいメールアドレスをご確認ください。')
          // ユーザー情報を更新
          await fetchUserData()
        }
      } catch (error) {
        console.error('Email change verification error:', error)
        setStatus('error')
        setMessage('メールアドレス変更の確認に失敗しました')
      }
    }

    handleEmailChange()
  }, [fetchUserData])

  const handleGoToAccount = () => {
    // アカウント管理ページに移動（リロードなし）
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
