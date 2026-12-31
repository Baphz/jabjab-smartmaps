"use client";

import {
  ApartmentOutlined,
  AppstoreOutlined,
  CalendarOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  GlobalOutlined,
  LogoutOutlined,
  MenuOutlined,
  ScheduleOutlined,
  SettingOutlined,
  TeamOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { App, Button, Drawer } from "antd";
import { useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import HomeBrandLogo from "@/components/home/HomeBrandLogo";
import { FRIDAY_SCHEDULE_TITLE } from "@/lib/friday-schedule";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";

type WorkspaceProps = {
  children: ReactNode;
  isAdmin: boolean;
  hasLab: boolean;
  labName?: string | null;
  appName: string;
  logoUrl: string;
  logoAlt: string;
};

export default function AdminWorkspaceShell({
  children,
  isAdmin,
  hasLab,
  labName,
  appName,
  logoUrl,
  logoAlt,
}: WorkspaceProps) {
  const pathname = usePathname();
  const { signOut } = useClerk();
  const { modal } = App.useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  const groups = [
    {
      title: "Ruang kerja",
      items: [
        { title: "Ringkasan", href: "/admin", icon: AppstoreOutlined },
        ...(isAdmin || hasLab
          ? [{ title: isAdmin ? "Laboratorium" : "Laboratorium Saya", href: "/admin/labs", icon: ExperimentOutlined }]
          : []),
      ],
    },
    {
      title: "Konten",
      items: [
        { title: "Agenda", href: "/admin/events", icon: ScheduleOutlined },
        { title: "Artikel", href: "/admin/articles", icon: FileTextOutlined },
        ...(isAdmin ? [
          { title: "Hari Libur", href: "/admin/holidays", icon: CalendarOutlined },
          { title: FRIDAY_SCHEDULE_TITLE, href: "/admin/jumat-berbagi-ilmu", icon: VideoCameraOutlined },
        ] : []),
      ],
    },
    ...(isAdmin ? [{
      title: "Administrasi",
      items: [
        { title: "Struktur Organisasi", href: "/admin/organisasi", icon: ApartmentOutlined },
        { title: "Akun Lab", href: "/admin/users", icon: TeamOutlined },
        { title: "Pengaturan Aplikasi", href: "/admin/settings", icon: SettingOutlined },
      ],
    }] : []),
  ];
  const activePath = pathname === "/admin/new" || /^\/admin\/[^/]+\/edit$/.test(pathname)
    ? "/admin/labs"
    : pathname;
  const currentPage = groups.flatMap(({ items }) => items).find(({ href }) => href === activePath);
  const role = isAdmin ? "Super Admin" : "Admin Lab";

  function confirmLogout() {
    setMenuOpen(false);
    modal.confirm({
      title: "Keluar dari dashboard?",
      content: "Anda perlu login kembali untuk mengakses dashboard.",
      okText: "Keluar",
      cancelText: "Batal",
      onOk: () => signOut({ redirectUrl: "/login" }),
    });
  }

  const sidebar = (
    <div className="admin-sidebar-inner">
      <Link href="/admin" className="admin-sidebar-brand" onClick={() => setMenuOpen(false)}>
        <HomeBrandLogo src={logoUrl} alt={logoAlt} />
        <span className="min-w-0">
          <strong>{appName}</strong>
          <span>Dashboard admin</span>
        </span>
      </Link>
      <nav aria-label="Navigasi admin" className="admin-sidebar-nav">
        {groups.map(({ title, items }) => (
          <div key={title} className="admin-menu-group">
            <p>{title}</p>
            <ul>
              {items.map(({ title: label, href, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="admin-menu-link"
                    aria-current={href === activePath ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon aria-hidden />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="admin-sidebar-footer">
        <div className="admin-sidebar-role">
          <span className="admin-role-icon"><TeamOutlined aria-hidden /></span>
          <div className="min-w-0">
            <strong>{role}</strong>
            {labName ? <span title={labName}>{labName}</span> : null}
          </div>
        </div>
        <Link href="/" className="admin-menu-link">
          <GlobalOutlined aria-hidden />
          <span>Lihat peta publik</span>
        </Link>
        <button type="button" className="admin-menu-link" onClick={confirmLogout}>
          <LogoutOutlined aria-hidden />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="public-glass-page admin-workspace">
      <div className="public-glass-aurora" aria-hidden />
      <aside className="liquid-glass admin-sidebar">{sidebar}</aside>
      <div className="admin-workspace-main">
        <header className="liquid-glass admin-topbar">
          <div className="admin-topbar-content">
            <div className="admin-topbar-heading">
              <Button
                className="liquid-glass glass-button admin-mobile-nav-trigger"
                aria-label="Buka menu admin"
                aria-expanded={menuOpen}
                icon={<MenuOutlined aria-hidden />}
                onClick={() => setMenuOpen(true)}
              />
              <h1>{currentPage?.title ?? "Dashboard"}</h1>
            </div>
            <ThemeModeToggle className="liquid-glass glass-button" shape="circle" size="middle" />
          </div>
        </header>
        <main className="admin-workspace-content">{children}</main>
      </div>

      <Drawer
        open={menuOpen}
        placement="left"
        size={288}
        title="Menu admin"
        onClose={() => setMenuOpen(false)}
        destroyOnHidden
        rootClassName="admin-glass-drawer"
        classNames={{ header: "admin-drawer-header" }}
        styles={{ body: { padding: 0 } }}
      >
        {sidebar}
      </Drawer>
    </div>
  );
}
