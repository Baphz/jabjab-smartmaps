"use client";

import { ArrowLeftOutlined, ArrowRightOutlined, CalendarOutlined, FileTextOutlined, VideoCameraOutlined } from "@ant-design/icons";
import { useState } from "react";
import { FRIDAY_SCHEDULE_TITLE, type PublicFridayScheduleItem } from "@/lib/friday-schedule";

const shortMonth = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "Asia/Jakarta" });
const longDate = new Intl.DateTimeFormat("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
});
const pageSize = 6;

export default function FridaySchedule({ items, todayKey }: { items: PublicFridayScheduleItem[]; todayKey: string }) {
  const [page, setPage] = useState(0);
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
                  {item.material ? <p>{item.material}</p> : null}
                  {link ? (
                    <a className="liquid-glass glass-button friday-schedule-link" href={link.url} target="_blank" rel="noopener noreferrer">
                      {link.kind === "zoom" ? <><VideoCameraOutlined aria-hidden /> Buka Zoom</> : <><FileTextOutlined aria-hidden /> Buka materi</>}
                    </a>
                  ) : null}
                  {link?.kind === "zoom" && (link.meetingId || link.passcode) ? (
                    <dl className="mt-2 space-y-1 text-sm">
                      {link.meetingId ? <div><dt className="inline">Meeting ID </dt><dd className="inline break-words font-semibold">{link.meetingId}</dd></div> : null}
                      {link.passcode ? <div><dt className="inline">Passcode </dt><dd className="inline break-words font-semibold">{link.passcode}</dd></div> : null}
                    </dl>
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
    </section>
  );
}
