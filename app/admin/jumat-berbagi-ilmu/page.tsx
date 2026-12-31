import { Alert } from "antd";
import AdminFridaySchedule from "@/components/admin/AdminFridaySchedule";
import { requireAdminPageAccess } from "@/lib/clerk-auth";
import { getAdminFridaySchedule } from "@/lib/friday-schedule-server";

export default async function AdminFridaySchedulePage() {
  await requireAdminPageAccess();
  const schedule = await getAdminFridaySchedule();

  if (!schedule) {
    return <Alert type="warning" showIcon title="Penyimpanan jadwal belum tersedia." />;
  }

  return <AdminFridaySchedule schedule={schedule} />;
}
