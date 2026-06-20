import { Link } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-stone-50">
      <UtensilsCrossed className="w-10 h-10 text-emerald-600" />
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-stone-500">The page you're looking for doesn't exist.</p>
      <Link
        to="/"
        className="mt-2 px-5 py-2.5 rounded-full gradient-brand text-white font-medium shadow-soft hover:opacity-90 transition"
      >
        Back home
      </Link>
    </div>
  );
}
