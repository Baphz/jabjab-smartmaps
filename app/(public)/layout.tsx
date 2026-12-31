import type { ReactNode } from "react";
import PublicGlassShell from "@/components/public/PublicGlassShell";
import { getAppBranding } from "@/lib/app-branding";
import { getCurrentClerkSession } from "@/lib/clerk-auth";

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const [branding, session] = await Promise.all([getAppBranding(), getCurrentClerkSession()]);

  return (
    <PublicGlassShell branding={branding} canAccessDashboard={session.canAccessDashboard}>
      {children}
    </PublicGlassShell>
  );
}
