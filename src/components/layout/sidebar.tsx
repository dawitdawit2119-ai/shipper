"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Boxes,
  Upload,
  LayoutTemplate,
  Receipt,
  AlarmClock,
  Landmark,
  FolderArchive,
  ShieldAlert,
  Star,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";

export function Sidebar({
  className,
  onClose,
  collapsed = false,
}: {
  className?: string;
  onClose?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { t } = useTranslation("common");

  const navigation = [
    { name: t("navigation.dashboard"), href: "/dashboard", icon: LayoutDashboard },
    {
      name: t("navigation.documents"),
      href: "/dashboard/organazation/documents",
      icon: Upload,
    },
    { name: t("navigation.my_shipments"), href: "/dashboard/shipments", icon: Package },
    { name: t("navigation.templates"), href: "/dashboard/shipments/templates", icon: LayoutTemplate },
    { name: t("navigation.containers"), href: "/dashboard/containers", icon: Boxes },
    { name: t("navigation.finance"), href: "/dashboard/finance", icon: Receipt },
    { name: t("navigation.demurrage"), href: "/dashboard/operations/demurrage", icon: AlarmClock },
    { name: t("navigation.customs"), href: "/dashboard/operations/customs", icon: Landmark },
    { name: t("navigation.document_vault"), href: "/dashboard/operations/documents", icon: FolderArchive },
    { name: t("navigation.claims"), href: "/dashboard/claims", icon: ShieldAlert },
    { name: t("navigation.ratings"), href: "/dashboard/ratings", icon: Star },
    { name: t("navigation.settings"), href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-sidebar text-sidebar-foreground transition-all duration-300",
        collapsed ? "w-20" : "w-full",
        className,
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border px-6 transition-all duration-300",
          collapsed && "px-4 justify-center",
        )}
      >
        <div className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://www.wetruck.ai/images/logo.png"
            alt="WeTruck"
            className={cn(
              "h-8 w-auto transition-all",
              collapsed ? "scale-90" : "",
            )}
          />
        </div>
      </div>

      {/* Navigation */}
      <nav
        className={cn(
          "flex-1 space-y-1 px-4 py-6 mt-4 overflow-y-auto transition-all duration-300",
          collapsed && "px-2",
        )}
      >
        {navigation.map((item) => {
          // Check if this is an exact match
          const isExactMatch = pathname === item.href;

          // Check if pathname starts with this href (for child routes)
          const isChildRoute = pathname.startsWith(`${item.href}/`);

          // Find if there's a more specific route that also matches
          // (a route with a longer href that starts with this item's href)
          const hasMoreSpecificMatch = navigation.some(
            (otherItem) =>
              otherItem.href !== item.href &&
              otherItem.href.length > item.href.length &&
              otherItem.href.startsWith(item.href) &&
              (pathname.startsWith(`${otherItem.href}/`) ||
                pathname === otherItem.href),
          );

          const isActive =
            isExactMatch || (isChildRoute && !hasMoreSpecificMatch);

          const linkContent = (
            <>
              <item.icon
                className={cn(
                  "h-5 w-5 shrink-0 transition-colors",
                  collapsed ? "" : "mr-3",
                  isActive
                    ? "text-sidebar-primary"
                    : "text-sidebar-foreground/40 group-hover:text-sidebar-foreground",
                )}
                aria-hidden="true"
              />
              {!collapsed && (
                <span className="truncate animate-in fade-in duration-300 px-1">
                  {item.name}
                </span>
              )}
            </>
          );

          const link = (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={cn(
                "group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                collapsed && "justify-center px-2",
              )}
            >
              {linkContent}
            </Link>
          );

          return collapsed ? (
            <Tooltip key={item.name}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={4}
                className="bg-primary text-primary-foreground"
                arrowClassName="bg-primary fill-primary"
              >
                {item.name}
              </TooltipContent>
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>
    </div>
  );
}
