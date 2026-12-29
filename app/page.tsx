import { ArrowDownOutlined, ArrowRightOutlined, EnvironmentOutlined } from "@ant-design/icons";
import { Button } from "antd";
import Image from "next/image";
import "./home.css";
import RecentArticlesSection from "@/components/article/RecentArticlesSection";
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
        <header className="home-nav">
          <div className="home-brand">
            <div className="home-logo">
              <Image
                src={branding.logoUrl}
                alt={branding.logoAlt}
                fill
                sizes="40px"
                unoptimized
                className="object-contain"
              />
            </div>
            <span>{branding.appName}</span>
          </div>

          <nav className="home-nav-links" aria-label="Navigasi beranda">
            <a href="#peta">Peta</a>
            <a href="#kalender">Kalender</a>
            <a href="#artikel">Artikel</a>
          </nav>

          <div className="home-nav-actions">
            <ThemeModeToggle size="middle" className="home-theme-button" />
            <Button
              href={session.canAccessDashboard ? "/admin" : "/login"}
              type="primary"
              size="middle"
              className="home-login-button"
            >
              {session.canAccessDashboard
                ? publicHomeContent.toolbar.dashboardLabel
                : publicHomeContent.toolbar.loginLabel}
              <ArrowRightOutlined aria-hidden />
            </Button>
          </div>
        </header>

        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="home-hero-eyebrow">Direktori laboratorium kesehatan</p>
            <h1>{branding.publicHomeTitle.replace(/\s+([·•])\s+/g, "\u00a0$1 ")}</h1>
            <p className="home-hero-region">
              <EnvironmentOutlined aria-hidden />
              {branding.regionLabel}
            </p>
            <a href="#peta" className="home-hero-link">
              Jelajahi peta
              <ArrowDownOutlined aria-hidden />
            </a>
          </div>

          <dl className="home-metrics">
            <HomeMetric label="Total laboratorium" value={labs.length} featured />
            <HomeMetric label="Jawa Barat" value={jabarLabCount} />
            <HomeMetric label="DKI Jakarta" value={dkiLabCount} />
            <HomeMetric label="Banten" value={bantenLabCount} />
          </dl>
        </section>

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
