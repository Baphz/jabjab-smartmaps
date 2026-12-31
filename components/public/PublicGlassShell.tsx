import type { ReactNode } from "react";
import HomeNavbar from "@/components/home/HomeNavbar";
import type { AppBranding } from "@/lib/app-branding";
import { siteContent } from "@/lib/site-content";
import "@/app/public-glass.css";

export default function PublicGlassShell({
  branding,
  canAccessDashboard,
  className,
  children,
}: {
  branding: AppBranding;
  canAccessDashboard: boolean;
  className: string;
  children: ReactNode;
}) {
  const { dashboardLabel, loginLabel } = siteContent.publicHome.toolbar;

  return (
    <main id="beranda" className={`public-glass-page ${className}`}>
      <div className="public-glass-aurora" aria-hidden />
      <HomeNavbar
        appName={branding.appName}
        shortName={branding.shortName}
        logoUrl={branding.logoUrl}
        logoAlt={branding.logoAlt}
        portalHref={canAccessDashboard ? "/admin" : "/login"}
        portalLabel={canAccessDashboard ? dashboardLabel : loginLabel}
      />
      {children}
    </main>
  );
}
