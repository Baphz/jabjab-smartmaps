import AdminAppSettingsManager from "@/components/admin/AdminAppSettingsManager";
import { getAppBranding } from "@/lib/app-branding";
import { requireAdminPageAccess } from "@/lib/clerk-auth";

export default async function AdminSettingsPage() {
  await requireAdminPageAccess();
  return <AdminAppSettingsManager branding={await getAppBranding()} />;
}
