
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

// Function to convert canvas data to a file, now correctly handling the async operation.
async function canvasToFile(canvas: HTMLCanvasElement, fileName: string): Promise<File | null> {
    return new Promise(resolve => {
        canvas.toBlob(blob => {
            if (!blob) {
                console.error('Canvas blob creation failed');
                resolve(null);
                return;
            }
            resolve(new File([blob], fileName, { type: 'image/png' }));
        }, 'image/png');
    });
}


export function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState<Crop>();
  const [rotation, setRotation] = useState(0);
  const [scale, setScale] = useState(1);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  const handleCrop = async () => {
    const image = imgRef.current;
    const canvas = canvasRef.current;
    if (!image || !canvas || !crop) {
      throw new Error('Crop canvas does not exist');
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('No 2d context');
    }

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    
    // devicePixelRatio slightly increases sharpness on retina displays
    const pixelRatio = window.devicePixelRatio || 1;
    
    const cropWidth = crop.width * scaleX;
    const cropHeight = crop.height * scaleY;

    canvas.width = Math.floor(cropWidth * pixelRatio);
    canvas.height = Math.floor(cropHeight * pixelRatio);

    ctx.scale(pixelRatio, pixelRatio);
    ctx.imageSmoothingQuality = 'high';

    const centerX = image.naturalWidth / 2;
    const centerY = image.naturalHeight / 2;

    ctx.save();
    
    // Translate and rotate around the center of the original image
    ctx.translate(canvas.width / (2 * pixelRatio) , canvas.height / (2 * pixelRatio));
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.translate(-canvas.width / (2* pixelRatio), -canvas.height / (2*pixelRatio));
    
    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );
    
    ctx.restore();


    const file = await canvasToFile(canvas, 'new-avatar.png');
    if (file) {
      onCropComplete(file);
    }
  };


  return (
    <div className="flex flex-col items-center gap-4">
        <canvas ref={canvasRef} style={{display: 'none'}} />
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
