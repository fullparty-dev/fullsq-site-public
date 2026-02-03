import { NextRequest, NextResponse } from 'next/server'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { logger } from '@/lib/logger'
import { createServerSupabaseClient } from '@/lib/supabase'

// App Routerでのファイルサイズ制限設定
export const runtime = 'nodejs'
export const maxDuration = 30

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    const supabase = createServerSupabaseClient()

    // フォームデータを取得
    const formData = await request.formData()
    const fileEntry = formData.get('file')
    const typeEntry = formData.get('type')
    
    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: 'Invalid file data' },
        { status: 400 }
      )
    }
    
    if (!typeEntry || typeof typeEntry !== 'string') {
      return NextResponse.json(
        { error: 'Invalid type data' },
        { status: 400 }
      )
    }
    
    const file = fileEntry
    const type = typeEntry

    if (!file || !type) {
      return NextResponse.json(
        { error: 'File and type are required' },
        { status: 400 }
      )
    }

    logger.info('File upload request', {
      userId: user.id,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      uploadType: type
    })

    // ファイルサイズチェック（Supabaseの制限を考慮）
    const maxSize = type === 'avatar' ? 5 * 1024 * 1024 : 
                   type === 'banner' ? 5 * 1024 * 1024 : 
                   50 * 1024 * 1024 // clip (Supabase制限: 50MB)
    if (file.size > maxSize) {
      logger.warn('File size too large', {
        userId: user.id,
        fileName: file.name,
        fileSize: file.size,
        maxSize: maxSize,
        uploadType: type
      })
      const typeName = type === 'avatar' ? 'アバター' : type === 'banner' ? 'バナー' : 'クリップ'
      return NextResponse.json(
        { error: `${typeName}は${maxSize / 1024 / 1024}MB以下でアップロードしてください` },
        { status: 400 }
      )
    }

    // ファイル形式チェック
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
    const allowedVideoTypes = [
      'video/mp4',           // MP4
      'video/webm',          // WebM
      'video/ogg',           // OGG
      'video/quicktime',     // MOV (QuickTime)
      'video/x-msvideo',     // AVI
      'video/x-matroska',    // MKV
      'video/mp2t',          // M4V
      'video/3gpp',          // 3GP
      'video/x-flv',         // FLV
      'video/x-ms-wmv',      // WMV
      'video/hevc',          // HEVC (H.265)
      'video/x-hevc'         // HEVC (H.265) alternative
    ]
    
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
          { error: 'Invalid file type. Supported formats: MP4, WebM, OGG, MOV, AVI, MKV, M4V, 3GP, FLV, WMV, HEVC' },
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

    // Supabase Storageにアップロード
    const { error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      logger.error('Storage upload error', error, {
        userId: user.id,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        uploadType: type,
        bucketName: bucketName,
        filePath: filePath
      })
      const errorMsg = process.env.NODE_ENV === 'development' ? 'Upload failed: ' + error.message : 'アップロードに失敗しました';
      return NextResponse.json(
        { error: errorMsg },
        { status: 500 }
      )
    }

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
    return handleApiError(error, request, userId, {
      action: 'upload_profile'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
