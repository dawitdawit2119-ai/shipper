"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  LogOut,
  Upload,
  Lock,
  Boxes,
  PanelLeftClose,
  PanelLeftOpen,
  MonitorSmartphone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Sidebar } from "@/components/layout/sidebar";
import { PasswordResetDialog } from "@/components/profile/password-reset-dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { useOnboardingMe } from "@/app/modules/onboarding/server/hooks/use-onboarding";
import { OnboardingBanner } from "@/app/modules/onboarding/ui/components/onboarding-banner";
import type { OnboardingStatus } from "@/app/modules/onboarding/server/types/onboarding.types";

/** Pages usable while the organization is still in KYC review. */
const PRE_APPROVAL_PATHS = ["/onboarding", "/dashboard/organazation/documents"];

function isPreApprovalPath(pathname: string): boolean {
  return PRE_APPROVAL_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const navigation = [
  {
    nameKey: "common:navigation.dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    labelKey: "common:navigation.dashboard",
  },
  {
    nameKey: "common:navigation.my_shipments",
    href: "/dashboard/shipments",
    icon: Package,
    labelKey: "common:navigation.shipments",
  },
  {
    nameKey: "common:navigation.documents",
    href: "/dashboard/organazation/documents",
    icon: Upload,
    labelKey: "common:navigation.documents",
  },
  {
    nameKey: "common:navigation.containers",
    href: "/dashboard/containers",
    icon: Boxes,
    labelKey: "common:navigation.containers",
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation(["common", "onboarding"]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [logoutAll, setLogoutAll] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const router = useRouter();

  const onboarding = useOnboardingMe();
  const onboardingStatus: OnboardingStatus =
    onboarding.data?.status ??
    (user?.organizationApproved === false
      ? (user.onboardingStatus ?? "documents_required")
      : "approved");
  const organizationApproved = onboardingStatus === "approved";
  const isOrgOwner = !!onboarding.data?.is_owner;

  // Business pages answer 403 ORGANIZATION_PENDING_APPROVAL until CS approves
  useEffect(() => {
    if (!organizationApproved && !isPreApprovalPath(pathname)) {
      router.replace("/onboarding");
    }
  }, [organizationApproved, pathname, router]);

  const handleLogoutClick = (all = false) => {
    setLogoutAll(all);
    setShowLogoutDialog(true);
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout(logoutAll);
    } finally {
      setLoggingOut(false);
      setShowLogoutDialog(false);
      router.push("/sign-in");
    }
  };

  return (
    <ProtectedRoute>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <div className="flex min-h-screen bg-background flex-col lg:flex-row">
          {/* Mobile sidebar overlay & drawer */}
          <div
            className={cn(
              "fixed inset-0 z-50 lg:hidden transition-all duration-300",
              sidebarOpen ? "visible" : "invisible",
            )}
          >
            <div
              className={cn(
                "fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
                sidebarOpen ? "opacity-100" : "opacity-0",
              )}
              onClick={() => setSidebarOpen(false)}
            />
            <div
              className={cn(
                "fixed inset-y-0 left-0 w-[280px] sm:w-80 bg-sidebar shadow-2xl transform transition-transform duration-300 ease-in-out z-50",
                sidebarOpen ? "translate-x-0" : "-translate-x-full",
              )}
            >
              <Sidebar onClose={() => setSidebarOpen(false)} />
            </div>
          </div>

          {/* Static sidebar for desktop */}
          <aside
            className={cn(
              "hidden lg:fixed lg:inset-y-0 lg:flex lg:flex-col border-r bg-sidebar transition-all duration-300 z-50",
              isSidebarCollapsed ? "lg:w-20" : "lg:w-72",
            )}
          >
            <Sidebar collapsed={isSidebarCollapsed} />
          </aside>

          <div
            className={cn(
              "flex flex-1 flex-col transition-all duration-300",
              isSidebarCollapsed ? "lg:pl-20" : "lg:pl-72",
            )}
          >
            <header className="sticky top-0 z-40 shrink-0 border-b border-border bg-background/95 shadow-sm backdrop-blur supports-backdrop-filter:bg-background/60">
              <div className="flex h-16 items-center gap-x-4 px-4 sm:gap-x-6 sm:px-6 lg:px-8">
                <button
                  type="button"
                  className="hidden lg:flex -ml-2 p-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-lg transition-all"
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                >
                  {isSidebarCollapsed ? (
                    <PanelLeftOpen className="h-5 w-5" />
                  ) : (
                    <PanelLeftClose className="h-5 w-5" />
                  )}
                  <span className="sr-only">{t("toggle_sidebar")}</span>
                </button>

                <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
                  <div className="flex items-center flex-1 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="https://www.wetruck.ai/images/logo.png"
                      alt="WeTruck"
                      className="h-7 w-auto lg:hidden"
                    />
                  </div>
                  <div className="flex items-center gap-x-3 sm:gap-x-6">
                    <LanguageSwitcher />
                    <ModeToggle />

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="flex items-center gap-x-2 text-sm font-medium hover:text-primary transition-colors outline-none cursor-pointer group p-1 sm:p-1.5 rounded-full sm:rounded-lg hover:bg-accent/50">
                          <div className="h-8 w-8 shrink-0 rounded-full bg-primary flex items-center justify-center text-white font-bold uppercase text-xs shadow-sm ring-2 ring-background group-hover:ring-accent transition-all">
                            {user?.name?.[0] || "S"}
                          </div>
                          <span className="hidden sm:inline-flex max-w-[100px] truncate">
                            {user?.name?.split(" ")[0] ||
                              t("user_menu.shipper")}
                          </span>
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-64 p-2 shadow-xl border-border/50"
                      >
                        <DropdownMenuLabel className="font-normal px-2 pb-2">
                          <div className="flex flex-col space-y-1">
                            <p className="text-sm font-bold leading-none">
                              {user?.name || t("user_menu.shipper_admin")}
                            </p>
                            <p className="text-xs leading-none text-muted-foreground italic">
                              {user?.email || "admin@shipper.com"}
                            </p>
                          </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="-mx-2" />
                        <DropdownMenuItem
                          className="cursor-pointer rounded-md py-2 px-3"
                          onClick={() => setPasswordDialogOpen(true)}
                        >
                          <Lock className="mr-3 h-4 w-4 text-muted-foreground" />
                          <span>{t("user_menu.change_password")}</span>
                        </DropdownMenuItem>
                        {!organizationApproved && (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-md py-2 px-3"
                            onClick={() => router.push("/onboarding")}
                          >
                            <ShieldCheck className="mr-3 h-4 w-4 text-muted-foreground" />
                            <span>{t("onboarding:menu.onboarding_status")}</span>
                          </DropdownMenuItem>
                        )}
                        {organizationApproved && isOrgOwner && (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-md py-2 px-3"
                            onClick={() => router.push("/onboarding/team")}
                          >
                            <Users className="mr-3 h-4 w-4 text-muted-foreground" />
                            <span>{t("onboarding:menu.team")}</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator className="-mx-2" />
                        <DropdownMenuItem
                          onClick={() => handleLogoutClick(true)}
                          className="cursor-pointer rounded-md py-2 px-3"
                        >
                          <MonitorSmartphone className="mr-3 h-4 w-4 text-muted-foreground" />
                          <span>{t("onboarding:menu.sign_out_all")}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleLogoutClick(false)}
                          className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer rounded-md py-2 px-3 font-medium"
                        >
                          <LogOut className="mr-3 h-4 w-4" />
                          <span>{t("user_menu.sign_out")}</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>
            </header>

            {!organizationApproved && (
              <OnboardingBanner status={onboardingStatus} />
            )}

            <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    {logoutAll
                      ? t("onboarding:menu.sign_out_all_title")
                      : t("logout_dialog.title")}
                  </DialogTitle>
                  <DialogDescription>
                    {logoutAll
                      ? t("onboarding:menu.sign_out_all_message")
                      : t("logout_dialog.message")}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowLogoutDialog(false)}
                  >
                    {t("logout_dialog.stay")}
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={confirmLogout}
                    disabled={loggingOut}
                  >
                    {logoutAll
                      ? t("onboarding:menu.sign_out_all")
                      : t("logout_dialog.sign_out")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <PasswordResetDialog
              open={passwordDialogOpen}
              onOpenChange={setPasswordDialogOpen}
            />

            <main className="flex-1 min-h-0 overflow-auto px-4 py-6 sm:px-6 lg:px-8 bg-background/50 mb-16 lg:mb-0">
              <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-2 duration-500">
                {children}
              </div>
            </main>

            {/* Mobile Bottom Navigation - Enhanced for Mobile First */}
            <nav className="fixed bottom-0 left-0 right-0 z-40 bg-background/90 border-t border-border backdrop-blur-xl lg:hidden shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
              <div className="flex justify-around items-center h-16 px-2 max-w-md mx-auto">
                {navigation.map((item) => {
                  const isExactMatch = pathname === item.href;
                  const isChildRoute = pathname.startsWith(`${item.href}/`);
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
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all relative",
                        isActive
                          ? "text-primary scale-110"
                          : "text-muted-foreground hover:text-foreground opacity-60",
                      )}
                    >
                      {isActive && (
                        <span className="absolute -top-px left-1/2 -translate-x-1/2 w-10 h-1 bg-primary rounded-full animate-in fade-in slide-in-from-top-1 duration-300" />
                      )}
                      <item.icon
                        className={cn(
                          "h-6 w-6",
                          isActive ? "stroke-[2.5px]" : "stroke-[2px]",
                        )}
                      />
                      <span
                        className={cn(
                          "text-[10px] font-bold leading-none tracking-tight transition-all",
                          isActive ? "opacity-100" : "opacity-70",
                        )}
                      >
                        {t(item.labelKey)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>
      </ThemeProvider>
    </ProtectedRoute>
  );
}
