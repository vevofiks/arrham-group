"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Award,
  Briefcase,
  ExternalLink,
  FolderTree,
  Handshake,
  Newspaper,
  Receipt,
  ShoppingBag,
  Tags,
  UserCircle,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

export const adminNavGroups = [
  {
    label: "Films Store",
    items: [
      { name: "Categories", href: "/admin/categories", icon: FolderTree },
      { name: "Products", href: "/admin/products", icon: ShoppingBag },
      { name: "Orders & Payments", href: "/admin/orders", icon: Receipt },
    ],
  },
  {
    label: "Website CMS",
    items: [
      { name: "News", href: "/admin/news", icon: Newspaper },
      { name: "Projects", href: "/admin/projects", icon: Briefcase },
      { name: "Brands", href: "/admin/brands", icon: Tags },
      { name: "Partners", href: "/admin/partners", icon: Handshake },
      { name: "Clients", href: "/admin/clients", icon: Users },
      { name: "Key Personnel", href: "/admin/key-personnel", icon: UserCircle },
      { name: "Certifications", href: "/admin/certifications", icon: Award },
    ],
  },
];

export function getAdminRouteTitle(pathname = "") {
  for (const group of adminNavGroups) {
    for (const item of group.items) {
      if (pathname.startsWith(item.href)) return item.name;
    }
  }
  return "Dashboard";
}

export function SidebarNavContent({ onNavigate }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-5">
        <Image
          src="/logo.png"
          alt="Arrham Group"
          width={32}
          height={32}
          className="h-8 w-8 object-contain shrink-0"
          priority
        />
        <div className="leading-tight">
          <p className="text-sm font-semibold tracking-tight text-foreground">Arrham Group</p>
          <p className="text-[11px] font-medium text-primary">Admin Console</p>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {adminNavGroups.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer shortcut */}
      <div className="mt-auto p-3">
        <Separator className="mb-3" />
        <Link
          href="/store"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
        >
          <span>Open Live Storefront</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:shrink-0 border-r border-sidebar-border bg-sidebar h-screen sticky top-0">
      <SidebarNavContent />
    </aside>
  );
}
