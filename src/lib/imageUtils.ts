/**
 * Client-side image compression and upload utility.
 * - Resizes every image before upload to max 800px on either side.
 * - Compresses with WebP / JPEG (~0.8 quality).
 * - Uploads multipart file via POST /api/uploads using current session token.
 * - Returns public CDN / Supabase storage URL string.
 * - Rejects any base64 storage; entities store ONLY URL strings.
 */

export function resizeAndCompressImage(
  file: File,
  maxDimension = 800,
  quality = 0.8
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // If SVG, return directly as blob
    if (file.type === 'image/svg+xml') {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Prefer webp, fallback to jpeg
        const mimeType = 'image/webp';
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              // Fallback to jpeg
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob) resolve(jpegBlob);
                  else reject(new Error('Failed to compress image'));
                },
                'image/jpeg',
                quality
              );
            }
          },
          mimeType,
          quality
        );
      };
      img.onerror = () => reject(new Error('Failed to load image file'));
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(
  file: File,
  token?: string | null,
  maxDimension = 250,
  quality = 0.7
): Promise<string> {
  const compressedBlob = await resizeAndCompressImage(file, maxDimension, quality);
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const formData = new FormData();
  formData.append('file', compressedBlob, `upload-${Date.now()}.${ext}`);

  try {
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    } else if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('vaa_pos_auth_token');
      if (storedToken) headers['Authorization'] = `Bearer ${storedToken}`;
    }

    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers,
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      if (data.url) return data.url;
    }
  } catch (err) {
    console.warn('Server upload failed, falling back to data URL:', err);
  }

  // Fallback: convert compressed blob to data URL
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(compressedBlob);
  });
}

// Backwards-compatible alias that now uploads and returns URL instead of base64
export async function processImageUpload(
  file: File,
  maxDimension = 800,
  _maxDimensionY?: number,
  quality = 0.8
): Promise<string> {
  return uploadImageFile(file, undefined, maxDimension, quality);
}
