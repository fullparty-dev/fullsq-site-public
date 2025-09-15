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
 * サーバーサイドAPI経由でファイルをアップロード
 */
async function uploadFileViaAPI(
  file: File, 
  type: string
): Promise<UploadResult> {
  try {
    const token = await getAuthToken()
    if (!token) {
      return { success: false, error: 'Authentication required' }
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    console.log('Uploading file:', {
      name: file.name,
      size: file.size,
      type: file.type,
      uploadType: type
    })

    const response = await fetch('/api/upload/profile', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    })

    console.log('Upload response status:', response.status)

    if (!response.ok) {
      let errorMessage = 'Upload failed'
      try {
        const errorData = await response.json()
        errorMessage = errorData.error || `Server error: ${response.status}`
      } catch (parseError) {
        console.error('Failed to parse error response:', parseError)
        errorMessage = `Server error: ${response.status} ${response.statusText}`
      }
      return { success: false, error: errorMessage }
    }

    const data = await response.json()
    console.log('Upload success:', data)
    return { success: true, url: data.url }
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

  // ファイルサイズチェック
  const maxSize = type === 'avatar' ? 5 * 1024 * 1024 : 10 * 1024 * 1024 // 5MB for avatar, 10MB for banner
  if (file.size > maxSize) {
    return { success: false, error: `File size too large. Max size: ${maxSize / 1024 / 1024}MB` }
  }

  // ファイル形式チェック
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    return { success: false, error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' }
  }

  return await uploadFileViaAPI(file, type)
}

/**
 * プロフィール動画をアップロード
 */
export async function uploadProfileVideo(blobUrl: string): Promise<UploadResult> {
  const file = await getFileFromBlobUrl(blobUrl)
  if (!file) {
    return { success: false, error: 'Failed to get file from blob URL' }
  }

  // ファイルサイズチェック
  const maxSize = 50 * 1024 * 1024 // 50MB
  if (file.size > maxSize) {
    return { success: false, error: `File size too large. Max size: ${maxSize / 1024 / 1024}MB` }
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

  return await uploadFileViaAPI(file, 'clip')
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