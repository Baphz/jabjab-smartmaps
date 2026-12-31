import { ArrowRightOutlined, ReadOutlined } from "@ant-design/icons";
import Link from "next/link";
import { Button, Empty } from "antd";
import Image from "next/image";
import ArticleOriginMeta from "@/components/article/ArticleOriginMeta";
import { formatDateTimeInIndonesia } from "@/lib/activity-calendar";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";
import { type LabCityTypeValue, type LabVillageTypeValue } from "@/lib/lab-address";
import { siteContent } from "@/lib/site-content";

type ArticleCardItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  publishedAt: Date | string;
  isGlobal: boolean;
  labName: string | null;
  provinceName: string | null;
  cityName: string | null;
  cityType: LabCityTypeValue | null;
  districtName: string | null;
  villageName: string | null;
  villageType: LabVillageTypeValue | null;
};

function formatPublishedDate(value: Date | string) {
  return formatDateTimeInIndonesia(value, {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function ArticleCover({
  title,
  coverImageUrl,
  compact = false,
}: {
  title: string;
  coverImageUrl: string | null;
  compact?: boolean;
}) {
  const resolved = coverImageUrl ? resolveStoredPhotoUrl(coverImageUrl) : "";

  if (!resolved) {
    if (compact) {
      return (
        <div className="home-article-cover home-article-placeholder" aria-hidden>
          <ReadOutlined />
        </div>
      );
    }

    return (
      <div
        className="flex aspect-video items-center justify-center rounded-[18px] border border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400"
      >
        {siteContent.publicHome.articles.fallbackCoverLabel}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden border border-slate-200 ${
        compact ? "home-article-cover" : "aspect-video rounded-[18px]"
      }`}
    >
      <Image
        src={resolved}
        alt={title}
        fill
        sizes={compact ? "88px" : "(min-width: 1280px) 240px, 100vw"}
        className="object-cover"
        unoptimized
      />
    </div>
  );
}

export default function RecentArticlesSection({
  articles,
  compact = false,
}: {
  articles: ArticleCardItem[];
  compact?: boolean;
}) {
  const sectionClass = compact
    ? "liquid-glass home-panel home-articles"
    : "rounded-3xl border border-sky-200 bg-sky-50/82 px-4 py-4 shadow-[0_18px_40px_rgba(15,23,42,0.05)] lg:px-5";
  const headerTitleClass = compact
    ? "home-section-title"
    : "smartmaps-title-section mt-1";
  const headerWrapClass = compact
    ? "home-articles-heading"
    : "flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between";
  const actionButtonClass = compact ? "liquid-glass glass-button home-articles-link" : "";
  const emptyPanelClass = compact
    ? "smartmaps-empty-panel mt-3 rounded-3xl px-4 py-6"
    : "smartmaps-empty-panel mt-4 rounded-[20px] px-4 py-8";
  const gridClass = compact
    ? "home-article-grid"
    : "mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5";

  return (
    <section className={sectionClass} id={compact ? "artikel" : undefined}>
      <div className={headerWrapClass}>
        <div className={compact ? "home-section-heading" : undefined}>
          {compact ? (
            <span className="home-section-icon" aria-hidden><ReadOutlined /></span>
          ) : (
            <div className="smartmaps-overline">{siteContent.publicHome.sections.articlesEyebrow}</div>
          )}
          <h2 className={headerTitleClass}>{siteContent.publicHome.sections.articlesTitle}</h2>
        </div>

        <Button href="/artikel" className={actionButtonClass}>
          {compact ? "Semua artikel" : siteContent.publicHome.sections.articlesActionLabel}
          {compact ? <ArrowRightOutlined aria-hidden /> : null}
        </Button>
      </div>

      {articles.length === 0 ? (
        <div className={emptyPanelClass}>
          <Empty
            description={siteContent.publicHome.articles.emptyLabel}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      ) : (
        <div className={gridClass}>
          {articles.map((article) => compact ? (
            <Link key={article.id} href={`/artikel/${article.slug}`} className="liquid-glass home-article-card">
              <ArticleCover title="" coverImageUrl={article.coverImageUrl} compact />
              <div className="min-w-0">
                <h3 className="home-article-title">{article.title}</h3>
                <p className="home-article-date">{formatPublishedDate(article.publishedAt)}</p>
              </div>
            </Link>
          ) : (
            <Link
              key={article.id}
              href={`/artikel/${article.slug}`}
              className="block rounded-[20px] border border-slate-200 bg-white p-3 transition hover:border-sky-200 hover:shadow-[0_18px_34px_rgba(15,23,42,0.08)]"
            >
              <ArticleCover
                title={article.title}
                coverImageUrl={article.coverImageUrl}
              />

              <div className="mt-3">
                <ArticleOriginMeta
                  isGlobal={article.isGlobal}
                  labName={article.labName}
                  provinceName={article.provinceName}
                  cityName={article.cityName}
                  cityType={article.cityType}
                  districtName={article.districtName}
                  villageName={article.villageName}
                  villageType={article.villageType}
                />
              </div>

              <div className="mt-2 text-[11px] text-slate-500">
                {formatPublishedDate(article.publishedAt)}
              </div>

              <h3 className="smartmaps-title-card mt-1">
                {article.title}
              </h3>

              {article.excerpt ? (
                <p
                  className="mt-1.5 text-[12px] leading-5 text-slate-600"
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {article.excerpt}
                </p>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
