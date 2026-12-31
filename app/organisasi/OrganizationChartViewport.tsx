"use client";

import {
  AimOutlined,
  ArrowDownOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  MinusOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

type JumpTarget = { id: string; label: string };

type Chart = {
  id: string;
  label: string;
  overviewId: string;
  targets: JumpTarget[];
  content: ReactNode;
};

const directions = [
  { label: "Geser ke kiri", x: -1, y: 0, Icon: ArrowLeftOutlined },
  { label: "Geser ke kanan", x: 1, y: 0, Icon: ArrowRightOutlined },
  { label: "Geser ke atas", x: 0, y: -1, Icon: ArrowUpOutlined },
  { label: "Geser ke bawah", x: 0, y: 1, Icon: ArrowDownOutlined },
];

const minimumZoom = 40;
const maximumZoom = 150;

function ChartViewport({ chart }: { chart: Chart }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const zoomAnchor = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const [zoom, setZoom] = useState(100);
  const [scroll, setScroll] = useState({ x: 0, y: 0, maxX: 0, maxY: 0 });

  const updateScroll = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setScroll({
      x: viewport.scrollLeft,
      y: viewport.scrollTop,
      maxX: viewport.scrollWidth - viewport.clientWidth,
      maxY: viewport.scrollHeight - viewport.clientHeight,
    });
  }, []);

  const goTo = useCallback((targetId: string, overview = false) => {
    const viewport = viewportRef.current;
    const target = document.getElementById(targetId);
    if (!viewport || !target || !viewport.contains(target)) return;
    const frame = viewport.getBoundingClientRect();
    const card = target.getBoundingClientRect();
    viewport.scrollTo({
      left: viewport.scrollLeft + card.left - frame.left + (card.width - viewport.clientWidth) / 2,
      top: overview ? 0 : viewport.scrollTop + card.top - frame.top - 32,
    });
    updateScroll();
  }, [updateScroll]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;

    goTo(chart.overviewId, true);
    const observer = new ResizeObserver(updateScroll);
    observer.observe(viewport);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [chart.overviewId, goTo, updateScroll]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    const anchor = zoomAnchor.current;
    if (!viewport || !canvas || !anchor) return;

    const size = canvas.getBoundingClientRect();
    viewport.scrollTo({
      left: anchor.x * size.width - viewport.clientWidth / 2,
      top: anchor.y * size.height - viewport.clientHeight / 2,
    });
    zoomAnchor.current = null;
    updateScroll();
  }, [zoom, updateScroll]);

  function changeZoom(requestedZoom: number) {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    const nextZoom = Math.min(maximumZoom, Math.max(minimumZoom, requestedZoom));
    if (!viewport || !canvas || nextZoom === zoom) return;
    const size = canvas.getBoundingClientRect();
    zoomAnchor.current = {
      x: (viewport.scrollLeft + viewport.clientWidth / 2) / size.width,
      y: (viewport.scrollTop + viewport.clientHeight / 2) / size.height,
    };
    setZoom(nextZoom);
  }

  function handleZoomKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const requestedZoom = { "+": zoom + 10, "=": zoom + 10, "-": zoom - 10, "0": 100 }[event.key];
    if (requestedZoom === undefined) return;
    event.preventDefault();
    changeZoom(requestedZoom);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const viewport = event.currentTarget;
    const frame = viewport.getBoundingClientRect();
    if (event.clientX >= frame.left + viewport.clientWidth || event.clientY >= frame.top + viewport.clientHeight) return;
    if (viewport.scrollWidth <= viewport.clientWidth && viewport.scrollHeight <= viewport.clientHeight) return;

    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    viewport.dataset.dragging = "";
    drag.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    event.currentTarget.scrollTo({
      left: start.left + start.x - event.clientX,
      top: start.top + start.y - event.clientY,
    });
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    delete event.currentTarget.dataset.dragging;
    drag.current = null;
  }

  return (
    <>
      <div className="organization-toolbar">
        <div className="liquid-glass organization-toolbar-group" role="group" aria-label="Perbesaran bagan">
          <span>Zoom</span>
          <button className="liquid-glass glass-button" type="button" aria-label="Perkecil bagan" title="Perkecil bagan" disabled={zoom <= minimumZoom}
            onClick={() => changeZoom(zoom - 10)}><MinusOutlined /></button>
          <button type="button" className="liquid-glass glass-button organization-zoom-value" aria-label={`Zoom ${zoom} persen. Kembalikan ke 100 persen`}
            title="Kembalikan zoom ke 100%" onClick={() => changeZoom(100)}>{zoom}%</button>
          <button className="liquid-glass glass-button" type="button" aria-label="Perbesar bagan" title="Perbesar bagan" disabled={zoom >= maximumZoom}
            onClick={() => changeZoom(zoom + 10)}><PlusOutlined /></button>
        </div>
        <div className="liquid-glass organization-toolbar-group" role="group" aria-label="Geser posisi bagan">
          <span>Geser</span>
          {directions.map(({ label, x, y, Icon }) => {
            const unavailable = (x < 0 && scroll.x <= 1) || (x > 0 && scroll.x >= scroll.maxX - 1)
              || (y < 0 && scroll.y <= 1) || (y > 0 && scroll.y >= scroll.maxY - 1);
            return (
              <button className="liquid-glass glass-button" key={label} type="button" aria-label={label} title={label} disabled={unavailable}
                onClick={() => {
                  const viewport = viewportRef.current;
                  if (viewport) viewport.scrollBy(x * viewport.clientWidth * 0.62, y * viewport.clientHeight * 0.62);
                }}><Icon /></button>
            );
          })}
        </div>
        <button className="liquid-glass glass-button organization-overview" type="button" aria-label="Kembali ke awal bagan"
          title="Kembali ke awal bagan" onClick={() => goTo(chart.overviewId, true)}>
          <AimOutlined aria-hidden /> <span>Kembali ke awal</span>
        </button>
      </div>

      {chart.targets.length ? (
        <nav className="organization-jumps" aria-label="Lompat ke jajaran pengurus">
          <span>Lompat ke</span>
          {chart.targets.map((target) => (
            <button className="liquid-glass glass-button" key={target.id} type="button" onClick={() => goTo(target.id)}>{target.label}</button>
          ))}
        </nav>
      ) : null}

      <p className="organization-help" id="organization-help">
        Tarik atau usap bagan untuk melihat bagian lain. Gunakan panah untuk menggeser dan − / + untuk zoom.
      </p>
      <div
        id="organization-chart-viewport"
        className="organization-chart-viewport"
        data-compact={chart.targets.length === 0 ? "" : undefined}
        ref={viewportRef}
        role="region"
        aria-label={`Bagan ${chart.label}`}
        aria-describedby="organization-help"
        tabIndex={0}
        onScroll={updateScroll}
        onKeyDown={handleZoomKeys}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className="organization-canvas" ref={canvasRef} style={{ zoom: zoom / 100 }}>
          {chart.content}
        </div>
      </div>
    </>
  );
}

export default function OrganizationChartViewport({ charts, initialChartId }: { charts: Chart[]; initialChartId: string }) {
  const [selected, setSelected] = useState(initialChartId);
  const chart = charts.find((item) => item.id === selected) ?? charts[0];

  return (
    <section className="liquid-glass organization-chart" aria-label="Penampil struktur organisasi">
      <div className="organization-chart-header">
        <h2>Bagan organisasi</h2>
        {charts.length > 1 ? (
          <nav className="liquid-glass organization-chart-tabs" aria-label="Pilih bagian organisasi">
            {charts.map((item) => (
              <button className="glass-button" key={item.id} type="button" aria-pressed={chart.id === item.id}
                aria-controls="organization-chart-viewport" onClick={() => setSelected(item.id)}>{item.label}</button>
            ))}
          </nav>
        ) : null}
      </div>
      <ChartViewport key={chart.id} chart={chart} />
    </section>
  );
}
