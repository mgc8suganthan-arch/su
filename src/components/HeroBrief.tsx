import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { HERO_EDITORIAL_IMAGE, STARTER_BRIEFS } from '../data/curatedProducts';
import type { PriorityFocus } from '../types/shopping';

interface HeroBriefProps {
  query: string;
  maxBudgetInr: number | null;
  focus: PriorityFocus;
  isSearching: boolean;
  onSearch: (params: {
    query: string;
    maxBudgetInr: number | null;
    focus: PriorityFocus;
  }) => void;
}

const BUDGET_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'Any Budget', value: null },
  { label: 'Under ₹10k', value: 10000 },
  { label: 'Under ₹25k', value: 25000 },
  { label: 'Under ₹50k', value: 50000 },
  { label: 'Under ₹1L', value: 100000 },
];

const FOCUS_OPTIONS: Array<{ label: string; value: PriorityFocus }> = [
  { label: 'Balanced', value: 'balanced' },
  { label: 'Lowest Price', value: 'lowest_price' },
  { label: 'Fast Delivery', value: 'fast_delivery' },
  { label: 'Official Warranty', value: 'official_warranty' },
];

export function HeroBrief({
  query,
  maxBudgetInr,
  focus,
  isSearching,
  onSearch,
}: HeroBriefProps) {
  const [draftQuery, setDraftQuery] = useState(query);
  const [draftBudget, setDraftBudget] = useState<number | null>(maxBudgetInr);
  const [draftFocus, setDraftFocus] = useState<PriorityFocus>(focus);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftQuery.trim() || isSearching) return;
    onSearch({
      query: draftQuery.trim(),
      maxBudgetInr: draftBudget,
      focus: draftFocus,
    });
  };

  const handleQuickBrief = (brief: string) => {
    setDraftQuery(brief);
    onSearch({
      query: brief,
      maxBudgetInr: draftBudget,
      focus: draftFocus,
    });
  };

  return (
    <section id="top" className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-medium tracking-wide text-slate-500">
                Indian Multi-Store Price Intelligence · Live INR Comparison
              </p>
              <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.08] [text-wrap:balance]">
                Compare Indian stores with clarity, not tab overload.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                Describe what you are shopping for and your budget in INR. FindWise checks
                Amazon.in, Flipkart, Croma, Reliance Digital, Tata Cliq, and specialty retailers
                to score match fit and surface the lowest real checkout price.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="shopping-brief" className="sr-only">
                  Describe what you want to buy
                </label>
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="shopping-brief"
                    type="text"
                    value={draftQuery}
                    onChange={(e) => setDraftQuery(e.target.value)}
                    placeholder="e.g. ANC headphones under ₹25,000 for flights and calls"
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !draftQuery.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isSearching ? 'Searching Stores...' : 'Compare Prices'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div
                  role="group"
                  aria-label="Budget ceiling"
                  className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
                >
                  {BUDGET_OPTIONS.map((opt) => {
                    const active = draftBudget === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setDraftBudget(opt.value)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="group"
                  aria-label="Scoring priority"
                  className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
                >
                  {FOCUS_OPTIONS.map((opt) => {
                    const active = draftFocus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDraftFocus(opt.value)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-500">
                <span className="font-medium text-slate-700">Try a brief:</span>
                {STARTER_BRIEFS.map((brief) => (
                  <button
                    key={brief}
                    type="button"
                    disabled={isSearching}
                    onClick={() => handleQuickBrief(brief)}
                    className="text-left text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-700 hover:decoration-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {brief}
                  </button>
                ))}
              </div>
            </form>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-stone-100 lg:h-full lg:min-h-[360px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_EDITORIAL_IMAGE}
                  alt="Curated wireless headphones, mirrorless camera, mechanical keyboard, and espresso cup on limestone"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-100 to-slate-200 p-8 text-center">
                  <p className="font-display text-lg font-semibold text-slate-700">
                    Curated Indian Retail Intelligence
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-5">
                <p className="text-xs font-medium text-slate-200">
                  Amazon.in · Flipkart · Croma · Reliance Digital · Tata Cliq
                </p>
                <p className="mt-1 text-sm font-medium text-white">
                  Street prices, bank card discounts, and warranty coverage checked side-by-side.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-slate-50/70">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4">
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">12+</div>
            <div className="mt-0.5 text-xs text-slate-600">Indian retailers & D2C stores</div>
          </div>
          <div className="px-6 py-4">
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">INR ₹</div>
            <div className="mt-0.5 text-xs text-slate-600">Net price with card offers</div>
          </div>
          <div className="px-6 py-4">
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">0–100</div>
            <div className="mt-0.5 text-xs text-slate-600">Transparent fit & value scoring</div>
          </div>
          <div className="px-6 py-4">
            <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">Alerts</div>
            <div className="mt-0.5 text-xs text-slate-600">Saved wishlist target tracking</div>
          </div>
        </div>
      </div>
    </section>
  );
}
