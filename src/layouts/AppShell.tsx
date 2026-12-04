import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpenCheck,
  BotMessageSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Store,
  Users,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { getInitials } from "@/lib/formatters";
import { useLedgerProposals, useShopProfile } from "@/hooks/useKhataData";

interface AppShellProps {
  userEmail: string;
  onSignOut: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    to: "/",
    label: "Dashboard",
    description: "Overview & udhaar",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/agent",
    label: "Khata Agent",
    description: "AI entry & approvals",
    icon: BotMessageSquare,
    end: false,
  },
  {
    to: "/customers",
    label: "Customers",
    description: "Accounts & balances",
    icon: Users,
    end: false,
  },
  {
    to: "/settings",
    label: "Settings",
    description: "Shop profile & details",
    icon: Settings,
    end: false,
  },
];

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Shop Overview",
    subtitle: "Track outstanding udhaar, recoveries, and recent hisab-kitab.",
  },
  "/agent": {
    title: "Khata Agent",
    subtitle:
      "Type transactions naturally, review AI proposals, and approve to record.",
  },
  "/customers": {
    title: "Customer Directory",
    subtitle:
      "Manage active and archived customers and inspect their balances.",
  },
  "/settings": {
    title: "Shop Settings",
    subtitle: "Manage your shop profile and business information.",
  },
};

export default function AppShell({
  userEmail,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { data: shop } = useShopProfile();
  const { data: proposals } = useLedgerProposals();
  const pendingCount = (proposals ?? []).filter(
    (p) => p.status === "pending",
  ).length;

  const pageMeta = PAGE_TITLES[location.pathname] ?? PAGE_TITLES["/"];

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card">
      <div className="space-y-5 p-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-1 pt-1">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <BookOpenCheck className="size-5" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight">Khata Agent</p>
            <p className="text-[11px] text-muted-foreground">Digital Ledger</p>
          </div>
        </div>

        {/* Shop profile card */}
        <div className="rounded-xl border border-border bg-surface-container-low p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
              <Store className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-on-surface">
                {shop?.name || "My Shop Khata"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {shop?.owner_name || userEmail}
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Navigation */}
        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors duration-150",
                    isActive
                      ? "bg-surface-container-low font-semibold text-primary"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
                  )
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="size-4 shrink-0" />
                  <div>
                    <div className="leading-none">{item.label}</div>
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      {item.description}
                    </div>
                  </div>
                </div>

                {item.to === "/agent" && pendingCount > 0 && (
                  <Badge
                    variant="warning"
                    className="ml-2 px-1.5 py-0 text-[11px]"
                  >
                    {pendingCount}
                  </Badge>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div>
        <Separator />
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-2 rounded-lg bg-emerald-50/80 px-2.5 py-2 text-[11px] font-medium text-emerald-800">
            <ShieldCheck className="size-3.5 shrink-0 text-emerald-700" />
            <span>JWT + RLS Protected Ledger</span>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar className="size-8">
                <AvatarFallback>
                  {getInitials(shop?.owner_name || userEmail)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium">{userEmail}</p>
                <p className="text-[11px] text-muted-foreground">Shop Owner</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleSignOut}
              disabled={signingOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="size-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r bg-card lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sheet drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent onClose={() => setMobileOpen(false)}>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="outline"
                size="icon-sm"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
              >
                <Menu className="size-4" />
              </Button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">
                  {pageMeta.title}
                </h1>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">
                  {pageMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {location.pathname !== "/agent" && (
                <Button size="sm" onClick={() => navigate("/agent")}>
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">New Khata Entry</span>
                  <span className="sm:hidden">New Entry</span>
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                className="hidden sm:inline-flex"
              >
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
