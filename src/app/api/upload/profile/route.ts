import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { logger } from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    console.log('🔄 Profile upload API called')
    
    // 認証チェック
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No authorization header')
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    console.log('🔑 Token received:', token.substring(0, 20) + '...')
    
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      console.log('❌ Auth error:', authError?.message || 'No user')
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    console.log('✅ User authenticated:', user.id)

    // フォームデータを取得
    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string

    console.log('📁 File info:', {
      name: file?.name,
      size: file?.size,
      type: file?.type
    })
    console.log('🏷️ Upload type:', type)

    if (!file || !type) {
      console.log('❌ Missing file or type')
      return NextResponse.json(
        { error: 'File and type are required' },
        { status: 400 }
      )
    }

    // ファイルサイズチェック
    const maxSize = type === 'avatar' ? 5 * 1024 * 1024 : 
                   type === 'banner' ? 10 * 1024 * 1024 : 
                   50 * 1024 * 1024 // clip
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File size too large. Max size: ${maxSize / 1024 / 1024}MB` },
        { status: 400 }
      )
    }

    // ファイル形式チェック
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
    const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/ogg']
    
    if (type === 'avatar' || type === 'banner') {
      if (!allowedImageTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' },
          { status: 400 }
        )
      }
    } else if (type === 'clip') {
      if (!allowedVideoTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Invalid file type. Only MP4, WebM, and OGG are allowed' },
          { status: 400 }
        )
      }
    }

    // バケット名を決定
    const bucketName = type === 'avatar' ? 'avatars' : 
                      type === 'banner' ? 'banners' : 
                      'clips'

    // ファイル名を生成
    const timestamp = Date.now()
    const fileExt = file.name.split('.').pop() || 'bin'
    const fileName = `${timestamp}_${user.id}.${fileExt}`
    const filePath = `${user.id}/${fileName}`

    console.log(`📤 Uploading to bucket: ${bucketName}, path: ${filePath}`)
    
    // Supabase Storageにアップロード
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      console.error('❌ Storage upload error:', error)
      logger.error('Storage upload error:', error)
      return NextResponse.json(
        { error: 'Upload failed: ' + error.message },
        { status: 500 }
      )
    }

    console.log('✅ File uploaded successfully')

    // 公開URLを取得
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath)

    logger.userAction('profile_upload', user.id, 'profile', {
      type,
      filePath,
      fileSize: file.size
    })

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: filePath
    })

  } catch (error) {
    logger.error('Profile upload error:', error instanceof Error ? error : new Error(String(error)))
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
