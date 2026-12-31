import "./home.css";
import RecentArticlesSection from "@/components/article/RecentArticlesSection";
import HomeNavbar from "@/components/home/HomeNavbar";
import HomeMapAgendaLayout from "@/components/home/HomeMapAgendaLayout";
import { formatDateKey, getCurrentIndonesiaYear } from "@/lib/activity-calendar";
import { getPublicHomeData } from "@/lib/public-home";
import { getAppBranding } from "@/lib/app-branding";
import { getCurrentClerkSession } from "@/lib/clerk-auth";
import { siteContent } from "@/lib/site-content";

export default async function HomePage() {
  const year = getCurrentIndonesiaYear();
  const [branding, session, { labs, items, recentArticles }] = await Promise.all([
    getAppBranding(),
    getCurrentClerkSession(),
    getPublicHomeData(year),
  ]);
  const todayKey = formatDateKey(new Date());
  const publicHomeContent = siteContent.publicHome;

  return (
    <main id="beranda" className="smartmaps-home min-h-screen">
      <HomeNavbar
        appName={branding.appName}
        shortName={branding.shortName}
        logoUrl={branding.logoUrl}
        logoAlt={branding.logoAlt}
        portalHref={session.canAccessDashboard ? "/admin" : "/login"}
        portalLabel={session.canAccessDashboard
          ? publicHomeContent.toolbar.dashboardLabel
          : publicHomeContent.toolbar.loginLabel}
      />
      <div className="home-shell">
        <HomeMapAgendaLayout
          labs={labs}
          items={items}
          todayKey={todayKey}
          mapTitle={branding.publicMapTitle}
          regionLabel={branding.regionLabel}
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
