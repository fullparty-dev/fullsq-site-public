'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, XCircle, Loader2, Mail, AlertCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'

function VerifyEmailChangeContent() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'pending'>('loading')
  const [message, setMessage] = useState('')
  // メール変更の状態管理（将来的な拡張用）
  // const [emailChangeStatus, setEmailChangeStatus] = useState<{
  //   oldEmailConfirmed: boolean
  //   newEmailConfirmed: boolean
  //   oldEmail?: string
  //   newEmail?: string
  // }>({
  //   oldEmailConfirmed: false,
  //   newEmailConfirmed: false
  // })
  const router = useRouter()
  const { fetchUserData, user } = useAuth()

  useEffect(() => {
    const handleEmailChange = async () => {
      try {
        // URLパラメータとフラグメントを確認
        const urlParams = new URLSearchParams(window.location.search)
        let token = urlParams.get('token') || urlParams.get('code')
        let type = urlParams.get('type')
        const hash = window.location.hash
        
        // URL全体からトークンを抽出（Supabase認証リンク対応）
        if (!token && typeof window !== 'undefined') {
          const urlToken = window.location.href.match(/[?&]token=([^&]+)/)?.[1]
          const urlCode = window.location.href.match(/[?&]code=([^&]+)/)?.[1]
          const urlType = window.location.href.match(/[?&]type=([^&]+)/)?.[1]
          if (urlToken || urlCode) {
            token = urlToken || urlCode || null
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
              // ユーザー情報を更新
              await fetchUserData()
              setStatus('success')
              setMessage('メールアドレスが正常に変更されました')
            } else {
              setStatus('success')
              setMessage('確認メールを送信しました。新しいメールアドレスに送信されたメールをご確認ください。')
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
        const { error } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: 'email_change'
        })

        if (error) {
          console.error('Email change verification error:', error)
          setStatus('error')
          setMessage('メールアドレス変更の確認に失敗しました')
        } else {
          // ユーザー情報を更新
          await fetchUserData()
          setStatus('success')
          setMessage('メールアドレスが正常に変更されました。新しいメールアドレスでログインできるようになりました。')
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

  const handleGoToHome = () => {
    // ホームページに移動
    router.push('/home')
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl flex items-center justify-center gap-2">
            <Mail className="h-6 w-6" />
            メールアドレス変更確認
          </CardTitle>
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
              {user?.email && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-800">
                    新しいメールアドレス: <strong>{user.email}</strong>
                  </p>
                </div>
              )}
              <div className="space-y-2">
                <Button onClick={handleGoToAccount} className="w-full">
                  アカウント管理へ
                </Button>
                <Button variant="outline" onClick={handleGoToHome} className="w-full">
                  ホームへ戻る
                </Button>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center space-y-4">
              <XCircle className="h-12 w-12 mx-auto text-red-500" />
              <p className="text-red-700">{message}</p>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  メールアドレス変更に失敗しました。もう一度お試しください。
                </p>
              </div>
              <div className="space-y-2">
                <Button variant="outline" onClick={handleGoToAccount} className="w-full">
                  アカウント管理へ
                </Button>
                <Button variant="outline" onClick={handleGoToHome} className="w-full">
                  ホームへ戻る
                </Button>
              </div>
            </div>
          )}

          {status === 'pending' && (
            <div className="text-center space-y-4">
              <AlertCircle className="h-12 w-12 mx-auto text-yellow-500" />
              <p className="text-yellow-700">メールアドレス変更の確認中...</p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  変更前と変更後の両方のメールアドレスを確認してください。
                </p>
              </div>
              <div className="space-y-2">
                <Button variant="outline" onClick={handleGoToAccount} className="w-full">
                  アカウント管理へ
                </Button>
                <Button variant="outline" onClick={handleGoToHome} className="w-full">
                  ホームへ戻る
                </Button>
              </div>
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
