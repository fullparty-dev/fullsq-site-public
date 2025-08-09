import { createServerSupabaseClient } from './supabase';

// ファイルタイプの定義
export type FileType = 'avatar' | 'banner' | 'clip';

// バケット名の定義
const BUCKETS: Record<FileType, string> = {
  avatar: 'avatars',
  banner: 'banners', 
  clip: 'clips'
};

// 許可されるファイル形式
const ALLOWED_FORMATS: Record<FileType, string[]> = {
  avatar: ['image/jpeg', 'image/png', 'image/webp'],
  banner: ['image/jpeg', 'image/png', 'image/webp'],
  clip: ['video/mp4', 'video/webm', 'video/quicktime']
};

// ファイルサイズ制限（バイト）
const SIZE_LIMITS: Record<FileType, number> = {
  avatar: 5 * 1024 * 1024,    // 5MB
  banner: 10 * 1024 * 1024,   // 10MB
  clip: 100 * 1024 * 1024     // 100MB
};

/**
 * ファイルをSupabase Storageにアップロード
 */
export async function uploadFile(
  file: File,
  fileType: FileType,
  userId: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    // ファイル形式チェック
    if (!ALLOWED_FORMATS[fileType].includes(file.type)) {
      return {
        success: false,
        error: `${fileType}では${ALLOWED_FORMATS[fileType].join(', ')}のみサポートされています`
      };
    }

    // ファイルサイズチェック
    if (file.size > SIZE_LIMITS[fileType]) {
      const limitMB = SIZE_LIMITS[fileType] / (1024 * 1024);
      return {
        success: false,
        error: `ファイルサイズが制限（${limitMB}MB）を超えています`
      };
    }

    const supabase = createServerSupabaseClient();
    const bucket = BUCKETS[fileType];
    
    // ファイル名を生成（ユーザーID + タイムスタンプ + 拡張子）
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `${userId}/${fileName}`;

    // 既存ファイルがあれば削除
    await deleteUserFile(fileType, userId);

    // ファイルをアップロード
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.error(`Storage upload error:`, error);
      return {
        success: false,
        error: 'ファイルのアップロードに失敗しました'
      };
    }

    // パブリックURLを取得
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    return {
      success: true,
      url: urlData.publicUrl
    };

  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: 'ファイルのアップロードでエラーが発生しました'
    };
  }
}

/**
 * 指定ユーザーの特定タイプのファイルを削除
 */
export async function deleteUserFile(
  fileType: FileType,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createServerSupabaseClient();
    const bucket = BUCKETS[fileType];

    // ユーザーフォルダ内のファイル一覧を取得
    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list(userId);

    if (listError) {
      console.error('List files error:', listError);
      return { success: false, error: 'ファイル一覧の取得に失敗しました' };
    }

    if (!files || files.length === 0) {
      return { success: true }; // 削除対象なし
    }

    // ファイルを削除
    const filePaths = files.map(file => `${userId}/${file.name}`);
    const { error: deleteError } = await supabase.storage
      .from(bucket)
      .remove(filePaths);

    if (deleteError) {
      console.error('Delete files error:', deleteError);
      return { success: false, error: 'ファイルの削除に失敗しました' };
    }

    return { success: true };

  } catch (error) {
    console.error('Delete error:', error);
    return { success: false, error: 'ファイル削除でエラーが発生しました' };
  }
}

/**
 * バケットの存在確認・作成
 */
export async function ensureBucketsExist(): Promise<void> {
  const supabase = createServerSupabaseClient();

  for (const [fileType, bucketName] of Object.entries(BUCKETS)) {
    try {
      // バケットの存在確認
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();
      
      if (listError) {
        console.error(`Error listing buckets:`, listError);
        continue;
      }

      const bucketExists = buckets?.some(bucket => bucket.name === bucketName);

      if (!bucketExists) {
        // バケットを作成
        const { error: createError } = await supabase.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: SIZE_LIMITS[fileType as FileType],
          allowedMimeTypes: ALLOWED_FORMATS[fileType as FileType]
        });

        if (createError) {
          console.error(`Error creating bucket ${bucketName}:`, createError);
        } else {
          console.log(`✅ Created bucket: ${bucketName}`);
        }
      }
    } catch (error) {
      console.error(`Error ensuring bucket ${bucketName}:`, error);
    }
  }
}

/**
 * URLからファイルタイプを判定
 */
export function getFileTypeFromUrl(url: string): FileType | null {
  for (const [fileType, bucketName] of Object.entries(BUCKETS)) {
    if (url.includes(`/storage/v1/object/public/${bucketName}/`)) {
      return fileType as FileType;
    }
  }
  return null;
}

/**
 * Supabase Storage URLかどうかを判定
 */
export function isSupabaseStorageUrl(url: string): boolean {
  return url.includes('.supabase.co/storage/v1/object/public/');
}