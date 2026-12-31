"use client";

import { ArrowLeftOutlined, ArrowRightOutlined, CalendarOutlined, CloseOutlined, FileTextOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { useEffect, useRef, useState } from "react";
import { FRIDAY_SCHEDULE_TITLE, type PublicFridayScheduleItem } from "@/lib/friday-schedule";

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "Asia/Jakarta" });
const longDate = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
});
const pageSize = 6;

function MaterialPreview({ material, topic, onReadMore }: { material: string; topic: string; onReadMore: () => void }) {
  const previewRef = useRef<HTMLParagraphElement>(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const update = () => setTruncated(preview.scrollHeight > preview.clientHeight + 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(preview);
    return () => observer.disconnect();
  }, [material]);

  return (
    <>
      <p ref={previewRef} className="friday-schedule-preview">{material}</p>
      {truncated ? (
        <button type="button" className="friday-schedule-read-more" aria-label={`Baca selengkapnya: ${topic}`}
          aria-haspopup="dialog" onClick={onReadMore}>Baca selengkapnya</button>
      ) : null}
    </>
  );
}

export default function FridaySchedule({ items, todayKey }: { items: PublicFridayScheduleItem[]; todayKey: string }) {
  const [page, setPage] = useState(0);
  const [materialDetails, setMaterialDetails] = useState<{ topic: string; material: string } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (materialDetails && dialog && !dialog.open) dialog.showModal();
  }, [materialDetails]);

  const ordered = [
    ...items.filter((item) => item.date >= todayKey),
    ...items.filter((item) => item.date < todayKey).reverse(),
  ];
  const totalPages = Math.ceil(ordered.length / pageSize);
  const current = Math.min(page, Math.max(0, totalPages - 1));

  return (
    <section id="jumat-berbagi-ilmu" className="liquid-glass home-panel friday-schedule" aria-labelledby="friday-schedule-title">
      <div className="friday-schedule-heading home-section-heading">
        <span className="liquid-glass home-section-icon" aria-hidden><CalendarOutlined /></span>
        <h2 className="home-section-title" id="friday-schedule-title">Jadwal {FRIDAY_SCHEDULE_TITLE}</h2>
      </div>

      {ordered.length === 0 ? (
        <p className="friday-schedule-empty">Jadwal sesi berikutnya akan diumumkan di sini.</p>
      ) : (
        <div className="friday-schedule-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ordered.slice(current * pageSize, (current + 1) * pageSize).map((item) => {
            const date = new Date(`${item.date}T00:00:00Z`);
            const status = item.date === todayKey ? "Hari ini" : item.date > todayKey ? "Mendatang" : "Selesai";
            const link = item.link;
            return (
              <article key={item.id} className="liquid-glass friday-schedule-card">
                <time className="liquid-glass friday-schedule-date" dateTime={item.date} aria-label={longDate.format(date)}>
                  <strong>{item.date.slice(8, 10)}</strong>
                  <span>{shortMonth.format(date)}</span>
                  <span>{item.date.slice(0, 4)}</span>
                </time>
                <div className="friday-schedule-card-body">
                  <span className="friday-schedule-status" data-today={item.date === todayKey}>{status}</span>
                  <h3>{item.topic}</h3>
                  {item.material ? (
                    <MaterialPreview material={item.material} topic={item.topic} onReadMore={() => {
                      if (item.material) setMaterialDetails({ topic: item.topic, material: item.material });
                    }} />
                  ) : null}
                  {link ? (
                    <div className="friday-schedule-actions">
                      {link.kind === "zoom" && (link.meetingId || link.passcode) ? (
                        <dl className="friday-schedule-zoom-details">
                          {link.meetingId ? <div><dt>Meeting ID</dt><dd>{link.meetingId}</dd></div> : null}
                          {link.passcode ? <div><dt>Passcode</dt><dd>{link.passcode}</dd></div> : null}
                        </dl>
                      ) : null}
                      <a className="liquid-glass glass-button friday-schedule-link" href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.kind === "zoom" ? <><VideoCameraOutlined aria-hidden /> Buka Zoom</> : <><FileTextOutlined aria-hidden /> Buka materi</>}
                      </a>
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <nav className="friday-schedule-pages" aria-label="Halaman jadwal Jum’at Berbagi Ilmu">
          <button className="liquid-glass glass-button" type="button" aria-label="Halaman jadwal sebelumnya"
            disabled={current === 0} onClick={() => setPage(current - 1)}><ArrowLeftOutlined aria-hidden /></button>
          <span aria-live="polite">{current + 1} dari {totalPages}</span>
          <button className="liquid-glass glass-button" type="button" aria-label="Halaman jadwal berikutnya"
            disabled={current + 1 >= totalPages} onClick={() => setPage(current + 1)}><ArrowRightOutlined aria-hidden /></button>
        </nav>
      ) : null}
      <dialog ref={dialogRef} className="liquid-glass friday-schedule-dialog" aria-labelledby="friday-schedule-dialog-title"
        onClose={() => setMaterialDetails(null)}>
        {materialDetails ? (
          <>
            <div className="friday-schedule-dialog-heading">
              <h3 id="friday-schedule-dialog-title">{materialDetails.topic}</h3>
              <button type="button" className="liquid-glass glass-button" aria-label="Tutup ringkasan"
                onClick={() => dialogRef.current?.close()}><CloseOutlined aria-hidden /></button>
            </div>
            <p>{materialDetails.material}</p>
          </>
        ) : null}
      </dialog>
    </section>
  );
}
