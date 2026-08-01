import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";
import { ChevronDown, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { cn, handleGlow } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

type NavItem = {
  to: string;
  label: string;
  children?: { to: string; label: string }[];
};

const nav: NavItem[] = [
  { to: "/", label: "Home" },
  { to: "/event", label: "What's New" },
  { to: "/about", label: "About" },
  { to: "/theme", label: "Problem Statements" },
  { to: "/timeline", label: "Timeline" },
  { 
    to: "/guidelines", 
    label: "Guidelines",
    children: [
      { to: "/faq", label: "FAQ" },
    ]
  },
  { to: "/prizes", label: "Awards" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dashboardRoute, setDashboardRoute] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadDashboardRoute(userId: string) {
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .in("role", ["admin", "evaluator"]);
      const roles = (roleRows ?? []).map((r) => r.role);
      if (roles.includes("admin")) return setDashboardRoute("/admin-applications");
      if (roles.includes("evaluator")) return setDashboardRoute("/evaluator");

      const { data: org } = await supabase
        .from("organizations")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();
      if (org) return setDashboardRoute("/dashboard");

      setDashboardRoute("/admin-applications");
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) loadDashboardRoute(u.id);
      else setDashboardRoute(null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) loadDashboardRoute(u.id);
      else setDashboardRoute(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-300",
        scrolled
          ? "border-border bg-background/95 shadow-[var(--shadow-subtle)] backdrop-blur-md"
          : "border-transparent bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60",
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between px-4 transition-[padding] duration-300 lg:px-8",
          scrolled ? "py-2" : "py-3",
        )}
      >
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/emblem.png"
            alt="Government of India"
            width={32}
            height={40}
            className="h-10 w-auto shrink-0 object-contain"
          />
          <img
            src="/images/niot/niot-logo.png"
            alt="NIOT"
            width={40}
            height={40}
            className="h-10 w-auto shrink-0 object-contain"
          />
          <img
            src="/logo.png"
            alt="Technothon 2026 — Innovation in Deep-Sea Mining Technologies"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain ml-2"
          />
          <div className="leading-tight hidden sm:block">
            <div className="text-sm font-semibold tracking-wide text-foreground">
              Technothon 2026
            </div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
              NIOT · Ministry of Earth Sciences
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <div key={n.to} className="group/navitem relative">
              <Link
                to={n.to}
                className="group relative rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-1"
                activeProps={{
                  className:
                    "group relative rounded-sm px-3 py-2 text-sm font-semibold text-primary bg-muted flex items-center gap-1",
                }}
                activeOptions={{ exact: n.to === "/" }}
              >
                <span className="whitespace-nowrap">{n.label}</span>
                {n.children && <ChevronDown className="h-3.5 w-3.5 opacity-60 transition-transform group-hover/navitem:rotate-180" />}
                <span className="absolute inset-x-3 -bottom-0.5 h-0.5 origin-left scale-x-0 rounded-full bg-accent transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </Link>
              
              {n.children && (
                <div className="absolute left-0 top-full hidden w-40 pt-1 group-hover/navitem:block animate-in fade-in slide-in-from-top-2">
                  <div className="rounded-md border border-border bg-background p-1.5 shadow-md">
                    {n.children.map((c) => (
                      <Link
                        key={c.to}
                        to={c.to}
                        className="block rounded-sm px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        activeProps={{
                          className: "block rounded-sm px-3 py-2 text-sm font-semibold bg-muted text-foreground transition-colors"
                        }}
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {user ? (
            <div className="ml-4 flex items-center gap-3">
              {dashboardRoute && (
                <Link
                  to={dashboardRoute}
                  className="inline-flex items-center gap-2 rounded-sm px-3 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-muted"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-sm border border-border px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="ml-2 inline-flex items-center rounded-sm border border-primary px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/10"
              >
                Login
              </Link>
              <Link
                to="/register"
                onMouseMove={handleGlow}
                className="btn-glow inline-flex items-center rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                Register
              </Link>
            </>
          )}
        </nav>

        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-border lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border lg:hidden">
          <div className="mx-auto grid max-w-7xl gap-1 px-4 py-3">
            {nav.map((n) => (
              <div key={n.to} className="flex flex-col">
                <Link
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="rounded-sm px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                >
                  {n.label}
                </Link>
                {n.children?.map((c) => (
                  <Link
                    key={c.to}
                    to={c.to}
                    onClick={() => setOpen(false)}
                    className="ml-4 rounded-sm px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {c.label}
                  </Link>
                ))}
              </div>
            ))}
            {user ? (
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                {dashboardRoute && (
                  <Link
                    to={dashboardRoute}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                  >
                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                  </Link>
                )}
                <button
                  onClick={() => {
                    handleLogout();
                    setOpen(false);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-semibold text-muted-foreground"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex items-center justify-center rounded-sm border border-primary px-4 py-2 text-sm font-semibold text-primary"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="mt-1 inline-flex items-center justify-center rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
