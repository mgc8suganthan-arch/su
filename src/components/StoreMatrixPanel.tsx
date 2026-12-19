import { useEffect, useState } from 'react';
import { Bookmark, ExternalLink, Scale, Send } from 'lucide-react';
import type { GroundedSource, ShoppingProduct } from '../types/shopping';
import { calcSavingsPercent, formatInr } from '../utils/format';

interface StoreMatrixPanelProps {
  products: ShoppingProduct[];
  product: ShoppingProduct | null;
  isComparing: boolean;
  isSaved: boolean;
  onSelectProduct: (product: ShoppingProduct) => void;
  onToggleCompare: (product: ShoppingProduct) => void;
  onToggleWishlist: (product: ShoppingProduct) => void;
}

export function StoreMatrixPanel({
  products,
  product,
  isComparing,
  isSaved,
  onSelectProduct,
  onToggleCompare,
  onToggleWishlist,
}: StoreMatrixPanelProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [answerSources, setAnswerSources] = useState<GroundedSource[]>([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  useEffect(() => {
    setAnswer(null);
    setAnswerSources([]);
    setAskError(null);
    setQuestion('');
  }, [product?.id]);

  if (!product) return null;

  const sortedOffers = [...product.storeOffers].sort((a, b) => a.priceInr - b.priceInr);
  const highestOffer = sortedOffers[sortedOffers.length - 1]?.priceInr ?? product.mrpInr;
  const maxSpread = Math.max(0, highestOffer - product.bestPriceInr);
  const savingsVsMrp = calcSavingsPercent(product.bestPriceInr, product.mrpInr);

  const handleAskProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || asking) return;
    setAsking(true);
    setAskError(null);
    try {
      const res = await fetch('/api/shop/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: question.trim(),
          activeProduct: product,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to answer question.');
      }
      setAnswer(data.answer);
      setAnswerSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <section id="store-matrix" className="border-y border-slate-200 bg-white py-12">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              02. Store Price Matrix & Match Diagnostics
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {product.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {product.brand} · {product.category} · Best price{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatInr(product.bestPriceInr)}
              </span>{' '}
              at {product.bestStore}
              {maxSpread > 0 && (
                <>
                  {' '}
                  · Save{' '}
                  <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatInr(maxSpread)}
                  </span>{' '}
                  across stores
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleCompare(product)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isComparing
                  ? 'border-blue-700 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isComparing ? 'In Compare Tray' : 'Add to Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSaved
                  ? 'border-blue-700 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${isSaved ? 'fill-blue-700 text-blue-700' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
            </button>
          </div>
        </div>

        {products.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Inspect item:</span>
            {products.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectProduct(item);
                  setAnswer(null);
                  setAskError(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  item.id === product.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Indian Retailer</th>
                      <th className="px-4 py-3 text-right">Listed Price</th>
                      <th className="px-4 py-3">Bank & Card Offer</th>
                      <th className="px-4 py-3">Delivery & Status</th>
                      <th className="px-4 py-3 text-right">Visit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sortedOffers.map((offer, idx) => {
                      const isLowest = idx === 0 && offer.inStock;
                      return (
                        <tr
                          key={`${offer.store}-${idx}`}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="px-4 py-3.5 align-top">
                            <div className="font-semibold text-slate-900">{offer.store}</div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {offer.reliabilityNote}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right align-top">
                            <div className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatInr(offer.priceInr)}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {isLowest ? (
                                <span className="font-semibold text-emerald-700">Lowest price</span>
                              ) : (
                                <span className="font-mono tabular-nums">
                                  +{formatInr(offer.priceInr - product.bestPriceInr)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-slate-700">
                            {offer.bankOffer}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <div className="text-xs font-medium text-slate-800">
                              {offer.inStock ? 'In Stock' : 'Out of Stock'}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {offer.deliveryNote}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right align-top">
                            <a
                              href={offer.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 transition-colors whitespace-nowrap"
                            >
                              <span>Store</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Ask FindWise about {product.name}
                </h3>
                <span className="text-xs text-slate-500">Grounded via Google Search</span>
              </div>

              <form onSubmit={handleAskProduct} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`e.g. Is ${product.bestStore} warranty valid across Indian service centers?`}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{asking ? 'Checking...' : 'Ask'}</span>
                </button>
              </form>

              {askError && (
                <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                  {askError}
                </p>
              )}

              {answer && (
                <div className="mt-4 border-t border-slate-200 pt-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {answer}
                  </p>
                  {answerSources.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      {answerSources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-700 underline underline-offset-4"
                        >
                          <span className="max-w-[220px] truncate">{src.title || src.url}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Match Score Breakdown
                </h3>
                <span className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
                  {product.matchScore}/100
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {(
                  [
                    { label: 'Value for Money', score: product.matchBreakdown.valueForMoney },
                    { label: 'Spec & Use-Case Fit', score: product.matchBreakdown.specFit },
                    { label: 'Store & Warranty Trust', score: product.matchBreakdown.storeReliability },
                    { label: 'India Delivery Speed', score: product.matchBreakdown.deliverySpeed },
                  ] as const
                ).map((metric) => (
                  <div key={metric.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{metric.label}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {metric.score}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-700 transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, metric.score))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <h4 className="text-xs font-semibold text-slate-800">Why FindWise Ranked This</h4>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
                  {product.matchReasons.map((reason, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono text-slate-400 tabular-nums">0{idx + 1}.</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Key Specifications
                </h3>
                {savingsVsMrp > 0 && (
                  <span className="font-mono text-xs font-medium text-emerald-700 tabular-nums">
                    {savingsVsMrp}% below MRP
                  </span>
                )}
              </div>
              <dl className="mt-3 divide-y divide-slate-100 text-xs">
                {product.specs.map((spec) => (
                  <div key={spec.label} className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-slate-500">{spec.label}</dt>
                    <dd className="text-right font-medium text-slate-900">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
