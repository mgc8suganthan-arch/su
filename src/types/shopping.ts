export type PriorityFocus =
  | 'balanced'
  | 'lowest_price'
  | 'fast_delivery'
  | 'official_warranty';

export type PriceTrend =
  | 'Near 90-day low'
  | 'Typical street price'
  | 'Above average';

export interface StoreOffer {
  store: string;
  priceInr: number;
  mrpInr: number;
  bankOffer: string;
  deliveryNote: string;
  inStock: boolean;
  reliabilityNote: string;
  url: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface MatchBreakdown {
  valueForMoney: number;
  specFit: number;
  storeReliability: number;
  deliverySpeed: number;
}

export interface ShoppingProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  tagline: string;
  imageUrl?: string;
  matchScore: number;
  matchBreakdown: MatchBreakdown;
  matchReasons: string[];
  specs: ProductSpec[];
  storeOffers: StoreOffer[];
  bestStore: string;
  bestPriceInr: number;
  mrpInr: number;
  priceTrend: PriceTrend;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface SearchResponse {
  query: string;
  summary: string;
  products: ShoppingProduct[];
  sources: GroundedSource[];
  searchedAt: string;
}

export interface ComparisonVerdict {
  overallWinnerId: string;
  overallWinnerName: string;
  valueWinnerName: string;
  summary: string;
  indianMarketCaveats: string[];
  productNotes: Array<{
    productId: string;
    productName: string;
    bestFor: string;
    tradeOff: string;
  }>;
}

export interface WishlistItem {
  product: ShoppingProduct;
  targetPriceInr: number;
  note: string;
  savedAt: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: GroundedSource[];
}
