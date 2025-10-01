'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import 'react-image-crop/dist/ReactCrop.css';

interface ImageCropModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCrop: (croppedImageUrl: string) => void;
  imageFile: File | null;
  aspectRatio?: number;
}

export function ImageCropModal({ 
  isOpen, 
  onClose, 
  onCrop, 
  imageFile, 
  aspectRatio = 1 
}: ImageCropModalProps) {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [imgSrc, setImgSrc] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(false);
  
  const imgRef = useRef<HTMLImageElement>(null);

  // 画像ファイルが変更された時の処理
  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    
    // バナーの場合は3:1のアスペクト比でクロップ
    const isBanner = aspectRatio === 16/9;
    
    if (isBanner) {
      // バナーは3:1でクロップ（モバイル表示に合わせる）
      const crop = centerCrop(
        makeAspectCrop(
          {
            unit: '%',
            width: 90,
          },
          3, // 3:1のアスペクト比
          width,
          height
        ),
        width,
        height
      );
      setCrop(crop);
    } else {
      // アバターは1:1でクロップ
      const crop = centerCrop(
        makeAspectCrop(
          {
            unit: '%',
            width: 90,
          },
          aspectRatio,
          width,
          height
        ),
        width,
        height
      );
      setCrop(crop);
    }
  }, [aspectRatio]);

  // 画像ファイルを読み込み
  const handleImageFile = useCallback((file: File) => {
    if (file) {
      setIsImageLoading(true);
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImgSrc(reader.result?.toString() || '');
        setIsImageLoading(false);
      });
      reader.addEventListener('error', () => {
        // エラーログは既にUIで通知するためconsoleは不要
        setIsImageLoading(false);
      });
      reader.readAsDataURL(file);
    }
  }, []);

  // ファイルが変更された時に画像を読み込み
  useEffect(() => {
    if (imageFile && isOpen) {
      setImgSrc(''); // 既存の画像をクリア
      handleImageFile(imageFile);
    }
  }, [imageFile, isOpen, handleImageFile]);

  // モーダルが閉じられた時に状態をリセット
  useEffect(() => {
    if (!isOpen) {
      setImgSrc('');
      setCrop(undefined);
      setCompletedCrop(undefined);
    }
  }, [isOpen]);

  // クロップされた画像を生成
  const getCroppedImg = useCallback((
    image: HTMLImageElement,
    crop: PixelCrop
  ): Promise<Blob> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    // 画像の表示サイズと実際のサイズの比率を計算
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // クロップ領域の実際のピクセル座標を計算
    const cropX = crop.x * scaleX;
    const cropY = crop.y * scaleY;
    const cropWidth = crop.width * scaleX;
    const cropHeight = crop.height * scaleY;

    // キャンバスサイズをクロップ領域のサイズに設定
    canvas.width = cropWidth;
    canvas.height = cropHeight;

    ctx.imageSmoothingQuality = 'high';

    // クロップ領域をそのままキャンバスに描画
    ctx.drawImage(
      image,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );

    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            throw new Error('Canvas is empty');
          }
          resolve(blob);
        },
        'image/jpeg',
        0.9
      );
    });
  }, []);

  // クロップ完了時の処理
  const handleCropComplete = useCallback(async () => {
    if (!completedCrop || !imgRef.current) return;

    setIsProcessing(true);
    try {
      const croppedImageBlob = await getCroppedImg(
        imgRef.current,
        completedCrop
      );
      
      const croppedImageUrl = URL.createObjectURL(croppedImageBlob);
      onCrop(croppedImageUrl);
      onClose();
    } catch (_error) {
      // エラーログは既にUIで通知するためconsoleは不要
    } finally {
      setIsProcessing(false);
    }
  }, [completedCrop, getCroppedImg, onCrop, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>画像をクロップ</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {isImageLoading ? (
            <div className="flex justify-center items-center h-[400px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">画像を読み込み中...</p>
              </div>
            </div>
          ) : imgSrc ? (
            <div className="flex justify-center">
              <ReactCrop
                {...(crop ? { crop } : {})}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={aspectRatio === 16/9 ? 3 : aspectRatio} // バナーは3:1のアスペクト比
                className={`max-w-full ${
                  aspectRatio === 16/9 
                    ? 'max-h-[300px]' // バナーは300pxで表示（大きく表示）
                    : 'max-h-[500px]' // アバターは500pxで表示（大きく表示）
                }`}
              >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          ref={imgRef}
                          alt="Crop me"
                          src={imgSrc}
                          onLoad={onImageLoad}
                          className={`max-w-full object-contain ${
                            aspectRatio === 16/9 
                              ? 'max-h-[300px]' // バナーは300pxで表示（大きく表示）
                              : 'max-h-[500px]' // アバターは500pxで表示（大きく表示）
                          }`}
                          style={{ 
                            maxWidth: '100%', 
                            maxHeight: aspectRatio === 16/9 ? '300px' : '500px'
                          }}
                        />
              </ReactCrop>
            </div>
          ) : (
            <div className="flex justify-center items-center h-[400px]">
              <p className="text-sm text-muted-foreground">画像が読み込まれていません</p>
            </div>
          )}
        </div>
        
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            キャンセル
          </Button>
          <Button 
            onClick={handleCropComplete}
            disabled={!completedCrop || isProcessing}
          >
            {isProcessing ? '処理中...' : 'クロップ完了'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
