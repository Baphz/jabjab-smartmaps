import type { ReactNode } from "react";
import AdminWorkspaceShell from "@/components/admin/AdminWorkspaceShell";
import { getAppBranding } from "@/lib/app-branding";
import { requireDashboardPageAccess } from "@/lib/clerk-auth";
import "@/app/public-glass.css";
import "./admin.css";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireDashboardPageAccess();
  const branding = await getAppBranding();

  return (
    <AdminWorkspaceShell
      isAdmin={session.isAdmin}
      hasLab={Boolean(session.labId)}
      labName={session.labName}
      appName={branding.appName}
      logoUrl={branding.logoUrl}
      logoAlt={branding.logoAlt}
    >
      {children}
    </AdminWorkspaceShell>
  );
}
