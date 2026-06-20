import { QrCode } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2 select-none group">
      <span className="w-9 h-9 rounded-xl gradient-brand grid place-items-center shadow-soft group-hover:scale-105 transition-transform">
        <QrCode className="w-5 h-5 text-white" strokeWidth={2.25} />
      </span>
      <span className="text-lg font-bold tracking-tight font-display">
        Menu<span className="gradient-brand-text">QR</span>
      </span>
    </Link>
  );
}
