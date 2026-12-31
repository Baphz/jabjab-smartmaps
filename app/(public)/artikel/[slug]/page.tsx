import { cache } from "react";
import type { Metadata } from "next";
import { ArrowLeftOutlined } from "@ant-design/icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleContent from "@/components/article/ArticleContent";
import ArticleOriginMeta from "@/components/article/ArticleOriginMeta";
import ArticleSharePanel from "@/components/article/ArticleSharePanel";
import PublicationCard from "@/components/article/PublicationCard";
import PublicationCover from "@/components/article/PublicationCover";
import { formatDateKey, formatMediumDate } from "@/lib/activity-calendar";
import { getAppBranding } from "@/lib/app-branding";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";
import { getConfiguredAppBaseUrl } from "@/lib/invitation-url";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const articleInclude = {
  lab: {
    select: {
      id: true,
      name: true,
      provinceName: true,
      cityName: true,
      cityType: true,
      districtName: true,
      villageName: true,
      villageType: true,
    },
  },
} as const;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const getPublishedArticle = cache(async (slug: string) => {
  return prisma.article.findFirst({
    where: {
      slug,
      isPublished: true,
    },
    include: articleInclude,
  });
});

async function getRelatedArticles(article: NonNullable<Awaited<ReturnType<typeof getPublishedArticle>>>) {
  const baseWhere = {
    isPublished: true,
    id: { not: article.id },
  } as const;

  const preferredOrConditions: Array<Record<string, unknown>> = [];

  if (article.isGlobal) {
    preferredOrConditions.push({ isGlobal: true });
  }

  if (article.lab?.id) {
    preferredOrConditions.push({ labId: article.lab.id });
  }

  if (article.lab?.provinceName) {
    preferredOrConditions.push({
      lab: {
        provinceName: article.lab.provinceName,
      },
    });
  }

  const preferred = await prisma.article.findMany({
    omit: { contentHtml: true },
    where: {
      ...baseWhere,
      ...(preferredOrConditions.length > 0 ? { OR: preferredOrConditions } : {}),
    },
    include: articleInclude,
    orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
    take: 3,
  });

  if (preferred.length >= 3) {
    return preferred;
  }

  const preferredIds = preferred.map((item) => item.id);
  const fallback = await prisma.article.findMany({
    omit: { contentHtml: true },
    where: {
      ...baseWhere,
      ...(preferredIds.length > 0 ? { id: { notIn: [article.id, ...preferredIds] } } : {}),
    },
    include: articleInclude,
    orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
    take: 3 - preferred.length,
  });

  return [...preferred, ...fallback];
}

function buildAbsoluteUrl(value: string, appBaseUrl: string) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const normalizedBase = appBaseUrl.replace(/\/$/, "");
  const normalizedPath = value.startsWith("/") ? value : `/${value}`;
  return `${normalizedBase}${normalizedPath}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const [article, branding] = await Promise.all([
    getPublishedArticle(slug),
    getAppBranding(),
  ]);

  if (!article) {
    return {
      title: `Artikel | ${branding.shortName}`,
    };
  }

  const appBaseUrl = getConfiguredAppBaseUrl();
  const articleUrl = `${appBaseUrl}/artikel/${article.slug}`;
  const resolvedCover = article.coverImageUrl
    ? resolveStoredPhotoUrl(article.coverImageUrl)
    : resolveStoredPhotoUrl(branding.logoUrl);
  const previewImageUrl = buildAbsoluteUrl(resolvedCover, appBaseUrl);
  const description = article.excerpt?.trim() || branding.footerTagline;

  return {
    title: `${article.title} | ${branding.shortName}`,
    description,
    alternates: {
      canonical: articleUrl,
    },
    openGraph: {
      type: "article",
      url: articleUrl,
      title: article.title,
      description,
      siteName: branding.appName,
      locale: "id_ID",
      publishedTime: article.publishedAt.toISOString(),
      images: previewImageUrl
        ? [
            {
              url: previewImageUrl,
              alt: article.title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: previewImageUrl ? "summary_large_image" : "summary",
      title: article.title,
      description,
      images: previewImageUrl ? [previewImageUrl] : undefined,
    },
  };
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);

  if (!article) {
    notFound();
  }

  const relatedArticles = await getRelatedArticles(article);
  const opensWithImage = /^\s*(?:<(?:p|div|figure)\b[^>]*>\s*)*<img\b/i.test(article.contentHtml);
  const cover = !opensWithImage && article.coverImageUrl ? resolveStoredPhotoUrl(article.coverImageUrl) : "";
  const date = formatDateKey(article.publishedAt);
  const articleUrl = `${getConfiguredAppBaseUrl()}/artikel/${article.slug}`;

  return (
    <main className="publication-shell publication-detail-shell">
      <nav className="publication-reader-nav" aria-label="Navigasi artikel">
        <Link href="/artikel" className="liquid-glass glass-button publication-back">
          <ArrowLeftOutlined aria-hidden /> Semua artikel
        </Link>
      </nav>

      <article className="liquid-glass publication-reader" aria-labelledby="publication-title">
        <header className="publication-reader-header">
          <div className="publication-reader-meta">
            <ArticleOriginMeta isGlobal={article.isGlobal} labName={article.lab?.name} mode="full" {...article.lab} />
            <time dateTime={date}>{formatMediumDate(date)}</time>
          </div>
          <h1 id="publication-title">{article.title}</h1>
          {article.excerpt?.trim() ? <p className="publication-deck">{article.excerpt}</p> : null}
          <ArticleSharePanel url={articleUrl} title={article.title} summary={article.excerpt} />
        </header>

        {cover ? <PublicationCover src={cover} sizes="(min-width: 840px) 720px, 100vw" variant="reader" alt={article.title} /> : null}

        <div className="publication-prose">
          <ArticleContent html={article.contentHtml} />
        </div>
      </article>

      {relatedArticles.length > 0 ? (
        <section className="publication-section" aria-labelledby="related-publications-heading">
          <h2 id="related-publications-heading">Artikel terkait</h2>
          <div className="publication-grid">
            {relatedArticles.map((item) => <PublicationCard key={item.id} article={item} />)}
          </div>
        </section>
      ) : null}
    </main>
  );
}
