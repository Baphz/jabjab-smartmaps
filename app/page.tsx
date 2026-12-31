import "./home.css";
import RecentArticlesSection from "@/components/article/RecentArticlesSection";
import PublicGlassShell from "@/components/public/PublicGlassShell";
import FridaySchedule from "@/components/home/FridaySchedule";
import { getPublishedFridaySchedule } from "@/lib/friday-schedule-server";
import HomeMapAgendaLayout from "@/components/home/HomeMapAgendaLayout";
import { formatDateKey, getCurrentIndonesiaYear } from "@/lib/activity-calendar";
import { getPublicHomeData } from "@/lib/public-home";
import { getAppBranding } from "@/lib/app-branding";
import { getCurrentClerkSession } from "@/lib/clerk-auth";

export default async function HomePage() {
  const year = getCurrentIndonesiaYear();
  const todayKey = formatDateKey(new Date());
  const [branding, session, { labs, items, recentArticles }, fridaySchedule] = await Promise.all([
    getAppBranding(),
    getCurrentClerkSession(),
    getPublicHomeData(year),
    getPublishedFridaySchedule(todayKey),
  ]);

  return (
    <PublicGlassShell branding={branding} canAccessDashboard={session.canAccessDashboard} className="smartmaps-home">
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

        <FridaySchedule items={fridaySchedule} todayKey={todayKey} />

        <footer className="liquid-glass home-footer">
          <span>© {year} {branding.organizationName}.</span>
          <span>{branding.footerTagline}</span>
        </footer>
      </div>
    </PublicGlassShell>
  );
}
