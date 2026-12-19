import { useState } from 'react';
import { Scale, X } from 'lucide-react';
import type { ComparisonVerdict, ShoppingProduct } from '../types/shopping';
import { calcSavingsPercent, formatInr } from '../utils/format';

interface CompareSectionProps {
  compareProducts: ShoppingProduct[];
  activeQuery: string;
  onRemoveCompare: (id: string) => void;
  onClearCompare: () => void;
}

export function CompareSection({
  compareProducts,
  activeQuery,
  onRemoveCompare,
  onClearCompare,
}: CompareSectionProps) {
  const [verdict, setVerdict] = useState<ComparisonVerdict | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateVerdict = async () => {
    if (compareProducts.length < 2 || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/shop/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products: compareProducts,
          userNeed: activeQuery,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI comparison verdict.');
      }
      setVerdict(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compare products.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section id="compare" className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">03. Side-by-Side Trade-Off Matrix</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Compare Shortlisted Options
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select up to 3 products from the catalog above to compare Indian store pricing and
            request an AI buying verdict.
          </p>
        </div>

        {compareProducts.length > 0 && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClearCompare();
                setVerdict(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear Selection
            </button>
            <button
              type="button"
              disabled={compareProducts.length < 2 || isLoading}
              onClick={handleGenerateVerdict}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isLoading ? 'Analyzing Trade-Offs...' : 'Generate AI Verdict'}</span>
            </button>
          </div>
        )}
      </div>

      {compareProducts.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-display text-base font-semibold text-slate-900">
            No items in your comparison tray yet
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Click <span className="font-medium text-slate-800">Compare</span> on 2 or 3 products
            above to evaluate price gaps, specs, and Indian warranty coverage side-by-side.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="w-48 px-4 py-3.5 text-xs font-semibold text-slate-600">
                      Comparison Metric
                    </th>
                    {compareProducts.map((item) => (
                      <th key={item.id} className="min-w-[220px] px-4 py-3.5 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-medium text-slate-500">{item.brand}</div>
                            <div className="font-display text-sm font-semibold text-slate-900">
                              {item.name}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onRemoveCompare(item.id);
                              setVerdict(null);
                            }}
                            aria-label={`Remove ${item.name} from comparison`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Best Indian Price</td>
                    {compareProducts.map((item) => (
                      <td key={item.id} className="px-4 py-3">
                        <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                          {formatInr(item.bestPriceInr)}
                        </span>
                        <span className="ml-2 text-slate-500">at {item.bestStore}</span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">MRP & Discount</td>
                    {compareProducts.map((item) => {
                      const pct = calcSavingsPercent(item.bestPriceInr, item.mrpInr);
                      return (
                        <td key={item.id} className="px-4 py-3 font-mono tabular-nums text-slate-700">
                          {formatInr(item.mrpInr)} · {pct > 0 ? `${pct}% saved` : 'At MRP'}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Overall Match Score</td>
                    {compareProducts.map((item) => (
                      <td
                        key={item.id}
                        className="px-4 py-3 font-mono font-semibold text-blue-700 tabular-nums"
                      >
                        {item.matchScore} / 100
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Value / Spec / Trust</td>
                    {compareProducts.map((item) => (
                      <td key={item.id} className="px-4 py-3 font-mono tabular-nums text-slate-700">
                        {item.matchBreakdown.valueForMoney}% · {item.matchBreakdown.specFit}% ·{' '}
                        {item.matchBreakdown.storeReliability}%
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Price Timing</td>
                    {compareProducts.map((item) => (
                      <td key={item.id} className="px-4 py-3 text-slate-700">
                        {item.priceTrend}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Primary Specs</td>
                    {compareProducts.map((item) => (
                      <td key={item.id} className="px-4 py-3 text-slate-700">
                        <ul className="space-y-1">
                          {item.specs.slice(0, 3).map((s) => (
                            <li key={s.label}>
                              <span className="text-slate-500">{s.label}:</span> {s.value}
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800">
              {error}
            </div>
          )}

          {verdict && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">AI Buying Verdict</p>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900">
                    Recommended: {verdict.overallWinnerName}
                  </h3>
                </div>
                <div className="text-xs text-slate-600">
                  Best Value Pick:{' '}
                  <span className="font-semibold text-slate-900">{verdict.valueWinnerName}</span>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">{verdict.summary}</p>

              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {verdict.productNotes.map((note) => (
                  <div
                    key={note.productId}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {note.productName}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Best for:</span> {note.bestFor}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      <span className="font-semibold text-slate-800">Trade-off:</span>{' '}
                      {note.tradeOff}
                    </p>
                  </div>
                ))}
              </div>

              {verdict.indianMarketCaveats.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-4">
                  <h4 className="text-xs font-semibold text-slate-800">
                    Indian Buyer & Warranty Caveats
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {verdict.indianMarketCaveats.map((caveat, idx) => (
                      <li key={idx}>• {caveat}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
