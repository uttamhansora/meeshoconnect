"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  CircleDollarSign,
  FileSpreadsheet,
  LayoutDashboard,
  PackageSearch,
  RotateCcw,
  LogOut,
  Stamp,
  Upload,
  Wallet,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/upload", label: "Upload files", icon: Upload },
  { href: "/labels", label: "Thank-you labels", icon: Stamp },
  { href: "/orders", label: "Order P&L", icon: PackageSearch },
  { href: "/products", label: "Product P&L", icon: Boxes },
  { href: "/costs", label: "SKU costs", icon: CircleDollarSign },
  { href: "/returns", label: "Returns & RTO", icon: RotateCcw },
  { href: "/ads", label: "Ads & extras", icon: Wallet },
  { href: "/reports", label: "Profit report", icon: FileSpreadsheet },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  if (pathname === "/login") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-line bg-[#201914] text-[#f7efe4] lg:min-h-screen lg:border-b-0 lg:border-r lg:border-[#3a2f27]">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-rose text-white">
            <BarChart3 size={20} />
          </div>
          <div>
            <div className="font-display text-xl leading-none">MeeshoConnect</div>
            <div className="mt-1 text-xs text-[#d8c7b4]">Seller profit desk</div>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-3 pb-4 lg:block lg:space-y-1 lg:overflow-visible">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-max items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
                  active ? "bg-white/12 text-white" : "text-[#d8c7b4] hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={logout}
            className="flex min-w-max items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-[#d8c7b4] hover:bg-white/8 hover:text-white lg:hidden"
          >
            <LogOut size={16} />
            Logout
          </button>
        </nav>
        <div className="hidden px-3 pb-5 lg:block">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm text-[#d8c7b4] hover:bg-white/8 hover:text-white"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </aside>
      <main className="px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
    </div>
  );
}
