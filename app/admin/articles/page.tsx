import AdminArticlesManager, { type AdminArticleRow } from "@/components/admin/AdminArticlesManager";
import { formatDateKey } from "@/lib/activity-calendar";
import { getAdminContentScope, getAdminLabOptions } from "@/lib/admin-content";
import { requireDashboardPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

export default async function AdminArticlesPage() {
  const session = await requireDashboardPageAccess();
  const [labs, dashboardArticles] = await Promise.all([
    getAdminLabOptions(session),
    prisma.article.findMany({
      where: getAdminContentScope(session),
      include: { lab: { select: { id: true, name: true } } },
      orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
    }),
  ]);

  const articleRows: AdminArticleRow[] = dashboardArticles.map((article) => ({
    id: article.id,
    labId: article.lab?.id ?? null,
    labName: article.isGlobal ? "Artikel DPW" : article.lab?.name ?? null,
    isGlobal: article.isGlobal,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    contentHtml: article.contentHtml,
    coverImageUrl: article.coverImageUrl,
    isPublished: article.isPublished,
    publishedAt: formatDateKey(article.publishedAt),
    createdAt: article.createdAt.toISOString(),
  }));

  return (
    <AdminArticlesManager
      labs={labs}
      articles={articleRows}
      canManageAllLabs={session.isAdmin}
      fixedLabId={session.isLabAdmin ? session.labId : null}
      fixedLabLabel={session.isLabAdmin ? session.labName : null}
    />
  );
}
