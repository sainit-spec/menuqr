import { useEffect, useState } from "react";
import { X, ImageIcon } from "lucide-react";
import { Spinner } from "./ui";
import type { MenuItem } from "../lib/types";

interface Props {
  initial?: MenuItem | null;
  categories: string[];
  onClose: () => void;
  onSave: (data: {
    name: string;
    description: string;
    price: number;
    category: string;
    image_url: string;
    available: boolean;
  }) => Promise<void>;
}

export default function MenuItemModal({ initial, categories, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? "");
  const [customCategory, setCustomCategory] = useState("");
  const [useCustomCategory, setUseCustomCategory] = useState(categories.length === 0);
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? "");
  const [available, setAvailable] = useState(initial?.available ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const finalCategory = useCustomCategory ? customCategory.trim() : category;
    if (!name.trim() || !price || !finalCategory) {
      setError("Name, price and category are required.");
      return;
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError("Enter a valid price.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        price: numericPrice,
        category: finalCategory,
        image_url: imageUrl.trim(),
        available,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save item.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/50 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto scrollbar-thin animate-slide-up">
        <div className="sticky top-0 bg-white flex items-center justify-between px-6 py-4 border-b border-stone-100">
          <h3 className="text-lg font-bold">{initial ? "Edit item" : "Add menu item"}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 transition">
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div className="flex gap-4">
            <div className="w-20 h-20 rounded-xl bg-stone-100 border border-stone-200 grid place-items-center overflow-hidden shrink-0">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="w-full h-full object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
              ) : (
                <ImageIcon className="w-6 h-6 text-stone-300" />
              )}
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Image URL</label>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Item name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Margherita Pizza"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Fresh mozzarella, basil, San Marzano tomatoes"
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Price</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400">$</span>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="12.99"
                  inputMode="decimal"
                  className="w-full pl-7 pr-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Category</label>
              {!useCustomCategory ? (
                <select
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === "__new__") setUseCustomCategory(true);
                    else setCategory(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__new__">+ New category…</option>
                </select>
              ) : (
                <input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Starters"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              )}
            </div>
          </div>

          <label className="flex items-center justify-between px-3.5 py-3 rounded-xl border border-stone-200 cursor-pointer">
            <span className="text-sm font-medium text-stone-700">Available to order</span>
            <button
              type="button"
              onClick={() => setAvailable((a) => !a)}
              className={`w-11 h-6 rounded-full transition relative ${available ? "bg-emerald-500" : "bg-stone-300"}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  available ? "translate-x-5" : ""
                }`}
              />
            </button>
          </label>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 font-medium hover:bg-stone-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 transition disabled:opacity-60"
            >
              {saving ? <Spinner className="w-4 h-4" /> : initial ? "Save changes" : "Add item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
