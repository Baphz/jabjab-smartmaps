"use client";

import { MenuOutlined } from "@ant-design/icons";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import HomeBrandLogo from "@/components/home/HomeBrandLogo";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";

const navigation = [
  { label: "Peta", href: "#peta" },
  { label: "Jadwal", href: "#kalender" },
  { label: "Artikel", href: "#artikel" },
  { label: "Organisasi", href: "/organisasi" },
];

type HomeNavbarProps = {
  appName: string;
  shortName: string;
  logoUrl: string;
  logoAlt: string;
  portalHref: string;
  portalLabel: string;
};

function NavbarLink({ href, ...props }: ComponentPropsWithoutRef<"a"> & { href: string }) {
  return href.startsWith("#") ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

export default function HomeNavbar({
  appName, shortName, logoUrl, logoAlt, portalHref, portalLabel,
}: HomeNavbarProps) {
  const [compact, setCompact] = useState(false);
  const mobileNav = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const update = () => setCompact(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className="smartmaps-landing-nav sticky top-3 z-30 mx-auto w-full max-w-5xl" data-compact={compact}>
      <nav aria-label="Navigasi beranda" className="flex min-w-0 items-center justify-between gap-2 rounded-full border px-2.5 backdrop-blur-md sm:px-3">
        <a href="#beranda" className="flex min-w-0 items-center gap-2 text-sm font-extrabold no-underline sm:gap-2.5">
          <HomeBrandLogo src={logoUrl} alt={logoAlt} />
          <span className="truncate"><span className="md:hidden">{shortName}</span><span className="hidden md:inline">{appName}</span></span>
        </a>
        <div className="hidden items-center gap-1 md:flex">
          {navigation.map(({ label, href }) => (
            <NavbarLink key={href} href={href} className="rounded-full px-3 py-2 text-sm font-semibold no-underline transition-colors home-nav-link">
              {label}
            </NavbarLink>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <ThemeModeToggle size="middle" shape="circle" className="smartmaps-landing-theme" />
          <Link href={portalHref} className="rounded-full border home-nav-control px-3 py-1.5 text-xs font-bold no-underline sm:px-4 sm:text-sm">
            {portalLabel}
          </Link>
          <details ref={mobileNav} className="relative md:hidden" onKeyDown={(event) => {
            if (event.key === "Escape" && mobileNav.current?.open) {
              mobileNav.current.open = false;
              mobileNav.current.querySelector("summary")?.focus();
            }
          }}>
            <summary className="smartmaps-landing-menu-trigger grid size-8 cursor-pointer place-items-center rounded-full border home-nav-control" aria-label="Menu navigasi">
              <MenuOutlined aria-hidden />
            </summary>
            <ul className="absolute right-0 top-11 grid w-44 list-none gap-1 rounded-2xl border home-nav-menu p-2 backdrop-blur-xl">
              {navigation.map(({ label, href }) => (
                <li key={href}><NavbarLink href={href} onClick={() => { if (mobileNav.current) mobileNav.current.open = false; }} className="block rounded-xl px-3 py-2 text-sm font-semibold no-underline home-nav-link">{label}</NavbarLink></li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
