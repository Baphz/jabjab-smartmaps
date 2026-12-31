"use client";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, Card } from "antd";
import type { ReactNode } from "react";

interface ModalPageLayoutProps {
  title: string;
  children: ReactNode;
  backHref: string;
}

export function ModalPageLayout({ title, children, backHref }: ModalPageLayoutProps) {
  return (
    <Card variant="borderless" className="smartmaps-admin-panel">
      <div className="admin-section-actions mb-5">
        <h2 className="smartmaps-admin-heading">{title}</h2>
        <Button href={backHref} icon={<ArrowLeftOutlined />}>Kembali</Button>
      </div>
      {children}
    </Card>
  );
}
