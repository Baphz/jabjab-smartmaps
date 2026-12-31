import AdminEventsManager, {
  type AdminEventArticleOption,
  type AdminEventRow,
} from "@/components/admin/AdminEventsManager";
import { formatDateKey } from "@/lib/activity-calendar";
import { getAdminContentScope, getAdminLabOptions } from "@/lib/admin-content";
import { requireDashboardPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

export default async function AdminEventsPage() {
  const session = await requireDashboardPageAccess();
  const where = getAdminContentScope(session);
  const [labs, dashboardEvents, dashboardArticles] = await Promise.all([
    getAdminLabOptions(session),
    prisma.labEvent.findMany({
      where,
      include: {
        lab: { select: { id: true, name: true } },
        relatedArticle: { select: { id: true, title: true, slug: true } },
      },
      orderBy: [{ startDate: "asc" }, { title: "asc" }],
    }),
    prisma.article.findMany({
      where,
      select: { id: true, title: true, slug: true, isGlobal: true, labId: true, lab: { select: { name: true } } },
      orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
    }),
  ]);

  const eventRows: AdminEventRow[] = dashboardEvents.map((event) => ({
    id: event.id,
    labId: event.lab?.id ?? null,
    labName: event.isGlobal ? "Agenda DPW" : event.lab?.name ?? null,
    isGlobal: event.isGlobal,
    title: event.title,
    description: event.description,
    locationName: event.locationName,
    locationAddress: event.locationAddress,
    addressDetail: event.addressDetail,
    provinceId: event.provinceId,
    provinceName: event.provinceName,
    cityId: event.cityId,
    cityName: event.cityName,
    cityType: event.cityType,
    districtId: event.districtId,
    districtName: event.districtName,
    villageId: event.villageId,
    villageName: event.villageName,
    villageType: event.villageType,
    latitude: event.latitude,
    longitude: event.longitude,
    startDate: formatDateKey(event.startDate),
    endDate: formatDateKey(event.endDate),
    timeLabel: event.timeLabel,
    isPublished: event.isPublished,
    relatedArticleId: event.relatedArticle?.id ?? null,
    relatedArticleTitle: event.relatedArticle?.title ?? null,
    relatedArticleSlug: event.relatedArticle?.slug ?? null,
    createdAt: event.createdAt.toISOString(),
  }));

  const eventArticleOptions: AdminEventArticleOption[] = dashboardArticles.map((article) => ({
    value: article.id,
    label: article.title,
    slug: article.slug,
    isGlobal: article.isGlobal,
    labId: article.labId,
    scopeLabel: article.isGlobal ? "DPW" : article.lab?.name ?? "Artikel Lab",
  }));

  return (
    <AdminEventsManager
      labs={labs}
      articles={eventArticleOptions}
      events={eventRows}
      canManageAllLabs={session.isAdmin}
      fixedLabId={session.isLabAdmin ? session.labId : null}
      fixedLabLabel={session.isLabAdmin ? session.labName : null}
    />
  );
}
