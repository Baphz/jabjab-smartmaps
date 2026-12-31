"use client";

import { useEffect, useState } from "react";

type ArticleHeading = {
  id: string;
  label: string;
  level: string;
};

export default function ArticleOutline({ contentId }: { contentId: string }) {
  const [headings, setHeadings] = useState<ArticleHeading[]>([]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const content = document.getElementById(contentId);
      if (!content) return;

      const entries = Array.from(content.querySelectorAll<HTMLElement>("h1, h2, h3")).flatMap((heading, index) => {
        const label = heading.textContent?.replace(/\s+/g, " ").trim();
        if (!label) return [];

        if (!heading.id || document.getElementById(heading.id) !== heading) {
          let id = `bagian-artikel-${index + 1}`;
          while (document.getElementById(id)) id = `${id}-bagian`;
          heading.id = id;
        }

        return [{ id: heading.id, label, level: heading.tagName }];
      });

      setHeadings(entries);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [contentId]);

  useEffect(() => {
    const heading = headings.find(({ id }) => window.location.hash === `#${encodeURIComponent(id)}`);
    if (heading) document.getElementById(heading.id)?.scrollIntoView({ block: "start" });
  }, [headings]);

  if (!headings.length) return null;

  return (
    <nav className="publication-outline publication-reader-rail" aria-labelledby="publication-outline-heading">
      <h2 id="publication-outline-heading">Daftar isi</h2>
      <ul>
        {headings.map(({ id, label, level }) => (
          <li key={id} data-level={level}>
            <a href={`#${encodeURIComponent(id)}`}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
