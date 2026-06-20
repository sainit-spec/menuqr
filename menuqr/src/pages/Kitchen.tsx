import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Clock, Flame, CheckCircle2, PartyPopper, AlertCircle, RefreshCw } from "lucide-react";
import { Spinner } from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { Order, OrderStatus, Restaurant } from "../lib/types";

const COLUMNS: { key: OrderStatus; label: string; icon: typeof Clock; accent: string; next: OrderStatus | null }[] = [
  { key: "pending", label: "Pending", icon: Clock, accent: "border-amber-300 bg-amber-50", next: "preparing" },
  { key: "preparing", label: "Preparing", icon: Flame, accent: "border-sky-300 bg-sky-50", next: "ready" },
  { key: "ready", label: "Ready", icon: CheckCircle2, accent: "border-emerald-300 bg-emerald-50", next: "completed" },
  { key: "completed", label: "Completed", icon: PartyPopper, accent: "border-stone-300 bg-stone-100", next: null },
];

const NEXT_LABEL: Record<string, string> = {
  preparing: "Start preparing",
  ready: "Mark ready",
  completed: "Complete",
};

function timeAgo(iso: string) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export default function Kitchen() {
  const { slug = "" } = useParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [, forceTick] = useState(0);
  const pollRef = useRef<number | null>(null);

  async function refresh() {
    try {
      const data = await api.getOrders(slug);
      setOrders(data);
    } catch {
      // ignore transient poll errors
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.getRestaurant(slug), api.getOrders(slug)])
      .then(([r, o]) => {
        if (!active) return;
        setRestaurant(r);
        setOrders(o);
      })
      .catch((err) => err instanceof ApiError && err.status === 404 && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    pollRef.current = window.setInterval(refresh, 5000);
    const tickInterval = window.setInterval(() => forceTick((t) => t + 1), 30000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
      window.clearInterval(tickInterval);
    };
  }, [slug]);

  async function advance(order: Order, next: OrderStatus) {
    setUpdating(order.id);
    try {
      const updated = await api.updateOrderStatus(order.id, next);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...updated, items: o.items } : o)));
    } finally {
      setUpdating(null);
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

  const activeOrders = orders.filter((o) => o.status !== "completed");
  const completedToday = orders.filter((o) => o.status === "completed");

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to={`/dashboard/${slug}`} className="text-stone-500 hover:text-stone-800 transition">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-lg leading-tight">{restaurant.name} — Kitchen</h1>
              <p className="text-xs text-stone-400">{activeOrders.length} active order{activeOrders.length === 1 ? "" : "s"}</p>
            </div>
          </div>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-stone-200 hover:bg-stone-50 transition"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {orders.length === 0 ? (
          <div className="text-center py-24">
            <Clock className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <p className="text-stone-500">No orders yet. They'll show up here the moment a guest orders.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {COLUMNS.map((col) => {
              const colOrders = (col.key === "completed" ? completedToday : orders.filter((o) => o.status === col.key)).sort(
                (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
              );
              const Icon = col.icon;
              return (
                <div key={col.key} className={`rounded-2xl border-2 p-3 min-h-[200px] ${col.accent}`}>
                  <div className="flex items-center gap-2 px-1.5 pb-2 mb-1">
                    <Icon className="w-4 h-4" />
                    <h2 className="font-bold text-sm">{col.label}</h2>
                    <span className="ml-auto text-xs font-bold bg-white/70 rounded-full px-2 py-0.5">{colOrders.length}</span>
                  </div>

                  <div className="space-y-2.5">
                    {colOrders.map((order) => (
                      <div key={order.id} className="bg-white rounded-xl border border-stone-200 shadow-card p-3.5 animate-fade-in">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-stone-800">Table {order.table_number}</span>
                          <span className="text-[11px] text-stone-400">{timeAgo(order.created_at)}</span>
                        </div>
                        <ul className="space-y-1 mb-3">
                          {order.items.map((line) => (
                            <li key={line.id} className="text-sm text-stone-600 flex justify-between gap-2">
                              <span>
                                <span className="font-semibold text-stone-800">{line.quantity}×</span> {line.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {col.next && (
                          <button
                            onClick={() => advance(order, col.next!)}
                            disabled={updating === order.id}
                            className="w-full text-sm font-semibold px-3 py-2 rounded-lg gradient-brand text-white shadow-soft hover:opacity-90 transition disabled:opacity-60 inline-flex items-center justify-center gap-2"
                          >
                            {updating === order.id ? <Spinner className="w-3.5 h-3.5" /> : NEXT_LABEL[col.next]}
                          </button>
                        )}
                      </div>
                    ))}
                    {colOrders.length === 0 && (
                      <p className="text-xs text-stone-400 text-center py-6">No orders</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
