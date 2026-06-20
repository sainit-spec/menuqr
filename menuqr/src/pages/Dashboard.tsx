import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  QrCode,
  ChefHat,
  ExternalLink,
  ImageIcon,
  AlertCircle,
} from "lucide-react";
import Brand from "../components/Brand";
import MenuItemModal from "../components/MenuItemModal";
import { Spinner } from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { MenuItem, Restaurant } from "../lib/types";

export default function Dashboard() {
  const { slug = "" } = useParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.getRestaurant(slug), api.getMenuItems(slug)])
      .then(([r, m]) => {
        if (!active) return;
        setRestaurant(r);
        setItems(m);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category));
    return Array.from(set).sort();
  }, [items]);

  const grouped = useMemo(() => {
    const map = new Map<string, MenuItem[]>();
    for (const item of items) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  async function handleSave(data: Omit<MenuItem, "id" | "restaurant_id" | "created_at">) {
    if (editingItem) {
      const updated = await api.updateMenuItem(editingItem.id, data);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } else {
      const created = await api.createMenuItem(slug, data);
      setItems((prev) => [...prev, created]);
    }
    setModalOpen(false);
    setEditingItem(null);
  }

  async function handleToggleAvailable(item: MenuItem) {
    const updated = await api.updateMenuItem(item.id, { available: !item.available });
    setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await api.deleteMenuItem(deleteTarget.id);
    setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
    setDeleteTarget(null);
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
          <Link to="/" className="text-emerald-600 font-medium mt-3 inline-block">
            Register a restaurant →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Brand />
          <div className="flex items-center gap-2">
            <Link
              to={`/qr/${slug}`}
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-stone-200 hover:bg-stone-50 transition"
            >
              <QrCode className="w-4 h-4" /> QR code
            </Link>
            <Link
              to={`/kitchen/${slug}`}
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg border border-stone-200 hover:bg-stone-50 transition"
            >
              <ChefHat className="w-4 h-4" /> Kitchen
            </Link>
            <Link
              to={`/menu/${slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-2 rounded-lg gradient-brand text-white shadow-soft hover:opacity-90 transition"
            >
              View menu <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-6 pb-3 flex gap-2 sm:hidden">
          <Link to={`/qr/${slug}`} className="flex-1 text-center text-sm font-medium px-3 py-2 rounded-lg border border-stone-200">
            QR code
          </Link>
          <Link to={`/kitchen/${slug}`} className="flex-1 text-center text-sm font-medium px-3 py-2 rounded-lg border border-stone-200">
            Kitchen
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">{restaurant.name}</h1>
            <p className="text-stone-500 text-sm mt-1">
              Owner: {restaurant.owner_name} · {restaurant.phone} · /menu/{restaurant.slug}
            </p>
          </div>
          <button
            onClick={() => {
              setEditingItem(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4" /> Add item
          </button>
        </div>

        {items.length === 0 ? (
          <div className="mt-10 text-center bg-white border border-dashed border-stone-300 rounded-3xl py-16 px-6">
            <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <h2 className="font-semibold text-stone-700">No menu items yet</h2>
            <p className="text-stone-500 text-sm mt-1">Add your first dish to start building the menu.</p>
            <button
              onClick={() => setModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 transition"
            >
              <Plus className="w-4 h-4" /> Add menu item
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-9">
            {grouped.map(([cat, catItems]) => (
              <section key={cat}>
                <h2 className="text-sm font-bold uppercase tracking-wide text-stone-400 mb-3">{cat}</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {catItems.map((item) => (
                    <div
                      key={item.id}
                      className={`bg-white rounded-2xl border p-4 flex gap-3 transition shadow-card ${
                        item.available ? "border-stone-200" : "border-stone-200 opacity-60"
                      }`}
                    >
                      <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-200 grid place-items-center overflow-hidden shrink-0">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-stone-300" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-stone-800 truncate">{item.name}</h3>
                          <span className="font-bold text-emerald-700 shrink-0">${item.price.toFixed(2)}</span>
                        </div>
                        {item.description && (
                          <p className="text-sm text-stone-500 mt-0.5 line-clamp-2">{item.description}</p>
                        )}
                        <div className="flex items-center justify-between mt-2.5">
                          <button
                            onClick={() => handleToggleAvailable(item)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition ${
                              item.available
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-stone-100 text-stone-500 border-stone-200"
                            }`}
                          >
                            {item.available ? "Available" : "Unavailable"}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                setEditingItem(item);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg hover:bg-stone-100 transition"
                              aria-label="Edit"
                            >
                              <Pencil className="w-4 h-4 text-stone-500" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 transition"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-4 h-4 text-rose-500" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {modalOpen && (
        <MenuItemModal
          initial={editingItem}
          categories={categories}
          onClose={() => {
            setModalOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSave}
        />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-stone-900/50 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-slide-up">
            <h3 className="font-bold text-lg">Delete "{deleteTarget.name}"?</h3>
            <p className="text-sm text-stone-500 mt-1.5">This can't be undone.</p>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 font-medium hover:bg-stone-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
