import { Trash2, X } from 'lucide-react';
import type { ShoppingProduct, WishlistItem } from '../types/shopping';
import { formatInr } from '../utils/format';

interface WishlistDrawerProps {
  isOpen: boolean;
  items: WishlistItem[];
  onClose: () => void;
  onSelectProduct: (product: ShoppingProduct) => void;
  onUpdateTargetPrice: (productId: string, targetPriceInr: number) => void;
  onUpdateNote: (productId: string, note: string) => void;
  onRemoveItem: (productId: string) => void;
}

export function WishlistDrawer({
  isOpen,
  items,
  onClose,
  onSelectProduct,
  onUpdateTargetPrice,
  onUpdateNote,
  onRemoveItem,
}: WishlistDrawerProps) {
  if (!isOpen) return null;

  const totalBestValue = items.reduce((sum, item) => sum + item.product.bestPriceInr, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved Wishlist and Target Alerts"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Saved Wishlist ({items.length})
            </h2>
            <p className="text-xs text-slate-500">
              Stored locally in your browser · Track target INR prices
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
              <p className="font-display text-sm font-semibold text-slate-900">
                Your wishlist is empty
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Bookmark any product card to track its lowest Indian store price against your
                personal target budget.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map(({ product, targetPriceInr, note }) => {
                const delta = product.bestPriceInr - targetPriceInr;
                const isTargetMet = targetPriceInr > 0 && delta <= 0;

                return (
                  <div
                    key={product.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {product.brand} · {product.bestStore}
                        </p>
                        <h3 className="mt-0.5 font-display text-sm font-semibold text-slate-900">
                          {product.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-3">
                      <div>
                        <span className="text-xs text-slate-500">Current best</span>
                        <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                          {formatInr(product.bestPriceInr)}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-medium">
                          {isTargetMet ? (
                            <span className="text-emerald-700">Target met</span>
                          ) : (
                            <span className="text-amber-700 font-mono tabular-nums">
                              {formatInr(delta)} above target
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-xs text-slate-500">Target Price (₹)</span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={targetPriceInr}
                          onChange={(e) =>
                            onUpdateTargetPrice(
                              product.id,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs text-slate-500">Note</span>
                        <input
                          type="text"
                          value={note}
                          placeholder="e.g. Wait for Diwali sale"
                          onChange={(e) => onUpdateNote(product.id, e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectProduct(product);
                        onClose();
                      }}
                      className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Inspect Store Offers
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Combined Best Store Total</span>
              <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {formatInr(totalBestValue)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
