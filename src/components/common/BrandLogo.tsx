import React, { useState, useEffect } from 'react';
import { Utensils } from 'lucide-react';

interface BrandLogoProps {
  logoUrl?: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  fallbackIcon?: React.ReactNode;
}

export const BrandLogo: React.FC<BrandLogoProps> = React.memo(({
  logoUrl,
  alt = 'Restaurant Logo',
  className = 'w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0',
  imgClassName = 'w-full h-full object-cover select-none',
  fallbackIcon,
}) => {
  const [hasError, setHasError] = useState(false);

  // Reset error status if the logoUrl changes
  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  const hasValidImage = Boolean(logoUrl && logoUrl.trim() !== '' && !hasError);

  return (
    <div className={className}>
      {hasValidImage ? (
        <img
          src={logoUrl}
          alt={alt}
          className={imgClassName}
          loading="eager"
          decoding="async"
          onError={() => setHasError(true)}
        />
      ) : (
        fallbackIcon || <Utensils className="w-5 h-5 text-emerald-600" />
      )}
    </div>
  );
});
