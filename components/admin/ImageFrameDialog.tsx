"use client";

import { Alert, Button, Modal, Segmented, Spin } from "antd";
import { useCallback, useRef, useState, type PointerEvent } from "react";
import { renderFramedImage } from "@/lib/client-image-upload";
import {
  getImageFrameLayout,
  imageFrames,
  inlineImageFrames,
  isCircularImageFrame,
  type ImageFit,
  type ImagePosition,
  type ImageUploadKind,
} from "@/lib/image-framing";

const center = { x: 0, y: 0 };
const arrowMovement: Record<string, ImagePosition> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export default function ImageFrameDialog({
  file,
  kind,
  title,
  onCancel,
  onConfirm,
}: {
  file: File;
  kind: ImageUploadKind;
  title: string;
  onCancel: () => void;
  onConfirm: (file: File) => Promise<void>;
}) {
  const preset = imageFrames[kind];
  const isAnimated = file.type === "image/gif" || /\.gif$/i.test(file.name);
  const isCircular = isCircularImageFrame(kind);
  const defaultFit = kind === "app-logo" || kind === "app-favicon" ? "contain" : "cover";
  const [ratio, setRatio] = useState(preset && !isAnimated ? preset.label : "Asli");
  const [fit, setFit] = useState<ImageFit>(defaultFit);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState(center);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const workingRef = useRef(false);
  const drag = useRef<{ id: number; clientX: number; clientY: number; position: ImagePosition } | null>(null);

  const attachImage = useCallback((image: HTMLImageElement | null) => {
    if (!image) return;
    const url = URL.createObjectURL(file);
    imageRef.current = image;
    image.src = url;
    return () => {
      imageRef.current = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const frame = ratio === "Asli" ? null : preset ?? inlineImageFrames.find((option) => option.label === ratio);
  const layout = size && frame ? getImageFrameLayout(size, frame, fit, zoom, position) : null;
  const previewFrame = frame ?? preset;
  const aspect = previewFrame
    ? previewFrame.width / previewFrame.height
    : size ? size.width / size.height : 4 / 3;

  function move(next: ImagePosition, nextZoom = zoom) {
    if (!size || !frame) return;
    const nextLayout = getImageFrameLayout(size, frame, fit, nextZoom, next);
    setPosition({ x: nextLayout.x, y: nextLayout.y });
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!layout || !event.isPrimary || event.button !== 0 || working) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      position: { x: layout.x, y: layout.y },
    };
  }

  function dragImage(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    move({
      x: start.position.x + (event.clientX - start.clientX) / bounds.width,
      y: start.position.y + (event.clientY - start.clientY) / bounds.height,
    });
  }

  async function confirm() {
    if (workingRef.current || !size || !imageRef.current) return;
    workingRef.current = true;
    setWorking(true);
    setError("");
    try {
      const output = layout && frame
        ? await renderFramedImage(file, imageRef.current, frame, layout, kind)
        : file;
      await onConfirm(output);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal menyimpan gambar.");
    } finally {
      workingRef.current = false;
      setWorking(false);
    }
  }

  return (
    <Modal
      open
      centered
      title={`Atur bingkai · ${title}`}
      width={576}
      okText="Gunakan Gambar"
      cancelText="Batal"
      confirmLoading={working}
      okButtonProps={{ disabled: !size || previewError }}
      cancelButtonProps={{ disabled: working }}
      closable={!working}
      keyboard={!working}
      mask={{ closable: false }}
      onCancel={onCancel}
      onOk={() => void confirm()}
    >
      <div className="space-y-4">
        {previewError ? <Alert type="error" showIcon title="File gambar tidak dapat dibaca." /> : null}
        <div
          className={`relative mx-auto overflow-hidden bg-slate-100 outline-1 outline-slate-200 focus-visible:ring-2 focus-visible:ring-emerald-700 ${layout ? "touch-none cursor-grab active:cursor-grabbing" : ""}`}
          style={{
            width: `min(100%, 480px, ${aspect * 43}vh)`,
            minWidth: !previewFrame ? "min(100%, 96px)" : undefined,
            aspectRatio: aspect,
            maxHeight: "43vh",
            borderRadius: isCircular ? "50%" : 12,
          }}
          role="group"
          aria-label={layout ? "Pratinjau bingkai. Geser gambar dengan tombol panah." : "Pratinjau gambar"}
          tabIndex={layout ? 0 : undefined}
          onPointerDown={startDrag}
          onPointerMove={dragImage}
          onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={(event) => {
            const direction = arrowMovement[event.key];
            if (!layout || !direction || working) return;
            event.preventDefault();
            const step = event.shiftKey ? 0.1 : 0.02;
            move({ x: layout.x + direction.x * step, y: layout.y + direction.y * step });
          }}
        >
          {/* The local file URL is assigned to this same decoded image for canvas export. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={attachImage}
            alt=""
            draggable={false}
            className="pointer-events-none absolute max-w-none select-none"
            style={layout ? {
              width: `${layout.width * 100}%`,
              height: `${layout.height * 100}%`,
              left: `${layout.left * 100}%`,
              top: `${layout.top * 100}%`,
            } : { width: "100%", height: "100%", objectFit: previewFrame ? defaultFit : "contain" }}
            onLoad={(event) => setSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })}
            onError={() => setPreviewError(true)}
          />
          {!size && !previewError ? (
            <div className="absolute inset-0 grid place-items-center"><Spin /></div>
          ) : null}
        </div>

        {isAnimated ? (
          <p className="text-sm text-slate-600">GIF memakai rasio asli agar animasinya tetap berjalan.</p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-slate-600">
              {frame
                ? `${frame.label} · hingga ${frame.width} × ${frame.height} px`
                : preset ? `Bingkai tampilan ${preset.label}` : "Rasio asli"}
            </span>
            <Segmented
              aria-label="Rasio gambar"
              size="small"
              options={["Asli", ...(preset ? [preset.label] : inlineImageFrames.map((option) => option.label))]}
              value={ratio}
              disabled={working}
              onChange={(next) => {
                setRatio(next);
                setPosition(center);
                setZoom(1);
              }}
            />
          </div>
        )}

        {frame ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Segmented<ImageFit>
                aria-label="Cara mengisi bingkai"
                size="small"
                value={fit}
                options={[
                  { label: "Isi bingkai", value: "cover" },
                  { label: "Muat utuh", value: "contain" },
                ]}
                disabled={working}
                onChange={(next) => {
                  setFit(next);
                  setPosition(center);
                  setZoom(1);
                }}
              />
              <Button size="small" disabled={working} onClick={() => {
                setPosition(center);
                setZoom(1);
              }}>
                Pusatkan ulang
              </Button>
            </div>
            <label className="flex items-center gap-3 text-sm text-slate-700">
              Zoom
              <input
                aria-valuetext={`${Math.round(zoom * 100)} persen`}
                type="range"
                min={1}
                max={3}
                step={0.01}
                disabled={working || !size}
                value={zoom}
                className="min-w-0 flex-1 accent-emerald-700"
                onChange={(event) => {
                  const nextZoom = Number(event.currentTarget.value);
                  setZoom(nextZoom);
                  move(position, nextZoom);
                }}
              />
              <span className="w-12 text-right tabular-nums">{Math.round(zoom * 100)}%</span>
            </label>
            <p className="text-sm text-slate-600">
              Geser gambar untuk mengatur bagian yang terlihat.
            </p>
          </>
        ) : null}

        {error ? <Alert type="error" showIcon title={error} /> : null}
      </div>
    </Modal>
  );
}
