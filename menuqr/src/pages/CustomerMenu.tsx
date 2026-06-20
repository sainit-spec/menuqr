import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  ShoppingCart,
  Plus,
  Minus,
  X,
  ImageIcon,
  AlertCircle,
  CheckCircle2,
  Clock,
  Flame,
  PartyPopper,
} from "lucide-react";
import Brand from "../components/Brand";
import { Spinner, StatusPill } from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { CartLine, MenuItem, Order, Restaurant } from "../lib/types";

const STATUS_STEPS: { key: Order["status"]; label: string; icon: typeof Clock }[] = [
  { key: "pending", label: "Received", icon: Clock },
  { key: "preparing", label: "Preparing", icon: Flame },
  { key: "ready", label: "Ready", icon: CheckCircle2 },
  { key: "completed", label: "Completed", icon: PartyPopper },
];

export default function CustomerMenu() {
  const { slug = "" } = useParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [tableNumber, setTableNumber] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState("");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    Promise.all([api.getRestaurant(slug), api.getMenuItems(slug)])
      .then(([r, m]) => {
        setRestaurant(r);
        setItems(m.filter((i) => i.available));
      })
      .catch((err) => err instanceof ApiError && err.status === 404 && setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!activeOrder) return;
    pollRef.current = window.setInterval(async () => {
      try {
        const updated = await api.getOrder(activeOrder.id);
        setActiveOrder(updated);
      } catch {
        // ignore transient errors
      }
    }, 4000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [activeOrder?.id]);

  const categories = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of items) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const cartLines = Object.values(cart);
  const cartCount = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = cartLines.reduce((sum, l) => sum + l.quantity * l.price, 0);

  function addToCart(item: MenuItem) {
    setCart((prev) => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          menu_item_id: item.id,
          name: item.name,
          price: item.price,
          quantity: (existing?.quantity ?? 0) + 1,
        },
      };
    });
  }

  function changeQty(itemId: string, delta: number) {
    setCart((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      const next = { ...prev };
      if (nextQty <= 0) delete next[itemId];
      else next[itemId] = { ...existing, quantity: nextQty };
      return next;
    });
  }

  async function placeOrder() {
    setPlaceError("");
    if (!tableNumber.trim()) {
      setPlaceError("Enter your table number.");
      return;
    }
    if (cartLines.length === 0) {
      setPlaceError("Your cart is empty.");
      return;
    }
    setPlacing(true);
    try {
      const order = await api.createOrder(slug, {
        table_number: tableNumber.trim(),
        items: cartLines,
      });
      setActiveOrder(order);
      setCart({});
      setCartOpen(false);
    } catch (err) {
      setPlaceError(err instanceof ApiError ? err.message : "Could not place order. Try again.");
    } finally {
      setPlacing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-emerald-600">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  if (notFound || !restaurant) {
    return (
      <div className="min-h-screen grid place-items-center px-6 text-center bg-stone-50">
        <div>
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold">No restaurant found for "{slug}"</h1>
        </div>
      </div>
    );
  }

  if (activeOrder) {
    const stepIndex = STATUS_STEPS.findIndex((s) => s.key === activeOrder.status);
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col">
        <header className="px-6 py-5 max-w-lg mx-auto w-full">
          <Brand to={`/menu/${slug}`} />
        </header>
        <main className="flex-1 max-w-lg mx-auto w-full px-6 py-6">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-soft p-7 text-center animate-fade-in">
            <span className="inline-flex w-14 h-14 rounded-2xl gradient-brand items-center justify-center shadow-soft mb-4">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </span>
            <h1 className="text-xl font-bold">Order placed!</h1>
            <p className="text-stone-500 text-sm mt-1">
              Table {activeOrder.table_number} · {restaurant.name}
            </p>

            <div className="mt-7 flex items-center justify-between gap-1">
              {STATUS_STEPS.map((step, i) => {
                const Icon = step.icon;
                const reached = i <= stepIndex;
                return (
                  <div key={step.key} className="flex-1 flex flex-col items-center">
                    <div
                      className={`w-9 h-9 rounded-full grid place-items-center border-2 transition ${
                        reached
                          ? "gradient-brand border-transparent text-white"
                          : "border-stone-200 text-stone-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className={`text-[11px] mt-1.5 font-medium ${reached ? "text-stone-700" : "text-stone-300"}`}>
                      {step.label}
                    </span>
                    {i < STATUS_STEPS.length - 1 && (
                      <div className={`h-0.5 w-full mt-[-22px] ${i < stepIndex ? "bg-emerald-500" : "bg-stone-200"}`} style={{ marginLeft: "50%" }} />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 text-left border-t border-stone-100 pt-5 space-y-2">
              {activeOrder.items.map((line) => (
                <div key={line.id} className="flex justify-between text-sm">
                  <span className="text-stone-600">
                    {line.quantity}× {line.name}
                  </span>
                  <span className="font-medium text-stone-800">${(line.price * line.quantity).toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-stone-100">
                <span>Total</span>
                <span>${activeOrder.items.reduce((s, l) => s + l.price * l.quantity, 0).toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => setActiveOrder(null)}
              className="mt-7 w-full px-4 py-3 rounded-xl border border-stone-200 font-semibold hover:bg-stone-50 transition"
            >
              Back to menu
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-lg mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg leading-tight">{restaurant.name}</h1>
            <p className="text-xs text-stone-400">Tap a dish to add it to your order</p>
          </div>
          <button
            onClick={() => setCartOpen(true)}
            className="relative w-11 h-11 rounded-xl gradient-brand grid place-items-center shadow-soft"
          >
            <ShoppingCart className="w-5 h-5 text-white" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[11px] font-bold grid place-items-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-6 py-6">
        {categories.length === 0 ? (
          <div className="text-center py-20">
            <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <p className="text-stone-500">This menu isn't available right now.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {categories.map(([cat, catItems]) => (
              <section key={cat}>
                <h2 className="text-sm font-bold uppercase tracking-wide text-stone-400 mb-3">{cat}</h2>
                <div className="space-y-3">
                  {catItems.map((item) => {
                    const qty = cart[item.id]?.quantity ?? 0;
                    return (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-stone-200 shadow-card p-3.5 flex gap-3"
                      >
                        <div className="w-20 h-20 rounded-xl bg-stone-100 border border-stone-200 grid place-items-center overflow-hidden shrink-0">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-stone-300" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col">
                          <h3 className="font-semibold text-stone-800">{item.name}</h3>
                          {item.description && (
                            <p className="text-sm text-stone-500 mt-0.5 line-clamp-2">{item.description}</p>
                          )}
                          <div className="mt-auto pt-2 flex items-center justify-between">
                            <span className="font-bold text-emerald-700">${item.price.toFixed(2)}</span>
                            {qty === 0 ? (
                              <button
                                onClick={() => addToCart(item)}
                                className="inline-flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full gradient-brand text-white shadow-soft hover:opacity-90 transition"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add
                              </button>
                            ) : (
                              <div className="flex items-center gap-2.5 bg-stone-50 border border-stone-200 rounded-full px-1 py-1">
                                <button
                                  onClick={() => changeQty(item.id, -1)}
                                  className="w-6 h-6 rounded-full grid place-items-center hover:bg-stone-200 transition"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-sm font-bold w-4 text-center">{qty}</span>
                                <button
                                  onClick={() => addToCart(item)}
                                  className="w-6 h-6 rounded-full grid place-items-center bg-emerald-500 text-white hover:bg-emerald-600 transition"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {cartCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-lg gradient-brand text-white rounded-2xl shadow-2xl px-5 py-4 flex items-center justify-between font-semibold"
        >
          <span className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4" /> View cart · {cartCount} item{cartCount > 1 ? "s" : ""}
          </span>
          <span>${cartTotal.toFixed(2)}</span>
        </button>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col animate-slide-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
              <h3 className="text-lg font-bold">Your order</h3>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg hover:bg-stone-100 transition">
                <X className="w-5 h-5 text-stone-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-4 space-y-3">
              {cartLines.length === 0 ? (
                <p className="text-stone-400 text-sm text-center py-10">Your cart is empty.</p>
              ) : (
                cartLines.map((line) => (
                  <div key={line.menu_item_id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-stone-800 truncate">{line.name}</p>
                      <p className="text-xs text-stone-400">${line.price.toFixed(2)} each</p>
                    </div>
                    <div className="flex items-center gap-2.5 bg-stone-50 border border-stone-200 rounded-full px-1 py-1 shrink-0">
                      <button
                        onClick={() => changeQty(line.menu_item_id, -1)}
                        className="w-6 h-6 rounded-full grid place-items-center hover:bg-stone-200 transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold w-4 text-center">{line.quantity}</span>
                      <button
                        onClick={() => changeQty(line.menu_item_id, 1)}
                        className="w-6 h-6 rounded-full grid place-items-center bg-emerald-500 text-white hover:bg-emerald-600 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 border-t border-stone-100 space-y-3">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Table number</label>
                <input
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="e.g. 12"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>

              {placeError && (
                <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{placeError}</p>
              )}

              <div className="flex items-center justify-between font-bold text-stone-800 pt-1">
                <span>Total</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>

              <button
                onClick={placeOrder}
                disabled={placing || cartLines.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 transition disabled:opacity-60"
              >
                {placing ? <Spinner className="w-4 h-4" /> : "Place order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
