import { Link, useLocation } from "wouter";
import {
  Home as HomeIcon,
  Compass,
  Plus,
  Bell,
  User as UserIcon,
} from "lucide-react";
import { useEffect } from "react";

const navItems = [
  { path: "/", label: "Home", icon: HomeIcon },
  { path: "/explore", label: "Explore", icon: Compass },
  { path: "/upload", label: "Upload", icon: Plus, primary: true },
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/profile", label: "Profile", icon: UserIcon },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="md:flex">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-zinc-900 md:p-4 md:sticky md:top-0 md:h-[100dvh]">
          <Link href="/">
            <div className="flex items-center gap-2 px-2 py-4 cursor-pointer">
              <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Nexo" className="h-7" />
            </div>
          </Link>
          <nav className="flex flex-col gap-1 mt-4">
            {navItems.map((item) => {
              const active =
                item.path === "/"
                  ? location === "/"
                  : location.startsWith(item.path);
              const Icon = item.icon;
              return (
                <Link key={item.path} href={item.path}>
                  <div
                    data-testid={`nav-${item.label.toLowerCase()}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      active
                        ? "bg-rose-500/10 text-rose-400"
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 pb-24 md:pb-0">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur border-t border-zinc-900"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center justify-around px-2 py-2">
          {navItems.map((item) => {
            const active =
              item.path === "/"
                ? location === "/"
                : location.startsWith(item.path);
            const Icon = item.icon;
            if (item.primary) {
              return (
                <Link key={item.path} href={item.path}>
                  <div
                    data-testid={`nav-mobile-${item.label.toLowerCase()}`}
                    className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-white shadow-lg shadow-rose-500/30 cursor-pointer -mt-4 active:scale-95 transition-transform"
                  >
                    <Icon className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                </Link>
              );
            }
            return (
              <Link key={item.path} href={item.path}>
                <div
                  data-testid={`nav-mobile-${item.label.toLowerCase()}`}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1.5 min-w-[56px] cursor-pointer transition-colors ${
                    active ? "text-rose-400" : "text-zinc-500"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
