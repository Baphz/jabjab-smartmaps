import { ArrowRightOutlined } from "@ant-design/icons";
import type { Article } from "@prisma/client";
import Link from "next/link";
import PublicationCover from "@/components/article/PublicationCover";
import { formatDateKey, formatMediumDate } from "@/lib/activity-calendar";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";
import { siteContent } from "@/lib/site-content";

type PublicationCardItem = Pick<Article, "title" | "slug" | "excerpt" | "coverImageUrl" | "publishedAt" | "isGlobal"> & {
  lab: { name: string } | null;
};

export default function PublicationCard({
  article,
  featured = false,
  heading: Heading = "h3",
}: {
  article: PublicationCardItem;
  featured?: boolean;
  heading?: "h2" | "h3";
}) {
  const origin = siteContent.publicHome.articles;
  const date = formatDateKey(article.publishedAt);
  const cover = article.coverImageUrl ? resolveStoredPhotoUrl(article.coverImageUrl) : "";

  return (
    <article className={`liquid-glass publication-card${featured ? " publication-card-featured" : ""}`}>
      <PublicationCover
        src={cover}
        variant={featured ? "featured" : "card"}
        sizes={featured ? "(min-width: 840px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
      />
      <div className="publication-card-body">
        <div className="publication-meta">
          <span className="publication-source">{article.isGlobal ? origin.globalOriginLabel : article.lab?.name ?? origin.labOriginFallbackLabel}</span>
          <time dateTime={date}>{formatMediumDate(date)}</time>
        </div>
        <Heading className="publication-card-title">
          <Link href={`/artikel/${article.slug}`} className="publication-card-link">{article.title}</Link>
        </Heading>
        {article.excerpt?.trim() ? <p className="publication-card-excerpt">{article.excerpt}</p> : null}
        <span className="publication-card-action" aria-hidden>
          Baca artikel <ArrowRightOutlined />
        </span>
      </div>
    </article>
  );
}
