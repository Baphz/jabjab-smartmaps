import type { Metadata } from "next";
import { ReadOutlined } from "@ant-design/icons";
import PublicationCard from "@/components/article/PublicationCard";
import { getAppBranding } from "@/lib/app-branding";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const branding = await getAppBranding();
  return {
    title: `Artikel | ${branding.shortName}`,
    description: "Publikasi, kegiatan, dan informasi dari DPW ASLABKESDA serta jaringan laboratorium kesehatan daerah.",
  };
}

export default async function ArticlesPage() {
  const articles = await prisma.article.findMany({
    where: { isPublished: true },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      coverImageUrl: true,
      publishedAt: true,
      isGlobal: true,
      lab: { select: { name: true } },
    },
    orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
  });

  const [featured, ...recent] = articles;

  return (
    <main className="publication-shell" aria-labelledby="publications-heading">
      <header className="publication-directory-heading">
        <h1 id="publications-heading">Artikel Labkesda</h1>
        <p>Publikasi dari DPW ASLABKESDA dan jaringan laboratorium kesehatan daerah.</p>
      </header>

      {featured ? (
        <PublicationCard article={featured} featured heading="h2" />
      ) : (
        <div className="liquid-glass publication-empty">
          <ReadOutlined aria-hidden />
          <p>Belum ada artikel yang diterbitkan.</p>
        </div>
      )}

      {recent.length > 0 ? (
        <section className="publication-section" aria-labelledby="publications-list-heading">
          <h2 id="publications-list-heading">Publikasi lainnya</h2>
          <div className="publication-grid">
            {recent.map((article) => <PublicationCard key={article.id} article={article} />)}
          </div>
        </section>
      ) : null}
    </main>
  );
}
