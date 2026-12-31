import AdminHolidaysManager, { type AdminHolidayRow } from "@/components/admin/AdminHolidaysManager";
import { formatDateKey } from "@/lib/activity-calendar";
import { requireAdminPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

export default async function AdminHolidaysPage() {
  await requireAdminPageAccess();
  const holidays = await prisma.masterHoliday.findMany({ orderBy: [{ date: "asc" }, { name: "asc" }] });

  const holidayRows: AdminHolidayRow[] = holidays.map((holiday) => ({
    id: holiday.id,
    date: formatDateKey(holiday.date),
    name: holiday.name,
    type: holiday.type,
    source: holiday.source,
    isActive: holiday.isActive,
  }));

  return <AdminHolidaysManager holidays={holidayRows} />;
}
