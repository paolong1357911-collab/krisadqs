import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LogIn, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/lib/store-config";
import { Logo } from "./Logo";
import { SearchBox } from "./SearchBox";
import { AccountMenu } from "./AccountMenu";
import { useAuth } from "@/hooks/use-auth";

const linkClass =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeClass = "text-primary hover:text-primary";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo />

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="เมนูหลัก">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={linkClass}
              activeProps={{ className: activeClass }}
              activeOptions={{ exact: link.to === "/" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <SearchBox className="hidden w-64 md:block xl:w-80" />
          {user ? (
            <AccountMenu />
          ) : (
            <Button asChild variant="buy" className="hidden sm:inline-flex">
              <Link to="/login">
                <LogIn /> เข้าสู่ระบบ
              </Link>
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-4 pb-5 pt-4 lg:hidden">
          <SearchBox className="mb-3 md:hidden" onSubmitted={() => setOpen(false)} />
          <nav className="flex flex-col" aria-label="เมนูมือถือ">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-3 text-base font-medium text-muted-foreground hover:bg-surface hover:text-foreground"
                activeProps={{ className: activeClass }}
                activeOptions={{ exact: link.to === "/" }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {user ? (
            <Link
              to="/orders"
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-3 text-base font-medium text-muted-foreground hover:bg-surface hover:text-foreground"
            >
              ประวัติการสั่งซื้อ
            </Link>
          ) : (
            <Button asChild variant="buy" className="mt-3 w-full sm:hidden">
              <Link to="/login" onClick={() => setOpen(false)}>
                <LogIn /> เข้าสู่ระบบ
              </Link>
            </Button>
          )}
        </div>
      )}
    </header>
  );
}
