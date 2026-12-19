import { useState } from "react";
import type { ReactNode } from "react";
import {
  FilePlus2,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  Settings2,
  Shield,
  X,
} from "lucide-react";
import type { NavigationRoute } from "@/types/invoice";

interface NavItem {
  id: NavigationRoute;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    description: "KPIs, recent invoices & risk mix",
    icon: LayoutDashboard,
  },
  {
    id: "submit-invoice",
    label: "Submit Invoice",
    description: "Intake form & field validation",
    icon: FilePlus2,
  },
  {
    id: "invoice-register",
    label: "Invoice Register",
    description: "Filterable sample invoice ledger",
    icon: FileSpreadsheet,
  },
  {
    id: "admin-dashboard",
    label: "Admin Dashboard",
    description: "Policy & threshold controls",
    icon: Settings2,
  },
];

interface AppShellProps {
  activeRoute: NavigationRoute;
  onNavigate: (route: NavigationRoute) => void;
  children: ReactNode;
}

export function AppShell({ activeRoute, onNavigate, children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeRoute) ?? NAV_ITEMS[0];

  const handleSelectRoute = (route: NavigationRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  const renderNavLinks = () => (
    <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
      <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
        Workspace
      </p>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = item.id === activeRoute;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectRoute(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              isActive
                ? "bg-slate-800 text-white shadow-xs"
                : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive
                  ? "text-indigo-400"
                  : "text-slate-400 group-hover:text-slate-200"
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-slate-900 text-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-tight text-white">
              FinGuard AI
            </div>
            <div className="truncate text-[11px] text-slate-400">
              Invoice Risk &amp; Approval
            </div>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-200">
                Stage 3 Build
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                DB + Rules + AI
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              PostgreSQL, deterministic rules &amp; on-demand advisory AI
              active.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold">FinGuard AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks()}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                {currentNav.label}
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                FinGuard AI — Intelligent Invoice Risk &amp; Approval System
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              <span>Live DB &amp; Rules</span>
            </span>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
