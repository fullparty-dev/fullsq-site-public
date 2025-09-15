import { supabase } from './supabase'
import { getAuthToken } from './auth'

export interface UploadResult {
  success: boolean
  url?: string
  error?: string
}

/**
 * blob URLからファイルを取得
 */
async function getFileFromBlobUrl(blobUrl: string): Promise<File | null> {
  try {
    const response = await fetch(blobUrl)
    if (!response.ok) {
      throw new Error('Failed to fetch blob')
    }
    
    const blob = await response.blob()
    const filename = `file_${Date.now()}.${blob.type.split('/')[1] || 'bin'}`
    
    return new File([blob], filename, { type: blob.type })
  } catch (error) {
    console.error('Error getting file from blob URL:', error)
    return null
  }
}

/**
 * プリサインドURL方式でファイルをアップロード
 */
async function uploadFileViaPresignedURL(
  file: File, 
  type: string
): Promise<UploadResult> {
  try {
    const token = await getAuthToken()
    if (!token) {
      return { success: false, error: 'Authentication required' }
    }

    console.log('Getting presigned URL for file:', {
      name: file.name,
      size: file.size,
      type: file.type,
      uploadType: type
    })

    // プリサインドURLを取得
    const presignedResponse = await fetch('/api/upload/presigned-url', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileName: file.name,
        fileType: file.type,
        uploadType: type
      }),
    })

    if (!presignedResponse.ok) {
      const errorData = await presignedResponse.json()
      return { success: false, error: errorData.error || 'Failed to get upload URL' }
    }

    const { uploadUrl, publicUrl } = await presignedResponse.json()

    console.log('Uploading file directly to Supabase:', {
      name: file.name,
      size: file.size,
      type: file.type
    })

    // 直接Supabaseにアップロード
    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
      },
    })

    if (!uploadResponse.ok) {
      return { success: false, error: 'Failed to upload file to storage' }
    }

    console.log('Upload success:', { publicUrl })
    return { success: true, url: publicUrl }
  } catch (error) {
    console.error('Upload error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Upload failed'
    return { success: false, error: errorMessage }
  }
}

/**
 * プロフィール画像をアップロード
 */
export async function uploadProfileImage(
  blobUrl: string, 
  type: 'avatar' | 'banner'
): Promise<UploadResult> {
  const file = await getFileFromBlobUrl(blobUrl)
  if (!file) {
    return { success: false, error: 'Failed to get file from blob URL' }
  }

  // ファイルサイズチェック（Supabaseの制限を考慮）
  const maxSize = 5 * 1024 * 1024 // 5MB for both avatar and banner
  if (file.size > maxSize) {
    const typeName = type === 'avatar' ? 'アバター' : 'バナー'
    return { success: false, error: `${typeName}は${maxSize / 1024 / 1024}MB以下でアップロードしてください` }
  }

  // ファイル形式チェック
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    return { success: false, error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' }
  }

  return await uploadFileViaPresignedURL(file, type)
}

/**
 * プロフィール動画をアップロード
 */
export async function uploadProfileVideo(blobUrl: string): Promise<UploadResult> {
  const file = await getFileFromBlobUrl(blobUrl)
  if (!file) {
    return { success: false, error: 'Failed to get file from blob URL' }
  }

  // ファイルサイズチェック（Supabaseの制限を考慮）
  const maxSize = 50 * 1024 * 1024 // 50MB (Supabase制限)
  if (file.size > maxSize) {
    return { success: false, error: `クリップは${maxSize / 1024 / 1024}MB以下でアップロードしてください` }
  }

  // ファイル形式チェック
  const allowedTypes = [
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
  if (!allowedTypes.includes(file.type)) {
    return { success: false, error: 'Invalid file type. Supported formats: MP4, WebM, OGG, MOV, AVI, MKV, M4V, 3GP, FLV, WMV, HEVC' }
  }

  return await uploadFileViaPresignedURL(file, 'clip')
}

/**
 * ファイルを削除
 */
export async function deleteFile(bucket: string, path: string): Promise<boolean> {
  try {
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path])

    if (error) {
      console.error('Delete error:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Delete error:', error)
    return false
  }
}