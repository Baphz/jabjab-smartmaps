import "./home.css";
import RecentArticlesSection from "@/components/article/RecentArticlesSection";
import HomeLanding from "@/components/home/HomeLanding";
import HomeMapAgendaLayout from "@/components/home/HomeMapAgendaLayout";
import { formatDateKey, getCurrentIndonesiaYear } from "@/lib/activity-calendar";
import { getPublicHomeData } from "@/lib/public-home";
import { getAppBranding } from "@/lib/app-branding";
import { getCurrentClerkSession } from "@/lib/clerk-auth";
import { siteContent } from "@/lib/site-content";

function matchesProvinceName(value: string | null | undefined, keyword: string) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .includes(keyword.toLowerCase());
}

export default async function HomePage() {
  const year = getCurrentIndonesiaYear();
  const [branding, session, { labs, items, recentArticles }] = await Promise.all([
    getAppBranding(),
    getCurrentClerkSession(),
    getPublicHomeData(year),
  ]);
  const todayKey = formatDateKey(new Date());
  const bantenLabCount = labs.filter((lab) =>
    matchesProvinceName(lab.provinceName, "banten")
  ).length;
  const dkiLabCount = labs.filter((lab) =>
    matchesProvinceName(lab.provinceName, "dki")
  ).length;
  const jabarLabCount = labs.filter((lab) =>
    matchesProvinceName(lab.provinceName, "jawa barat")
  ).length;
  const publicHomeContent = siteContent.publicHome;

  return (
    <main className="smartmaps-home min-h-screen">
      <HomeLanding
        appName={branding.appName}
        shortName={branding.shortName}
        title={branding.publicHomeTitle}
        regionLabel={branding.regionLabel}
        logoUrl={branding.logoUrl}
        logoAlt={branding.logoAlt}
        portalHref={session.canAccessDashboard ? "/admin" : "/login"}
        portalLabel={session.canAccessDashboard
          ? publicHomeContent.toolbar.dashboardLabel
          : publicHomeContent.toolbar.loginLabel}
        coverage={[
          { label: "Semua", count: labs.length },
          { label: "Jawa Barat", count: jabarLabCount },
          { label: "DKI Jakarta", count: dkiLabCount },
          { label: "Banten", count: bantenLabCount },
        ]}
      />
      <div className="home-shell">
        <HomeMapAgendaLayout
          labs={labs}
          items={items}
          todayKey={todayKey}
          mapTitle={branding.publicMapTitle}
          articlesSlot={
            <RecentArticlesSection
              compact
              articles={recentArticles.map((article) => ({
                id: article.id,
                slug: article.slug,
                title: article.title,
                excerpt: article.excerpt,
                coverImageUrl: article.coverImageUrl,
                publishedAt: article.publishedAt,
                isGlobal: article.isGlobal,
                labName: article.lab?.name ?? null,
                provinceName: article.lab?.provinceName ?? null,
                cityName: article.lab?.cityName ?? null,
                cityType: article.lab?.cityType ?? null,
                districtName: article.lab?.districtName ?? null,
                villageName: article.lab?.villageName ?? null,
                villageType: article.lab?.villageType ?? null,
              }))}
            />
          }
        />

        <footer className="home-footer">
          <span>© {year} {branding.organizationName}.</span>
          <span>{branding.footerTagline}</span>
        </footer>
      </div>
    </main>
  );
}
