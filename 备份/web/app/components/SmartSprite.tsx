import React, { useEffect, useRef, useState } from 'react';

export function SmartSprite({ src, scale = 4, style, filter }: { src: string, scale?: number, style?: React.CSSProperties, filter?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      const cvs = canvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      // Draw original image
      const tempCvs = document.createElement('canvas');
      tempCvs.width = img.width;
      tempCvs.height = img.height;
      const tempCtx = tempCvs.getContext('2d', { willReadFrequently: true });
      if (!tempCtx) return;
      
      try {
        tempCtx.drawImage(img, 0, 0);
        const imgData = tempCtx.getImageData(0, 0, img.width, img.height);
        const data = imgData.data;

        // Assume top-left pixel is the background color to remove (common in screenshots)
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];

        let minX = img.width, minY = img.height, maxX = 0, maxY = 0;
        let hasContent = false;

        // Threshold for background similarity
        const isBg = (r: number, g: number, b: number, a: number) => {
          if (a < 10) return true;
          return Math.abs(r - bgR) < 10 && Math.abs(g - bgG) < 10 && Math.abs(b - bgB) < 10;
        };

        for (let y = 0; y < img.height; y++) {
          for (let x = 0; x < img.width; x++) {
            const i = (y * img.width + x) * 4;
            if (!isBg(data[i], data[i+1], data[i+2], data[i+3])) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              hasContent = true;
            } else {
              // make it transparent
              data[i+3] = 0;
            }
          }
        }

        if (!hasContent) {
          minX = 0; minY = 0; maxX = img.width - 1; maxY = img.height - 1;
        }

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;

        cvs.width = trimW;
        cvs.height = trimH;
        
        tempCtx.putImageData(imgData, 0, 0);
        
        ctx.clearRect(0, 0, trimW, trimH);
        ctx.drawImage(tempCvs, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
      } catch (e) {
        // Fallback if canvas reading fails (e.g. CORS)
        cvs.width = img.width;
        cvs.height = img.height;
        ctx.drawImage(img, 0, 0);
      }
      
      setLoaded(true);
    };
  }, [src]);

  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      opacity: loaded ? 1 : 0,
      transition: 'opacity 0.2s',
      width: '100%',
      height: '100%',
      ...style
    }}>
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          imageRendering: 'pixelated',
          filter: filter,
          // Removed weird scale transform that makes it tiny
        }}
      />
    </div>
  );
}
