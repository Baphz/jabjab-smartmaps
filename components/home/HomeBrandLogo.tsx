"use client";

import Image from "next/image";
import { useState } from "react";

export default function HomeBrandLogo({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="home-logo">
      {failed ? (
        <span aria-hidden>SM</span>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="48px"
          unoptimized
          className="object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
