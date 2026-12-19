import { useState } from 'react';
import { Camera, Headphones, Keyboard, Laptop, ShoppingBag, Smartphone, Wind } from 'lucide-react';
import type { ShoppingProduct } from '../types/shopping';

interface ProductVisualProps {
  product: ShoppingProduct;
  className?: string;
}

function CategoryGlyph({ category }: { category: string }) {
  const lower = category.toLowerCase();
  const iconClass = 'h-9 w-9 text-slate-600 stroke-[1.5]';
  if (lower.includes('audio') || lower.includes('headphone') || lower.includes('ear')) {
    return <Headphones className={iconClass} />;
  }
  if (lower.includes('camera') || lower.includes('photo')) {
    return <Camera className={iconClass} />;
  }
  if (lower.includes('keyboard') || lower.includes('workstation')) {
    return <Keyboard className={iconClass} />;
  }
  if (lower.includes('phone') || lower.includes('mobile')) {
    return <Smartphone className={iconClass} />;
  }
  if (lower.includes('laptop') || lower.includes('computer')) {
    return <Laptop className={iconClass} />;
  }
  if (lower.includes('ac') || lower.includes('appliance') || lower.includes('cooling')) {
    return <Wind className={iconClass} />;
  }
  return <ShoppingBag className={iconClass} />;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <div className={`relative aspect-[4/3] w-full overflow-hidden bg-stone-100 ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-stone-100 via-slate-100 to-stone-200/80 p-6 flex flex-col justify-between ${className}`}
    >
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span className="truncate max-w-[65%]">{product.brand}</span>
        <span className="font-mono tabular-nums">{product.category}</span>
      </div>

      <div className="flex items-center justify-center">
        <div className="flex h-18 w-18 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/85 shadow-xs">
          <CategoryGlyph category={`${product.category} ${product.name}`} />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-600">
        <span className="truncate max-w-[70%] font-medium">{product.bestStore}</span>
        <span className="font-mono tabular-nums text-slate-800">
          {product.storeOffers.length} stores
        </span>
      </div>
    </div>
  );
}
