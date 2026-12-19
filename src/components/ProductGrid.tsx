import { Bookmark, Check, ExternalLink, RotateCcw, Scale } from 'lucide-react';
import type { GroundedSource, ShoppingProduct } from '../types/shopping';
import { calcSavingsPercent, formatInr } from '../utils/format';
import { ProductVisual } from './ProductVisual';

type SortOption = 'match' | 'price_asc' | 'savings_desc';

interface ProductGridProps {
  products: ShoppingProduct[];
  selectedProductId: string;
  compareIds: string[];
  wishlistIds: Set<string>;
  isSearching: boolean;
  searchError: string | null;
  searchSummary: string | null;
  activeQuery: string;
  sources: GroundedSource[];
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onSelectProduct: (product: ShoppingProduct) => void;
  onToggleCompare: (product: ShoppingProduct) => void;
  onToggleWishlist: (product: ShoppingProduct) => void;
  onResetToCurated: () => void;
  onOpenWishlist: () => void;
}

export function ProductGrid({
  products,
  selectedProductId,
  compareIds,
  wishlistIds,
  isSearching,
  searchError,
  searchSummary,
  activeQuery,
  sources,
  sortBy,
  onSortChange,
  onSelectProduct,
  onToggleCompare,
  onToggleWishlist,
  onResetToCurated,
  onOpenWishlist,
}: ProductGridProps) {
  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === 'price_asc') return a.bestPriceInr - b.bestPriceInr;
    if (sortBy === 'savings_desc') {
      return (
        calcSavingsPercent(b.bestPriceInr, b.mrpInr) -
        calcSavingsPercent(a.bestPriceInr, a.mrpInr)
      );
    }
    return b.matchScore - a.matchScore;
  });

  return (
    <section id="discover" className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {activeQuery ? 'Live AI Retail Match Results' : 'Featured Indian Market Comparisons'}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
            {activeQuery ? `Matches for “${activeQuery}”` : '01. Curated Everyday Benchmarks'}
          </h2>
          {searchSummary && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{searchSummary}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWishlist}
            className="inline-flex md:hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Wishlist ({wishlistIds.size})</span>
          </button>

          {activeQuery && (
            <button
              type="button"
              onClick={onResetToCurated}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Showcase</span>
            </button>
          )}

          <div
            role="group"
            aria-label="Sort products"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(
              [
                { key: 'match', label: 'Best Match' },
                { key: 'price_asc', label: 'Lowest Price' },
                { key: 'savings_desc', label: 'Highest Discount' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onSortChange(opt.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === opt.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {searchError && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-semibold text-red-900">Unable to complete live store search</p>
            <p className="mt-0.5 text-sm text-red-700">{searchError}</p>
          </div>
          {activeQuery && (
            <button
              type="button"
              onClick={onResetToCurated}
              className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Show Curated Benchmarks
            </button>
          )}
        </div>
      )}

      {isSearching ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white animate-pulse"
            >
              <div className="aspect-[4/3] w-full bg-slate-200" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-2/3 rounded bg-slate-200" />
                <div className="h-5 w-5/6 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-7 w-1/2 rounded bg-slate-200" />
                <div className="h-9 w-full rounded-lg bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : sortedProducts.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            No products matched this search brief
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Try widening your INR budget ceiling or phrasing the product category more broadly.
          </p>
          <button
            type="button"
            onClick={onResetToCurated}
            className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Return to Benchmarks
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {sortedProducts.map((product) => {
            const savings = calcSavingsPercent(product.bestPriceInr, product.mrpInr);
            const isSelected = product.id === selectedProductId;
            const isComparing = compareIds.includes(product.id);
            const isSaved = wishlistIds.has(product.id);

            return (
              <article
                key={product.id}
                className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected ? 'border-blue-700 ring-1 ring-blue-700' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700"
                >
                  <ProductVisual product={product} />
                </button>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="truncate font-medium text-slate-700">{product.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-blue-700 tabular-nums shrink-0">
                        {product.matchScore}% match
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left hover:text-blue-700 transition-colors cursor-pointer"
                      >
                        {product.name}
                      </button>
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {product.tagline}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                          {formatInr(product.bestPriceInr)}
                        </span>
                        {product.mrpInr > product.bestPriceInr && (
                          <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                            {formatInr(product.mrpInr)}
                          </span>
                        )}
                      </div>
                      {savings > 0 && (
                        <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums shrink-0">
                          {savings}% off
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-xs text-slate-600">
                      Best at <span className="font-semibold text-slate-800">{product.bestStore}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{product.priceTrend}</span>
                    </p>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? 'bg-blue-700 text-white hover:bg-blue-800'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isSelected ? 'Inspecting Stores' : 'View Stores'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(product)}
                        aria-pressed={isComparing}
                        title={isComparing ? 'Remove from comparison' : 'Add to side-by-side compare'}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isComparing
                            ? 'border-blue-700 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isComparing ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{isComparing ? 'Added' : 'Compare'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product)}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                        className={`inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                          isSaved
                            ? 'border-blue-700 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? 'fill-blue-700' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {sources.length > 0 && (
        <div className="mt-8 border-t border-slate-200 pt-5">
          <p className="text-xs font-semibold text-slate-700">Verified Web Sources</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {sources.map((src) => (
              <a
                key={src.url}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
              >
                <span className="max-w-[260px] truncate">{src.title || src.url}</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
