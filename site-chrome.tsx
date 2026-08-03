import { Link, useNavigate } from "@tanstack/react-router";
import { Sprout, LogOut, UserRound, Heart, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { toast } from "sonner";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/map", label: "Map" },
  { to: "/standards", label: "Standards" },
  { to: "/registry", label: "Registry" },
];

const authenticatedLinks = [
  { to: "/app/measure", label: "Measure" },
  { to: "/app/verify", label: "Verify" },
  { to: "/app/monitor", label: "Monitor" },
  { to: "/app/portfolio", label: "Portfolio" },
  { to: "/app/retirements", label: "Retirements" },
];

export function SiteNav() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest("[data-user-menu]")) setOpen(false);
    }
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    toast.success("Signed out");
    setMobileMenuOpen(false);
    navigate({ to: "/" });
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
        <Link to="/" className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
          <Sprout className="size-6 text-forest" />
          <span className="text-forest">Carbon<span className="text-sky">Maps</span></span>
        </Link>

        <div className="hidden gap-7 text-sm font-medium text-muted-foreground md:flex">
          {navLinks.map((l) => (
            <Link key={l.to} to={l.to} className="transition hover:text-forest" activeProps={{ className: "text-forest" }}>
              {l.label}
            </Link>
          ))}
          <Link
            to="/donate"
            className="inline-flex items-center gap-1 font-semibold text-forest transition hover:text-forest-deep"
            activeProps={{ className: "text-forest-deep" }}
          >
            <Heart className="size-4 fill-forest text-forest" /> Donate
          </Link>
          {user && authenticatedLinks.map((l) => (
            <Link key={l.to} to={l.to} className="transition hover:text-forest" activeProps={{ className: "text-forest" }}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            className="rounded-full p-2 text-muted-foreground transition hover:bg-naturebag md:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>

          {loading ? null : user ? (
            <div className="relative hidden md:block" data-user-menu>
              <button
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-deep"
              >
                <UserRound className="size-4" />
                <span className="max-w-[140px] truncate">{user.email}</span>
              </button>
              {open && (
                <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-lg">
                  <Link to="/app/measure" className="block px-4 py-2 text-sm hover:bg-naturebag">Measure Land</Link>
                  <Link to="/app/verifications" className="block px-4 py-2 text-sm hover:bg-naturebag">My Verifications</Link>
                  <Link to="/app/verify" className="block px-4 py-2 text-sm hover:bg-naturebag">Verification Queue</Link>
                  <Link to="/app/monitor" className="block px-4 py-2 text-sm hover:bg-naturebag">Project Monitoring</Link>
                  <Link to="/app/portfolio" className="block px-4 py-2 text-sm hover:bg-naturebag">My Portfolio</Link>
                  <Link to="/app/retirements" className="block px-4 py-2 text-sm hover:bg-naturebag">My Retirements</Link>
                  <button onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-naturebag">
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/auth" className="hidden rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-forest-deep md:inline-block">
              Sign in
            </Link>
          )}
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-white px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-muted-foreground">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileMenuOpen(false)}
                className="transition hover:text-forest"
                activeProps={{ className: "text-forest" }}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/donate"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1 font-semibold text-forest transition hover:text-forest-deep"
              activeProps={{ className: "text-forest-deep" }}
            >
              <Heart className="size-4 fill-forest text-forest" /> Donate
            </Link>
            {user ? (
              <>
                {authenticatedLinks.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="transition hover:text-forest"
                    activeProps={{ className: "text-forest" }}
                  >
                    {l.label}
                  </Link>
                ))}
                <button onClick={signOut} className="flex w-full items-center gap-2 py-1 text-left text-forest hover:text-forest-deep">
                  <LogOut className="size-4" /> Sign out
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileMenuOpen(false)} className="rounded-full bg-forest px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-forest-deep">
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white py-8">
      <div className="mx-auto max-w-7xl px-6 text-center text-sm text-muted-foreground">
        © 2026 CarbonMaps Protocol. Built for the hackathon · Real-time data from Lovable Cloud + NASA EONET + OpenWeather.
      </div>
    </footer>
  );
}
