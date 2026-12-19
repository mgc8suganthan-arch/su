import { useEffect, useMemo, useState } from 'react';
import { AdvisorModal } from './components/AdvisorModal';
import { CompareSection } from './components/CompareSection';
import { Header } from './components/Header';
import { HeroBrief } from './components/HeroBrief';
import { ProductGrid } from './components/ProductGrid';
import { StoreMatrixPanel } from './components/StoreMatrixPanel';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CURATED_PRODUCTS } from './data/curatedProducts';
import type {
  GroundedSource,
  PriorityFocus,
  SearchResponse,
  ShoppingProduct,
  WishlistItem,
} from './types/shopping';

const WISHLIST_STORAGE_KEY = 'findwise_wishlist_v1';

function loadWishlist(): WishlistItem[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [products, setProducts] = useState<ShoppingProduct[]>(CURATED_PRODUCTS);
  const [selectedProductId, setSelectedProductId] = useState<string>(CURATED_PRODUCTS[0].id);
  const [compareIds, setCompareIds] = useState<string[]>([
    CURATED_PRODUCTS[0].id,
    CURATED_PRODUCTS[2].id,
  ]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => loadWishlist());

  const [activeQuery, setActiveQuery] = useState('');
  const [maxBudgetInr, setMaxBudgetInr] = useState<number | null>(null);
  const [focus, setFocus] = useState<PriorityFocus>('balanced');
  const [sortBy, setSortBy] = useState<'match' | 'price_asc' | 'savings_desc'>('match');

  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchSummary, setSearchSummary] = useState<string | null>(null);
  const [sources, setSources] = useState<GroundedSource[]>([]);

  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAdvisorOpen, setIsAdvisorOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  const wishlistIds = useMemo(
    () => new Set(wishlist.map((item) => item.product.id)),
    [wishlist]
  );

  const selectedProduct = useMemo(() => {
    return (
      products.find((p) => p.id === selectedProductId) ||
      wishlist.find((w) => w.product.id === selectedProductId)?.product ||
      products[0] ||
      null
    );
  }, [products, wishlist, selectedProductId]);

  const compareProducts = useMemo(() => {
    const allAvailable = [...products, ...wishlist.map((w) => w.product)];
    const uniqueById = new Map<string, ShoppingProduct>();
    for (const p of allAvailable) {
      if (!uniqueById.has(p.id)) uniqueById.set(p.id, p);
    }
    return compareIds
      .map((id) => uniqueById.get(id))
      .filter((p): p is ShoppingProduct => Boolean(p));
  }, [compareIds, products, wishlist]);

  const handleSearch = async (params: {
    query: string;
    maxBudgetInr: number | null;
    focus: PriorityFocus;
  }) => {
    setIsSearching(true);
    setSearchError(null);
    setActiveQuery(params.query);
    setMaxBudgetInr(params.maxBudgetInr);
    setFocus(params.focus);

    const discoverEl = document.getElementById('discover');
    if (discoverEl) {
      discoverEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      const res = await fetch('/api/shop/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to search Indian retailers.');
      }
      const typed = data as SearchResponse;
      setProducts(typed.products);
      setSearchSummary(typed.summary);
      setSources(typed.sources || []);
      if (typed.products.length > 0) {
        setSelectedProductId(typed.products[0].id);
        setCompareIds(typed.products.slice(0, 2).map((p) => p.id));
      } else {
        setCompareIds([]);
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to reach the AI shopping assistant.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleResetToCurated = () => {
    setProducts(CURATED_PRODUCTS);
    setSelectedProductId(CURATED_PRODUCTS[0].id);
    setCompareIds([CURATED_PRODUCTS[0].id, CURATED_PRODUCTS[2].id]);
    setActiveQuery('');
    setSearchSummary(null);
    setSearchError(null);
    setSources([]);
  };

  const handleSelectProduct = (product: ShoppingProduct) => {
    setSelectedProductId(product.id);
    const matrixEl = document.getElementById('store-matrix');
    if (matrixEl) {
      matrixEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleCompare = (product: ShoppingProduct) => {
    setCompareIds((prev) => {
      if (prev.includes(product.id)) {
        return prev.filter((id) => id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product.id];
      }
      return [...prev, product.id];
    });
  };

  const handleToggleWishlist = (product: ShoppingProduct) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.product.id === product.id);
      if (exists) {
        return prev.filter((item) => item.product.id !== product.id);
      }
      const suggestedTarget = Math.max(
        500,
        Math.round((product.bestPriceInr * 0.92) / 100) * 100
      );
      return [
        {
          product,
          targetPriceInr: suggestedTarget,
          note: '',
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const handleUpdateTargetPrice = (productId: string, targetPriceInr: number) => {
    setWishlist((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, targetPriceInr } : item
      )
    );
  };

  const handleUpdateNote = (productId: string, note: string) => {
    setWishlist((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, note } : item))
    );
  };

  const handleRemoveWishlist = (productId: string) => {
    setWishlist((prev) => prev.filter((item) => item.product.id !== productId));
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-slate-900">
      <Header
        wishlistCount={wishlist.length}
        compareCount={compareProducts.length}
        onOpenAdvisor={() => setIsAdvisorOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
      />

      <main>
        <HeroBrief
          query={activeQuery}
          maxBudgetInr={maxBudgetInr}
          focus={focus}
          isSearching={isSearching}
          onSearch={handleSearch}
        />

        <ProductGrid
          products={products}
          selectedProductId={selectedProduct?.id || ''}
          compareIds={compareIds}
          wishlistIds={wishlistIds}
          isSearching={isSearching}
          searchError={searchError}
          searchSummary={searchSummary}
          activeQuery={activeQuery}
          sources={sources}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onSelectProduct={handleSelectProduct}
          onToggleCompare={handleToggleCompare}
          onToggleWishlist={handleToggleWishlist}
          onResetToCurated={handleResetToCurated}
          onOpenWishlist={() => setIsWishlistOpen(true)}
        />

        <StoreMatrixPanel
          products={products}
          product={selectedProduct}
          isComparing={Boolean(selectedProduct && compareIds.includes(selectedProduct.id))}
          isSaved={Boolean(selectedProduct && wishlistIds.has(selectedProduct.id))}
          onSelectProduct={(p) => setSelectedProductId(p.id)}
          onToggleCompare={handleToggleCompare}
          onToggleWishlist={handleToggleWishlist}
        />

        <CompareSection
          compareProducts={compareProducts}
          activeQuery={activeQuery}
          onRemoveCompare={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
          onClearCompare={() => setCompareIds([])}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-bold text-slate-900">FindWise</span>
            <span aria-hidden="true">·</span>
            <span>Indian Store Price Comparison & Shopping Assistant</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#discover" className="hover:text-slate-900">
              Discover
            </a>
            <a href="#store-matrix" className="hover:text-slate-900">
              Store Matrix
            </a>
            <a href="#compare" className="hover:text-slate-900">
              Compare
            </a>
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className="hover:text-slate-900 cursor-pointer"
            >
              Saved Wishlist ({wishlist.length})
            </button>
          </div>
        </div>
      </footer>

      <WishlistDrawer
        isOpen={isWishlistOpen}
        items={wishlist}
        onClose={() => setIsWishlistOpen(false)}
        onSelectProduct={handleSelectProduct}
        onUpdateTargetPrice={handleUpdateTargetPrice}
        onUpdateNote={handleUpdateNote}
        onRemoveItem={handleRemoveWishlist}
      />

      <AdvisorModal
        isOpen={isAdvisorOpen}
        activeProduct={selectedProduct}
        searchContext={searchSummary || activeQuery}
        onClose={() => setIsAdvisorOpen(false)}
      />
    </div>
  );
}
