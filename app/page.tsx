import { EnvironmentOutlined } from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";
import "./home.css";
import RecentArticlesSection from "@/components/article/RecentArticlesSection";
import HomeBrandLogo from "@/components/home/HomeBrandLogo";
import HomeMapAgendaLayout from "@/components/home/HomeMapAgendaLayout";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";
import { formatDateKey, getCurrentIndonesiaYear } from "@/lib/activity-calendar";
import { getPublicHomeData } from "@/lib/public-home";
import { getAppBranding } from "@/lib/app-branding";
import { getCurrentClerkSession } from "@/lib/clerk-auth";
import { siteContent } from "@/lib/site-content";

function HomeMetric({
  label,
  value,
  featured = false,
}: {
  label: string;
  value: number;
  featured?: boolean;
}) {
  return (
    <div className={featured ? "home-metric home-metric-featured" : "home-metric"}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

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
      <div className="home-shell">
        <header className="home-panel home-header">
          <div className="home-header-top">
            <div className="home-brand">
              <HomeBrandLogo src={branding.logoUrl} alt={branding.logoAlt} />
              <div className="home-brand-copy">
                <div className="smartmaps-overline">{branding.appName}</div>
                <h1>{branding.publicHomeTitle.replace(/\s+([·•])\s+/g, "\u00a0$1 ")}</h1>
              </div>
            </div>
            <div className="home-nav-actions">
              <ThemeModeToggle size="middle" className="home-theme-button" />
              <Button
                href={session.canAccessDashboard ? "/admin" : "/login"}
                type="primary"
                className="home-login-button"
              >
                {session.canAccessDashboard
                  ? publicHomeContent.toolbar.dashboardLabel
                  : publicHomeContent.toolbar.loginLabel}
              </Button>
            </div>
          </div>

          <div className="home-header-bottom">
            <nav className="home-nav-links" aria-label="Navigasi beranda">
              <a href="#peta">Peta</a>
              <a href="#kalender">Kalender</a>
              <a href="#artikel">Artikel</a>
              <Link href="/organisasi" className="whitespace-nowrap">Struktur Organisasi</Link>
            </nav>
            <p className="home-region"><EnvironmentOutlined aria-hidden /> {branding.regionLabel}</p>
          </div>

          <dl className="home-metrics">
            <HomeMetric label="Total laboratorium" value={labs.length} featured />
            <HomeMetric label="Jawa Barat" value={jabarLabCount} />
            <HomeMetric label="DKI Jakarta" value={dkiLabCount} />
            <HomeMetric label="Banten" value={bantenLabCount} />
          </dl>
        </header>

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
