"use client";

import { Spin } from "antd";
import dynamic from "next/dynamic";
import { siteContent } from "@/lib/site-content";
import type { SmartMapInnerProps } from "./SmartMapInner";

const SmartMapInner = dynamic(() => import("./SmartMapInner"), {
  ssr: false,
  loading: () => (
    <div className="home-map-viewport flex w-full items-center justify-center">
      <Spin description={siteContent.publicHome.map.loadingLabel} size="large" />
    </div>
  ),
});

export type { LabTypeDTO, LabWithTypes, MapLayerFilter } from "./SmartMapInner";

export default function SmartMap(props: SmartMapInnerProps) {
  return (
    <SmartMapInner {...props} />
  );
}
