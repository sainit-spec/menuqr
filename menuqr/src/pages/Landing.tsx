import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChefHat, QrCode, ClipboardList, Smartphone } from "lucide-react";
import Brand from "../components/Brand";
import { Spinner } from "../components/ui";
import { api, ApiError } from "../lib/api";

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export default function Landing() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [lookupSlug, setLookupSlug] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name || !ownerName || !phone) {
      setError("Please fill in every field.");
      return;
    }
    setLoading(true);
    try {
      const restaurant = await api.createRestaurant({
        name,
        slug: slug || slugify(name),
        owner_name: ownerName,
        phone,
      });
      navigate(`/dashboard/${restaurant.slug}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    if (lookupSlug.trim()) navigate(`/dashboard/${slugify(lookupSlug)}`);
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="px-6 py-5 max-w-6xl mx-auto flex items-center justify-between">
        <Brand />
        <form onSubmit={handleLookup} className="hidden sm:flex items-center gap-2">
          <input
            value={lookupSlug}
            onChange={(e) => setLookupSlug(e.target.value)}
            placeholder="your-restaurant-slug"
            className="text-sm px-3 py-2 rounded-lg border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 w-44"
          />
          <button
            type="submit"
            className="text-sm font-medium px-3 py-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 transition"
          >
            Open dashboard
          </button>
        </form>
      </header>

      {/* Hero */}
      <section className="px-6 max-w-6xl mx-auto pt-10 pb-16 grid lg:grid-cols-2 gap-12 items-center">
        <div className="animate-fade-in">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full">
            <QrCode className="w-3.5 h-3.5" /> Contactless ordering, made simple
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold leading-[1.08] tracking-tight">
            Turn every table into an
            <span className="gradient-brand-text"> ordering counter</span>
          </h1>
          <p className="mt-5 text-stone-600 text-lg leading-relaxed max-w-lg">
            Print one QR code per table. Guests scan, browse your menu, and order straight to
            the kitchen — no app, no waiting on a server to bring the check.
          </p>

          <div className="mt-8 grid sm:grid-cols-3 gap-4 max-w-lg">
            {[
              { icon: Smartphone, label: "Scan & order", sub: "from any phone" },
              { icon: ChefHat, label: "Live kitchen", sub: "order board" },
              { icon: ClipboardList, label: "Menu manager", sub: "edit anytime" },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-card">
                <Icon className="w-5 h-5 text-emerald-600 mb-2" />
                <p className="text-sm font-semibold text-stone-800">{label}</p>
                <p className="text-xs text-stone-500">{sub}</p>
              </div>
            ))}
          </div>

          <form onSubmit={handleLookup} className="mt-8 flex sm:hidden items-center gap-2">
            <input
              value={lookupSlug}
              onChange={(e) => setLookupSlug(e.target.value)}
              placeholder="your-restaurant-slug"
              className="flex-1 text-sm px-3 py-2.5 rounded-lg border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            <button
              type="submit"
              className="text-sm font-medium px-3 py-2.5 rounded-lg border border-stone-200 bg-white"
            >
              Open
            </button>
          </form>
        </div>

        {/* Register card */}
        <div className="animate-slide-up bg-white rounded-3xl border border-stone-200 shadow-soft p-7 sm:p-8">
          <h2 className="text-xl font-bold">Register your restaurant</h2>
          <p className="text-sm text-stone-500 mt-1">Takes under a minute. No account or password needed.</p>

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Restaurant name</label>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Olive & Basil"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">
                URL slug{" "}
                <span className="text-stone-400 font-normal">— menuqr.app/menu/{slug || "your-slug"}</span>
              </label>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="olive-and-basil"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Owner name</label>
                <input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Maria Lopez"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 010-2030"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
            </div>

            {error && (
              <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 active:scale-[0.99] transition disabled:opacity-60"
            >
              {loading ? <Spinner className="w-4 h-4" /> : <>Create dashboard <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
