import { NextRequest, NextResponse } from 'next/server'

import { parseJsonBody } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    // 認証チェック
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      fileName?: string;
      fileType?: string;
      uploadType?: string;
    }>(request, 'presigned URL');

    if (parseError) {
      return parseError;
    }

    const { fileName, fileType, uploadType } = body

    if (!fileName || !fileType || !uploadType) {
      return NextResponse.json(
        { error: 'fileName, fileType, and uploadType are required' },
        { status: 400 }
      )
    }

    // ファイル形式チェック
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
    const allowedVideoTypes = [
      'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime',
      'video/x-msvideo', 'video/x-matroska', 'video/mp2t', 'video/3gpp',
      'video/x-flv', 'video/x-ms-wmv', 'video/hevc', 'video/x-hevc'
    ]
    
    if (uploadType === 'avatar' || uploadType === 'banner') {
      if (!allowedImageTypes.includes(fileType)) {
        return NextResponse.json(
          { error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' },
          { status: 400 }
        )
      }
    } else if (uploadType === 'clip') {
      if (!allowedVideoTypes.includes(fileType)) {
        return NextResponse.json(
          { error: 'Invalid file type. Supported formats: MP4, WebM, OGG, MOV, AVI, MKV, M4V, 3GP, FLV, WMV, HEVC' },
          { status: 400 }
        )
      }
    }

    // バケット名を決定
    const bucketName = uploadType === 'avatar' ? 'avatars' : 
                      uploadType === 'banner' ? 'banners' : 
                      'clips'

    // ファイル名を生成
    const timestamp = Date.now()
    const fileExt = fileName.split('.').pop() || 'bin'
    const finalFileName = `${timestamp}_${user.id}.${fileExt}`
    const filePath = `${user.id}/${finalFileName}`

    // プリサインドURLを生成
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUploadUrl(filePath)

    if (error) {
      logger.error('Failed to create signed upload URL', error, {
        userId: user.id,
        fileName: finalFileName,
        fileType: fileType,
        uploadType: uploadType,
        bucketName: bucketName,
        filePath: filePath
      })
      return NextResponse.json(
        { error: 'Failed to create upload URL' },
        { status: 500 }
      )
    }

    logger.info('Created signed upload URL', {
      userId: user.id,
      fileName: finalFileName,
      fileType: fileType,
      uploadType: uploadType,
      bucketName: bucketName,
      filePath: filePath
    })

    return NextResponse.json({
      success: true,
      uploadUrl: data.signedUrl,
      path: filePath,
      publicUrl: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucketName}/${filePath}`
    })

  } catch (_error) {
    logger.error('Presigned URL creation error', _error as Error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
