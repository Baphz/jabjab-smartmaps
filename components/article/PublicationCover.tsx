"use client";

import { ReadOutlined } from "@ant-design/icons";
import Image from "next/image";
import { useState } from "react";

type PublicationCoverProps = {
  src: string;
  sizes: string;
  variant?: "card" | "featured" | "reader";
  alt?: string;
};

export default function PublicationCover({ src, sizes, variant = "card", alt = "" }: PublicationCoverProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ src: string; tall: boolean } | null>(null);
  const currentImage = loaded?.src === src ? loaded : null;

  function handleLoad({ currentTarget }: React.SyntheticEvent<HTMLImageElement>) {
    setLoaded({ src, tall: currentTarget.naturalWidth < currentTarget.naturalHeight * 1.2 });
  }

  if (variant === "reader") {
    if (!src || failedSource === src) return null;

    return (
      <figure className="publication-reader-cover">
        <Image
          src={src}
          alt={alt}
          sizes={sizes}
          width={960}
          height={640}
          unoptimized
          loading="eager"
          onError={() => setFailedSource(src)}
        />
      </figure>
    );
  }

  return (
    <div className={`publication-cover publication-cover-${variant}`} data-loaded={Boolean(currentImage)} data-tall={currentImage?.tall}>
      <ReadOutlined aria-hidden className="publication-cover-placeholder" />
      {src && failedSource !== src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized
          loading={variant === "card" ? "lazy" : "eager"}
          onLoad={handleLoad}
          onError={() => setFailedSource(src)}
        />
      ) : null}
    </div>
  );
}
