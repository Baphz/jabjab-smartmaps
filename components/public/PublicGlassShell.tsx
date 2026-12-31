import type { ReactNode } from "react";
import HomeNavbar from "@/components/home/HomeNavbar";
import type { AppBranding } from "@/lib/app-branding";
import { siteContent } from "@/lib/site-content";
import "@/app/public-glass.css";

export default function PublicGlassShell({
  branding,
  canAccessDashboard,
  children,
}: {
  branding: AppBranding;
  canAccessDashboard: boolean;
  children: ReactNode;
}) {
  const { dashboardLabel, loginLabel } = siteContent.publicHome.toolbar;

  return (
    <div id="beranda" className="public-glass-page">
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
    </div>
  );
}
