"use client";

import Image from "next/image";
import { useState } from "react";

export default function HomeBrandLogo({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState("");
  const failed = failedSrc === src;
  const imageSrc = failed ? "/favicon.ico" : src;

  return (
    <div className="home-logo" data-logo-loaded={loadedSrc === imageSrc}>
      <Image
        src={imageSrc}
        alt={failed ? "Logo ASLABKESDA" : alt}
        fill
        sizes="36px"
        unoptimized
        className="object-contain"
        onLoad={() => setLoadedSrc(imageSrc)}
        onError={() => setFailedSrc(src)}
      />
    </div>
  );
}
