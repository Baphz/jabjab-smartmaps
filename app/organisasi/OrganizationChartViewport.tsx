"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export default function OrganizationChartViewport({
  labelId,
  children,
}: {
  labelId: string;
  children: ReactNode;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    const tree = viewport?.firstElementChild;
    const root = tree?.querySelector("[data-root]");
    if (!viewport || !tree || !root) return;

    const viewportBounds = viewport.getBoundingClientRect();
    const rootBounds = root.getBoundingClientRect();
    viewport.scrollLeft += rootBounds.left + rootBounds.width / 2
      - viewportBounds.left - viewport.clientWidth / 2;

    const updateOverflow = () => setCanScroll(viewport.scrollWidth > viewport.clientWidth);
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(viewport);
    observer.observe(tree);
    updateOverflow();
    return () => observer.disconnect();
  }, []);

  return (
    <section className="organization-chart">
      {canScroll ? (
        <p className="organization-scroll-hint" id={`${labelId}-hint`}>
          Geser ke samping untuk melihat seluruh bagan.
        </p>
      ) : null}
      <div
        className="organization-chart-viewport"
        ref={viewportRef}
        role="region"
        aria-labelledby={labelId}
        aria-describedby={canScroll ? `${labelId}-hint` : undefined}
        tabIndex={canScroll ? 0 : undefined}
      >
        {children}
      </div>
    </section>
  );
}
