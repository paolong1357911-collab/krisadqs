import { Link } from "@tanstack/react-router";
import { STORE } from "@/lib/store-config";
import logoMark from "@/assets/logo-wk-mark.png.asset.json";

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label={`${STORE.name} หน้าแรก`}>
      <img
        src={logoMark.url}
        alt=""
        width={36}
        height={36}
        className="size-9 shrink-0 rounded-lg border border-border/70 bg-black object-cover shadow-glow transition-transform group-hover:rotate-6"
      />
      <span className="font-display text-xl font-semibold tracking-tight">
        {STORE.name}
      </span>
    </Link>
  );
}
