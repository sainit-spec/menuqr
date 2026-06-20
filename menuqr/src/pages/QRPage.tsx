import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import QRCode from "react-qr-code";
import { Printer, ArrowLeft, AlertCircle } from "lucide-react";
import { Spinner } from "../components/ui";
import { api, ApiError } from "../lib/api";
import type { Restaurant } from "../lib/types";

export default function QRPage() {
  const { slug = "" } = useParams();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api
      .getRestaurant(slug)
      .then(setRestaurant)
      .catch((err) => err instanceof ApiError && err.status === 404 && setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  const menuUrl = `${window.location.origin}/menu/${slug}`;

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

  return (
    <div className="min-h-screen bg-stone-50 print:bg-white">
      <div className="no-print max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
        <Link
          to={`/dashboard/${slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-brand text-white font-semibold shadow-soft hover:opacity-90 transition"
        >
          <Printer className="w-4 h-4" /> Print
        </button>
      </div>

      <div className="max-w-md mx-auto px-6 pb-16 print:pb-0">
        <div className="bg-white rounded-3xl border border-stone-200 shadow-soft print:shadow-none print:border-2 print:border-stone-900 p-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Scan to view menu</p>
          <h1 className="text-2xl font-extrabold mt-2 mb-7">{restaurant.name}</h1>

          <div className="bg-white p-4 rounded-2xl border border-stone-100 inline-block">
            <QRCode value={menuUrl} size={220} fgColor="#0f172a" bgColor="#ffffff" />
          </div>

          <p className="mt-7 text-sm text-stone-500 break-all">{menuUrl}</p>

          <div className="mt-7 pt-6 border-t border-dashed border-stone-200">
            <p className="text-sm text-stone-600">
              Point your camera at the code, tap the link, and order straight from your table.
            </p>
          </div>
        </div>

        <p className="no-print text-center text-xs text-stone-400 mt-5">
          Print this page and place it on each table, or laminate one per table number.
        </p>
      </div>
    </div>
  );
}
