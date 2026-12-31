import { CalendarOutlined, ExperimentOutlined, FileTextOutlined, ScheduleOutlined } from "@ant-design/icons";
import { Alert, Button, Card } from "antd";
import ActivityCalendar from "@/components/activity/ActivityCalendar";
import UpcomingActivityList from "@/components/activity/UpcomingActivityList";
import { formatDateKey } from "@/lib/activity-calendar";
import { getActivitySources } from "@/lib/activity-server";
import { requireDashboardPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

function overlapsMonth(startDate: string, endDate: string, todayKey: string) {
  const start = `${todayKey.slice(0, 7)}-01`;
  const nextMonth = new Date(`${start}T00:00:00.000Z`);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  return startDate < formatDateKey(nextMonth) && endDate >= start;
}

export default async function AdminDashboardPage() {
  const session = await requireDashboardPageAccess();
  const isUnlinked = session.isLabAdmin && !session.labId;
  const [labsCount, activity, primaryLab] = await Promise.all([
    isUnlinked ? 0 : prisma.lab.count({ where: session.labId && !session.isAdmin ? { id: session.labId } : undefined }),
    isUnlinked ? { sources: [] } : getActivitySources({ labId: session.isAdmin ? undefined : session.labId }),
    session.isLabAdmin && session.labId
      ? prisma.lab.findUnique({ where: { id: session.labId }, select: { name: true, address: true } })
      : null,
  ]);
  const todayKey = formatDateKey(new Date());
  const monthly = activity.sources.filter(({ startDate, endDate }) => overlapsMonth(startDate, endDate, todayKey));
  const metrics = [
    { label: "Laboratorium", value: labsCount, icon: ExperimentOutlined, tone: "blue" },
    { label: "Agenda bulan ini", value: monthly.filter(({ kind }) => kind === "lab_event").length, icon: ScheduleOutlined, tone: "green" },
    { label: "Artikel", value: activity.sources.filter(({ kind }) => kind === "article").length, icon: FileTextOutlined, tone: "violet" },
    {
      label: session.isAdmin ? "Hari libur bulan ini" : "Agenda mendatang",
      value: session.isAdmin
        ? monthly.filter(({ kind }) => kind === "libur_nasional" || kind === "cuti_bersama").length
        : activity.sources.filter(({ kind, endDate }) => kind === "lab_event" && endDate >= todayKey).length,
      icon: CalendarOutlined,
      tone: "amber",
    },
  ];

  return (
    <>
      {isUnlinked ? (
        <Alert type="warning" showIcon title="Akun Labkesda belum ditautkan ke laboratorium." />
      ) : null}
      {primaryLab ? (
        <Card variant="borderless" className="smartmaps-admin-panel">
          <div className="admin-section-actions">
            <div className="min-w-0">
              <h2 className="smartmaps-admin-heading">{primaryLab.name}</h2>
              <p className="mt-1 text-sm text-slate-600">{primaryLab.address}</p>
            </div>
            <Button href="/admin/labs">Laboratorium Saya</Button>
          </div>
        </Card>
      ) : null}

      <dl className="admin-summary-metrics">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className={`liquid-glass admin-summary-metric admin-summary-metric-${tone}`}>
            <span aria-hidden className="admin-summary-metric-icon"><Icon /></span>
            <div>
              <dt>{label}</dt>
              <dd>{value.toLocaleString("id-ID")}</dd>
            </div>
          </div>
        ))}
      </dl>

      <div className="smartmaps-admin-overview">
        <Card variant="borderless" className="smartmaps-admin-panel">
          <ActivityCalendar
            items={activity.sources}
            title="Kalender"
            description=""
            todayKey={todayKey}
            compact
            hideSummary
            hideNote
          />
        </Card>
        <Card variant="borderless" className="smartmaps-admin-panel">
          <UpcomingActivityList
            items={activity.sources}
            title="Agenda mendatang"
            description=""
            todayKey={todayKey}
            compact
            limit={5}
          />
        </Card>
      </div>
    </>
  );
}
