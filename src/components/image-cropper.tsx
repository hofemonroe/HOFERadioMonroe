
"use client";

import { useState, useRef } from 'react';
import ReactCrop, { centerCrop, makeAspectCrop, type Crop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (file: File) => void;
  onCancel: () => void;
}

export function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState<Crop>({
    unit: '%',
    x: 25,
    y: 25,
    width: 50,
    height: 50,
  });
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const imgRef = useRef<HTMLImageElement>(null);

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    const crop = makeAspectCrop(
      {
        unit: '%',
        width: 90,
      },
      1, // aspect ratio 1:1
      width,
      height
    );
    const centeredCrop = centerCrop(crop, width, height);
    setCrop(centeredCrop);
  }

  async function getCroppedImg(
    image: HTMLImageElement,
    crop: Crop,
    fileName: string,
    scale = 1,
    rotation = 0
  ): Promise<File | null> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
  
    if (!ctx) {
      return null;
    }
  
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
  
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(crop.width * scaleX * pixelRatio);
    canvas.height = Math.floor(crop.height * scaleY * pixelRatio);
  
    ctx.scale(pixelRatio, pixelRatio);
    ctx.imageSmoothingQuality = 'high';
  
    const cropX = crop.x * scaleX;
    const cropY = crop.y * scaleY;
  
    const rotateRads = (rotation * Math.PI) / 180;
    const centerX = image.naturalWidth / 2;
    const centerY = image.naturalHeight / 2;
  
    ctx.save();
    
    // Move canvas origin to the center of the image
    ctx.translate(
        -cropX,
        -cropY,
      );
    ctx.translate(centerX, centerY);
    ctx.rotate(rotateRads);
    ctx.scale(scale, scale);
    ctx.translate(-centerX, -centerY);
    
    ctx.drawImage(
      image,
      0,
      0,
      image.naturalWidth,
      image.naturalHeight,
    );
  
    ctx.restore();
  
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error('Canvas is empty'));
                return;
            }
            const file = new File([blob], fileName, { type: 'image/jpeg' });
            resolve(file);
        }, 'image/jpeg');
    });
  }

  const handleCrop = async () => {
    if (imgRef.current && crop.width && crop.height) {
        const croppedImage = await getCroppedImg(
            imgRef.current,
            crop,
            'new-avatar.jpeg',
            scale,
            rotation
        );
        if (croppedImage) {
            onCropComplete(croppedImage);
        }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
        <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            circularCrop
            aspect={1}
            className="max-h-[60vh]"
        >
            <img 
                ref={imgRef}
                src={imageSrc} 
                alt="Crop me" 
                onLoad={onImageLoad}
                style={{ transform: `scale(${scale}) rotate(${rotation}deg)` }}
            />
        </ReactCrop>

        <div className="w-full space-y-4 p-2">
            <div className="flex items-center gap-2">
                <ZoomOut className="w-5 h-5"/>
                <Slider
                    value={[scale]}
                    min={0.5}
                    max={2}
                    step={0.1}
                    onValueChange={(value) => setScale(value[0])}
                    aria-label="Zoom"
                />
                <ZoomIn className="w-5 h-5"/>
            </div>
            <div className="flex items-center gap-2">
                <RotateCw className="w-5 h-5"/>
                <Slider
                    value={[rotation]}
                    min={-180}
                    max={180}
                    step={1}
                    onValueChange={(value) => setRotation(value[0])}
                    aria-label="Rotate"
                />
            </div>
        </div>
        
        <div className="flex justify-end gap-2 w-full">
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
            <Button onClick={handleCrop}>Save Avatar</Button>
        </div>
    </div>
  );
}

