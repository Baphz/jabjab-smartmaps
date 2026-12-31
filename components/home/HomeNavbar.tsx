"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import HomeBrandLogo from "@/components/home/HomeBrandLogo";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";

const navigation = [
  { key: "beranda", label: "Beranda", href: "/" },
  { key: "organisasi", label: "Struktur Organisasi", href: "/organisasi" },
] as const;

type TabKey = (typeof navigation)[number]["key"];

type HomeNavbarProps = {
  appName: string;
  shortName: string;
  logoUrl: string;
  logoAlt: string;
  portalHref: string;
  portalLabel: string;
};

export default function HomeNavbar({
  appName, shortName, logoUrl, logoAlt, portalHref, portalLabel,
}: HomeNavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const router = useRouter();
  const [compact, setCompact] = useState(false);
  const [previewTab, setPreviewTab] = useState<TabKey | null>(null);
  const [destination, setDestination] = useState<TabKey | null>(null);
  const [isNavigating, startNavigation] = useTransition();
  const tabsRef = useRef<HTMLDivElement>(null);
  const currentTab = isHome ? "beranda" : pathname === "/organisasi" ? "organisasi" : null;
  const indicatorTab = (isNavigating ? destination : previewTab) ?? currentTab;

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      setCompact((wasCompact) => scrollTop > (wasCompact ? 36 : 56));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useLayoutEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) return;
    if (!indicatorTab) {
      delete tabs.dataset.pillReady;
      return;
    }
    const selected = tabs.querySelector<HTMLElement>(`[data-glass-tab="${indicatorTab}"]`);
    if (!selected) return;

    function positionPill() {
      if (!tabs || !selected) return;
      tabs.style.setProperty("--pill-x", `${selected.offsetLeft}px`);
      tabs.style.setProperty("--pill-width", `${selected.offsetWidth}px`);
      tabs.dataset.pillReady = "";
    }

    positionPill();
    const observer = new ResizeObserver(positionPill);
    observer.observe(tabs);
    observer.observe(selected);
    return () => observer.disconnect();
  }, [indicatorTab]);

  return (
    <header className="public-glass-navbar fixed inset-x-0 z-50 mx-auto w-fit" data-compact={compact}>
      <nav aria-label="Navigasi publik" className="liquid-glass public-glass-nav-inner flex min-w-0 items-center justify-between rounded-full">
        <Link href={isHome ? "#beranda" : "/"} className="public-glass-brand flex min-w-0 items-center gap-2 no-underline" onNavigate={() => setPreviewTab(null)}>
          <HomeBrandLogo src={logoUrl} alt={logoAlt} />
          <span className="hidden truncate text-sm font-bold sm:inline">
            <span className="lg:hidden">{shortName}</span>
            <span className="hidden lg:inline">{appName}</span>
          </span>
        </Link>

        <div
          ref={tabsRef}
          className="public-glass-tabs relative flex min-w-0 shrink-0 items-center"
          onPointerLeave={() => setPreviewTab(null)}
        >
          <span className="liquid-glass public-glass-indicator pointer-events-none absolute inset-y-0 rounded-full" aria-hidden />
          {navigation.map(({ key, label, href }, index) => (
            <span className="contents" key={key}>
              {index ? <span className="public-glass-nav-divider" aria-hidden>|</span> : null}
              <Link
                href={isHome && key === "beranda" ? "#beranda" : href}
                data-glass-tab={key}
                aria-current={currentTab === key ? "page" : undefined}
                className="public-glass-tab relative rounded-full font-semibold no-underline"
                onPointerEnter={(event) => { if (event.pointerType !== "touch") setPreviewTab(key); }}
                onNavigate={(event) => {
                  setPreviewTab(null);
                  if (key === currentTab) return;
                  event.preventDefault();
                  setDestination(key);
                  startNavigation(() => router.push(href));
                }}
              >
                {label}
              </Link>
            </span>
          ))}
        </div>

        <div className="public-glass-nav-actions flex shrink-0 items-center gap-1.5">
          <ThemeModeToggle size="middle" shape="circle" className="liquid-glass glass-button public-glass-theme" />
          <Link href={portalHref} className="liquid-glass glass-button public-glass-portal whitespace-nowrap rounded-full font-bold no-underline">
            {portalLabel}
          </Link>
        </div>
      </nav>
    </header>
  );
}
