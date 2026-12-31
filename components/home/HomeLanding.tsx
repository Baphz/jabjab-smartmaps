"use client";

import {
  ApartmentOutlined,
  ArrowDownOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import HomeBrandLogo from "@/components/home/HomeBrandLogo";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";

const features = [
  { title: "Peta laboratorium", nav: "Peta", href: "#peta", description: "Cari laboratorium berdasarkan nama atau wilayah dan buka detail lokasinya.", icon: EnvironmentOutlined, wide: true },
  { title: "Kalender kegiatan", nav: "Kalender", href: "#kalender", description: "Lihat jadwal agenda dan tanggal penting laboratorium.", icon: CalendarOutlined, wide: false },
  { title: "Artikel terbaru", nav: "Artikel", href: "#artikel", description: "Baca kabar dan publikasi dari jaringan Labkesda.", icon: FileTextOutlined, wide: false },
  { title: "Struktur organisasi", nav: "Organisasi", href: "/organisasi", description: "Kenali pengurus dan susunan organisasi Labkesda.", icon: ApartmentOutlined, wide: true },
];

type HomeLandingProps = {
  appName: string;
  shortName: string;
  title: string;
  regionLabel: string;
  logoUrl: string;
  logoAlt: string;
  portalHref: string;
  portalLabel: string;
  coverage: Array<{ label: string; count: number }>;
};

function LandingLink({ href, ...props }: ComponentPropsWithoutRef<"a"> & { href: string }) {
  return href.startsWith("#") ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

export default function HomeLanding({
  appName, shortName, title, regionLabel, logoUrl, logoAlt, portalHref, portalLabel, coverage,
}: HomeLandingProps) {
  const [compact, setCompact] = useState(false);
  const [coverageIndex, setCoverageIndex] = useState(0);
  const mobileNav = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const activeCoverage = coverage[coverageIndex];
  const directoryLabel = title === "Peta dan Agenda Laboratorium" ? regionLabel : title;

  return (
    <section id="beranda" className="smartmaps-landing relative isolate bg-[#09090B] text-zinc-100">
      <header className="smartmaps-landing-nav sticky top-3 z-30 mx-auto w-[calc(100%-24px)] max-w-5xl" data-compact={compact}>
        <nav aria-label="Navigasi beranda" className="smartmaps-landing-glass flex min-w-0 items-center justify-between gap-2 rounded-full border border-white/10 bg-[#14141d]/85 px-2.5 backdrop-blur-md sm:px-3">
          <a href="#beranda" className="flex min-w-0 items-center gap-2 text-sm font-extrabold text-zinc-100 no-underline sm:gap-2.5">
            <HomeBrandLogo src={logoUrl} alt={logoAlt} />
            <span className="truncate"><span className="md:hidden">{shortName}</span><span className="hidden md:inline">{appName}</span></span>
          </a>
          <div className="hidden items-center gap-1 md:flex">
            {features.map(({ nav, href }) => (
              <LandingLink key={href} href={href} className="rounded-full px-3 py-2 text-sm font-semibold text-zinc-300 no-underline transition-colors hover:bg-white/8 hover:text-white">
                {nav}
              </LandingLink>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeModeToggle size="middle" shape="circle" className="smartmaps-landing-theme" />
            <Link href={portalHref} className="rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs font-bold text-zinc-100 no-underline hover:bg-white/12 sm:px-4 sm:text-sm">
              {portalLabel}
            </Link>
            <details ref={mobileNav} className="relative md:hidden" onKeyDown={(event) => {
              if (event.key === "Escape" && mobileNav.current?.open) {
                mobileNav.current.open = false;
                mobileNav.current.querySelector("summary")?.focus();
              }
            }}>
              <summary className="smartmaps-landing-menu-trigger grid size-8 cursor-pointer place-items-center rounded-full border border-white/15 text-zinc-100" aria-label="Menu navigasi">
                <MenuOutlined aria-hidden />
              </summary>
              <ul className="smartmaps-landing-glass absolute right-0 top-11 grid w-44 list-none gap-1 rounded-2xl border border-white/10 bg-[#14141d]/95 p-2 backdrop-blur-xl">
                {features.map(({ nav, href }) => (
                  <li key={href}><LandingLink href={href} onClick={() => { if (mobileNav.current) mobileNav.current.open = false; }} className="block rounded-xl px-3 py-2 text-sm font-semibold text-zinc-200 no-underline hover:bg-white/10">{nav}</LandingLink></li>
                ))}
              </ul>
            </details>
          </div>
        </nav>
      </header>

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-7 sm:pb-20 sm:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <p className="smartmaps-landing-glass inline-flex max-w-full items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1.5 text-xs font-semibold text-indigo-100 sm:px-4 sm:text-sm">
            <EnvironmentOutlined aria-hidden className="text-cyan-300" />
            {directoryLabel}
          </p>
          <h1 className="mt-5 text-[clamp(2.45rem,7.2vw,5.65rem)] font-extrabold leading-[0.99] tracking-[-0.066em] [overflow-wrap:anywhere]">
            Peta &amp; Agenda<br />
            <span className="smartmaps-landing-title bg-gradient-to-r from-indigo-300 via-purple-300 to-cyan-200 bg-clip-text text-transparent">Laboratorium</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-zinc-400 sm:mt-6 sm:text-base sm:leading-7">
            Temukan laboratorium kesehatan daerah, ikuti agenda kegiatan, dan baca kabar terbaru dari jaringan Labkesda.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-8">
            <a href="#peta" className="smartmaps-landing-cta inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-300 via-purple-300 to-cyan-300 px-5 py-3 text-sm font-extrabold text-zinc-950 no-underline transition-shadow hover:shadow-[0_8px_32px_rgba(129,140,248,0.45)] sm:px-6">
              Jelajahi peta <ArrowDownOutlined aria-hidden />
            </a>
            <a href="#kalender" className="rounded-full border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-bold text-zinc-200 no-underline transition-colors hover:bg-white/10">
              Lihat kalender
            </a>
          </div>
        </div>

        <div className="smartmaps-landing-preview relative mx-auto mt-10 max-w-[58rem] sm:mt-14">
          <div aria-hidden className="smartmaps-landing-ambient pointer-events-none absolute -inset-x-8 -inset-y-4 -z-10 rounded-[3rem] bg-gradient-to-r from-indigo-500/28 via-purple-500/22 to-cyan-400/16 blur-3xl" />
          <div className="smartmaps-landing-glass relative grid overflow-hidden rounded-3xl border border-white/10 bg-[#12121b]/90 backdrop-blur-xl md:grid-cols-[0.9fr_1.1fr]">
            <div className="relative z-10 flex min-w-0 flex-col items-start justify-center p-5 sm:p-8 lg:p-9">
              <h2 className="text-sm font-semibold text-zinc-300">Cakupan direktori</h2>
              <div className="mt-3 min-h-[4.5rem]" aria-live="polite" aria-atomic="true">
                <span className="block text-5xl font-extrabold leading-none tracking-tight text-zinc-100 sm:text-6xl">{activeCoverage.count.toLocaleString("id-ID")}</span>
                <span className="mt-1 block text-sm text-zinc-400">{coverageIndex === 0 ? "Laboratorium terdaftar" : `Laboratorium di ${activeCoverage.label}`}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Lihat cakupan menurut provinsi">
                {coverage.map(({ label }, index) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={coverageIndex === index}
                    onClick={() => setCoverageIndex(index)}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:bg-white/10 aria-pressed:border-indigo-300/45 aria-pressed:bg-indigo-400/15 aria-pressed:text-indigo-100"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="smartmaps-landing-preview-photo relative min-h-36 sm:min-h-52 md:min-h-full" aria-hidden="true">
              <Image src="/lab-directory-hero.webp" alt="" fill preload sizes="(max-width: 767px) 100vw, 510px" className="object-cover" />
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-5xl sm:mt-16">
          <h2 className="mb-4 text-xl font-extrabold tracking-tight text-zinc-100 sm:mb-5 sm:text-2xl">Jelajahi Smart Maps</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {features.map(({ title: featureTitle, href, description, icon: Icon, wide }) => (
              <LandingLink
                key={href}
                href={href}
                className={`smartmaps-landing-feature smartmaps-landing-glass group relative isolate flex min-h-32 min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-zinc-100 no-underline backdrop-blur-xl transition-colors sm:p-6 ${wide ? "md:col-span-2" : ""}`}
                onPointerMove={(event) => {
                  if (event.pointerType === "touch") return;
                  const card = event.currentTarget;
                  const bounds = card.getBoundingClientRect();
                  card.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
                  card.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="grid size-10 place-items-center rounded-xl border border-white/12 bg-white/6 text-lg text-indigo-100"><Icon aria-hidden /></span>
                  <ArrowRightOutlined aria-hidden className="text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-cyan-200" />
                </div>
                <div className="mt-4">
                  <h3 className="text-base font-bold tracking-tight sm:text-lg">{featureTitle}</h3>
                  <p className="mt-1 text-sm leading-5 text-zinc-400">{description}</p>
                </div>
              </LandingLink>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
