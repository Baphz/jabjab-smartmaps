"use client";

import Image from "next/image";
import { useState } from "react";

export default function HomeBrandLogo({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="home-logo">
      <Image
        src={failed ? "/favicon.ico" : src}
        alt={failed ? "Logo ASLABKESDA" : alt}
        fill
        sizes="36px"
        unoptimized
        className="object-contain"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
