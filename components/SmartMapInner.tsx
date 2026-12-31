"use client";

import {
  DownOutlined,
  CloseOutlined,
  EnvironmentOutlined,
  GlobalOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import { Card, Drawer, Empty, Grid, Typography } from "antd";
import Image from "next/image";
import L from "leaflet";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import MapAttributionBadge from "@/components/map/MapAttributionBadge";
import { buildGoogleDriveThumbnailUrl, extractGoogleDriveFileId, resolveStoredPhotoUrl } from "@/lib/drive-file";
import { formatActivityRange, type ActivitySourceItem } from "@/lib/activity-calendar";
import {
  buildAdministrativeAddressParts,
  formatCityName,
  formatDistrictName,
  formatProvinceName,
  formatVillageName,
  type LabCityTypeValue,
  type LabVillageTypeValue,
} from "@/lib/lab-address";
import { siteContent } from "@/lib/site-content";
import { getCartoTileUrl } from "@/lib/map-tiles";
import "leaflet/dist/leaflet.css";

const { Paragraph: TypographyParagraph } = Typography;

export type LabTypeDTO = {
  id: string;
  name: string;
};

export type LabWithTypes = {
  id: string;
  name: string;
  address: string;
  addressDetail?: string | null;
  provinceName?: string | null;
  cityName?: string | null;
  cityType?: LabCityTypeValue | null;
  districtName?: string | null;
  villageName?: string | null;
  villageType?: LabVillageTypeValue | null;
  latitude: number;
  longitude: number;
  labPhotoUrl: string;
  head1Name: string | null;
  head1PhotoUrl: string | null;
  head2Name: string | null;
  head2PhotoUrl: string | null;
  types: LabTypeDTO[];
  phone: string | null;
  websiteUrl: string | null;
};

export type SmartMapInnerProps = {
  labs: LabWithTypes[];
  highlightedLabIds?: string[];
  activeLabIds?: string[];
  focusedLabIds?: string[];
  mutedLabIds?: string[];
  bestMatchLabId?: string | null;
  focusedActivity?: ActivitySourceItem | null;
  selectedLabId?: string | null;
  onSelectLab?: (labId: string | null) => void;
  layerFilter?: MapLayerFilter;
  onLayerFilterChange?: (nextFilter: MapLayerFilter) => void;
};

export type MapLayerFilter = "all" | "lab" | "agenda";

function hasValidEventCoordinates(item: ActivitySourceItem | null | undefined) {
  return Boolean(
    item &&
      typeof item.eventLatitude === "number" &&
      Number.isFinite(item.eventLatitude) &&
      typeof item.eventLongitude === "number" &&
      Number.isFinite(item.eventLongitude)
  );
}

function MapViewportController({
  selectedLab,
  focusedActivity,
  labsBounds,
  focusedLabsBounds,
  focusKey,
}: {
  selectedLab: LabWithTypes | null;
  focusedActivity: ActivitySourceItem | null;
  labsBounds: L.LatLngBounds | null;
  focusedLabsBounds: L.LatLngBounds | null;
  focusKey: string;
}) {
  const map = useMap();
  const hasInitializedRef = useRef(false);
  const previousSelectedLabIdRef = useRef<string | null>(null);
  const previousActivityFocusKeyRef = useRef("");
  const previousFocusKeyRef = useRef("");

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function focusOnPoint(position: L.LatLngTuple, zoom: number, duration: number) {
      if (reduceMotion) {
        map.stop();
        map.setView(position, zoom, { animate: false });
        return;
      }

      map.flyTo(position, zoom, { animate: true, duration, easeLinearity: 0.14 });
    }

    function animateToBounds(
      bounds: L.LatLngBounds,
      options: { padding: [number, number]; maxZoom: number; duration?: number }
    ) {
      map.stop();

      if (!hasInitializedRef.current || reduceMotion) {
        map.fitBounds(bounds, {
          padding: options.padding,
          maxZoom: options.maxZoom,
          animate: false,
        });
        return;
      }

      map.flyToBounds(bounds, {
        padding: options.padding,
        maxZoom: options.maxZoom,
        animate: true,
        duration: options.duration ?? 1.08,
        easeLinearity: 0.14,
      });
    }

    const activityFocusKey =
      focusedActivity && hasValidEventCoordinates(focusedActivity)
        ? `${focusedActivity.id}:${focusedActivity.eventLatitude}:${focusedActivity.eventLongitude}`
        : "";

    if (activityFocusKey && focusedActivity && hasValidEventCoordinates(focusedActivity)) {
      if (
        !hasInitializedRef.current ||
        previousActivityFocusKeyRef.current !== activityFocusKey
      ) {
        focusOnPoint([focusedActivity.eventLatitude!, focusedActivity.eventLongitude!], 13, 1.08);
        previousSelectedLabIdRef.current = selectedLab?.id ?? null;
        previousActivityFocusKeyRef.current = activityFocusKey;
        previousFocusKeyRef.current = focusKey;
        hasInitializedRef.current = true;
      }
      return;
    }

    if (selectedLab) {
      focusOnPoint([selectedLab.latitude, selectedLab.longitude], 11, 1.02);
      previousSelectedLabIdRef.current = selectedLab.id;
      previousActivityFocusKeyRef.current = "";
      previousFocusKeyRef.current = focusKey;
      hasInitializedRef.current = true;
      return;
    }

    if (focusKey && focusedLabsBounds) {
      if (
        !hasInitializedRef.current ||
        previousSelectedLabIdRef.current ||
        previousFocusKeyRef.current !== focusKey
      ) {
        animateToBounds(focusedLabsBounds, {
          padding: [52, 52],
          maxZoom: 10,
          duration: 1.04,
        });
        previousSelectedLabIdRef.current = null;
        previousActivityFocusKeyRef.current = "";
        previousFocusKeyRef.current = focusKey;
        hasInitializedRef.current = true;
      }

      return;
    }

    if (!labsBounds) {
      return;
    }

    if (
      !hasInitializedRef.current ||
      previousSelectedLabIdRef.current ||
      previousFocusKeyRef.current ||
      previousActivityFocusKeyRef.current
    ) {
        animateToBounds(labsBounds, {
          padding: [44, 44],
          maxZoom: 8,
          duration: 1.24,
        });
      previousSelectedLabIdRef.current = null;
      previousActivityFocusKeyRef.current = "";
      previousFocusKeyRef.current = "";
      hasInitializedRef.current = true;
    }
  }, [focusKey, focusedActivity, focusedLabsBounds, labsBounds, map, selectedLab]);

  return null;
}

function resolvePhotoUrl(value: string | null): string {
  return resolveStoredPhotoUrl(value);
}

function normalizeWebsiteUrl(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function formatWebsiteDisplay(value: string | null): string | null {
  const normalized = normalizeWebsiteUrl(value);
  if (!normalized) return null;

  try {
    const parsed = new URL(normalized);
    const pathname =
      parsed.pathname && parsed.pathname !== "/"
        ? parsed.pathname.replace(/\/$/, "")
        : "";
    return `${parsed.hostname}${pathname}`;
  } catch {
    return value?.trim() || null;
  }
}

function createLabIcon(
  photoValue: string,
  selected: boolean,
  highlighted: boolean,
  active: boolean,
  muted: boolean,
  bestMatch: boolean
) {
  const photoUrl = resolvePhotoUrl(photoValue);
  const classes = [
    "lab-pin",
    photoUrl ? "" : "lab-pin-dot",
    selected ? "lab-pin-selected" : "",
    active ? "lab-pin-active" : "",
    highlighted ? "lab-pin-search" : "",
    bestMatch ? "lab-pin-best-match" : "",
    muted ? "lab-pin-muted" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const pin = document.createElement("div");
  pin.className = classes;

  if (photoUrl) {
    const driveId = extractGoogleDriveFileId(photoValue)
      ?? /^\/api\/drive-files\/([A-Za-z0-9_-]+)$/.exec(photoUrl)?.[1];
    const photo = document.createElement("img");
    photo.className = "lab-pin-photo";
    photo.alt = "";
    photo.loading = "lazy";
    photo.decoding = "async";
    if (driveId) {
      photo.addEventListener("error", () => { photo.src = photoUrl; }, { once: true });
    }
    photo.src = driveId ? buildGoogleDriveThumbnailUrl(driveId, 128) : photoUrl;
    pin.append(photo);
  }

  return L.divIcon({
    className: "",
    html: pin,
    iconSize: [42, 54],
    iconAnchor: [21, 50],
    popupAnchor: [0, -42],
  });
}

function createActivityFocusIcon() {
  return L.divIcon({
    className: "",
    html: `
      <div class="activity-focus-marker">
        <div class="activity-focus-pin">
          <div class="activity-focus-pin-core"></div>
        </div>
      </div>
    `,
    iconSize: [44, 54],
    iconAnchor: [22, 50],
  });
}

function getLabTypePillClass(name: string) {
  const normalized = name.toUpperCase();

  if (normalized === "RS") return "border-sky-200 bg-sky-50 text-sky-700";
  if (normalized === "LABKESMAS") return "border-stone-200 bg-stone-100 text-stone-700";
  return "border-slate-200 bg-slate-100 text-slate-700";
}

function PhotoFrame({
  src,
  alt,
  width,
  height,
  aspectRatio,
  rounded = 18,
}: {
  src: string;
  alt: string;
  width: number | string;
  height?: number | string;
  aspectRatio?: string;
  rounded?: number;
}) {
  if (!src) {
    return (
      <div
        className="smartmaps-photo-frame-empty"
        style={{
          width,
          height,
          aspectRatio,
          borderRadius: rounded,
        }}
      >
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={false} />
      </div>
    );
  }

  return (
    <div
      className="smartmaps-photo-frame"
      style={{
        position: "relative",
        width,
        height,
        aspectRatio,
        overflow: "hidden",
        borderRadius: rounded,
      }}
    >
      <Image src={src} alt={alt} fill unoptimized className="object-cover" />
    </div>
  );
}

function MapPopupCard({
  variant,
  eyebrow,
  title,
  subtitle,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  variant: "lab" | "event";
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  primaryHref?: string | null;
  primaryLabel?: string | null;
  secondaryHref?: string | null;
  secondaryLabel?: string | null;
}) {
  return (
    <div className={`smartmaps-map-popup-card smartmaps-map-popup-card-${variant}`}>
      {eyebrow ? <div className="smartmaps-map-popup-eyebrow">{eyebrow}</div> : null}
      <div className="smartmaps-map-popup-title" title={title}>
        {title}
      </div>
      {subtitle ? <div className="smartmaps-map-popup-subtitle">{subtitle}</div> : null}
      {primaryHref || secondaryHref ? (
        <div className="smartmaps-map-popup-actions">
          {primaryHref && primaryLabel ? (
            <a
              href={primaryHref}
              target={primaryHref.startsWith("http") ? "_blank" : undefined}
              rel={primaryHref.startsWith("http") ? "noreferrer" : undefined}
              className="smartmaps-map-popup-action smartmaps-map-popup-action-primary"
            >
              {primaryLabel}
            </a>
          ) : null}
          {secondaryHref && secondaryLabel ? (
            <a
              href={secondaryHref}
              target={secondaryHref.startsWith("http") ? "_blank" : undefined}
              rel={secondaryHref.startsWith("http") ? "noreferrer" : undefined}
              className="smartmaps-map-popup-action"
            >
              {secondaryLabel}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function DetailSection({
  eyebrow,
  children,
  className = "",
}: {
  eyebrow: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      size="small"
      variant="borderless"
      className={`smartmaps-detail-section ${className}`}
      style={{
        border: "1px solid var(--border)",
        background: "var(--surface)",
      }}
    >
      <div className="smartmaps-detail-section-eyebrow">{eyebrow}</div>
      {children}
    </Card>
  );
}

function DetailInfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="smartmaps-detail-info-row flex items-start gap-2.5 rounded-[18px] border px-3 py-2.5"
      style={{
        borderColor: "var(--border)",
        background: "var(--surface-strong)",
      }}
    >
      <div className="smartmaps-detail-info-icon mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-[15px] text-slate-500">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="smartmaps-detail-info-label text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          {label}
        </div>
        <div className="smartmaps-detail-info-value mt-1 break-words text-[13px] font-medium leading-5 text-slate-900">
          {children}
        </div>
      </div>
    </div>
  );
}

function StructurePersonCard({
  photoUrl,
  name,
  role,
  roleClassName,
  emptyLabel = "Belum diisi",
}: {
  photoUrl: string;
  name: string | null;
  role: string;
  roleClassName: string;
  emptyLabel?: string;
}) {
  const displayName = name?.trim() || emptyLabel;

  return (
    <div className="smartmaps-map-person rounded-[18px] border border-slate-200 bg-slate-50/80 p-4">
      <div className="smartmaps-map-person-content flex h-full flex-col items-center text-center">
        <PhotoFrame
          src={photoUrl}
          alt={displayName}
          width={96}
          height={96}
          rounded={999}
        />

        <div className="smartmaps-map-person-name mt-3 min-h-[68px] w-full">
          <div
            className="mx-auto max-w-[220px] overflow-hidden text-[14px] font-semibold leading-5 text-slate-900"
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
            }}
            title={displayName}
          >
            {displayName}
          </div>
        </div>

        <span
          className={`mt-auto inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${roleClassName}`}
        >
          {role}
        </span>
      </div>
    </div>
  );
}

export default function SmartMapInner({
  labs,
  highlightedLabIds = [],
  activeLabIds = [],
  focusedLabIds = [],
  mutedLabIds = [],
  bestMatchLabId = null,
  focusedActivity = null,
  selectedLabId,
  onSelectLab,
  layerFilter = "all",
  onLayerFilterChange,
}: SmartMapInnerProps) {
  const mapContent = siteContent.publicHome.map;
  const [isMapReady, setIsMapReady] = useState(false);
  const [internalSelectedLabId, setInternalSelectedLabId] = useState<string | null>(
    null
  );
  const mapInstanceRef = useRef<L.Map | null>(null);
  const focusedActivityMarkerRef = useRef<L.Marker | null>(null);
  const selectedLabMarkerRef = useRef<L.Marker | null>(null);
  const screens = Grid.useBreakpoint();
  const isDesktop = screens.lg === true;
  const mobileSummaryRef = useRef<HTMLElement>(null);
  const mobileDetailId = useId();
  const [expandedLabId, setExpandedLabId] = useState<string | null>(null);
  const isControlled = selectedLabId !== undefined;
  const activeSelectedLabId = isControlled
    ? selectedLabId ?? null
    : internalSelectedLabId;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setIsMapReady(true);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const labsBounds = useMemo(() => {
    if (labs.length === 0) return null;

    return L.latLngBounds(
      labs.map((lab) => [lab.latitude, lab.longitude] as [number, number])
    );
  }, [labs]);

  const selectedLab = useMemo(
    () => labs.find((lab) => lab.id === activeSelectedLabId) ?? null,
    [activeSelectedLabId, labs]
  );
  const focusedLabsBounds = useMemo(() => {
    if (focusedLabIds.length === 0) return null;

    const focusedLabs = labs.filter((lab) => focusedLabIds.includes(lab.id));
    if (focusedLabs.length === 0) return null;

    return L.latLngBounds(
      focusedLabs.map((lab) => [lab.latitude, lab.longitude] as [number, number])
    );
  }, [focusedLabIds, labs]);
  const focusKey = useMemo(() => focusedLabIds.join("|"), [focusedLabIds]);
  const highlightedLabIdSet = useMemo(
    () => new Set(highlightedLabIds),
    [highlightedLabIds]
  );
  const mutedLabIdSet = useMemo(() => new Set(mutedLabIds), [mutedLabIds]);
  const hasFocusedActivityCoordinates =
    layerFilter !== "lab" && hasValidEventCoordinates(focusedActivity);
  const visibleFocusedActivity =
    layerFilter !== "lab" ? focusedActivity : null;
  const visibleActiveLabIdSet = useMemo(
    () => new Set(layerFilter === "lab" ? [] : activeLabIds),
    [activeLabIds, layerFilter]
  );
  const tileLayerUrl = getCartoTileUrl("voyager");
  const selectedLabAreaDetails = useMemo(() => {
    if (!selectedLab) return [];

    const cityDisplay = formatCityName(selectedLab.cityName, selectedLab.cityType);

    return [
      {
        label:
          selectedLab.villageType === "DESA" ? "Desa" : "Kelurahan",
        value: formatVillageName(selectedLab.villageName),
      },
      {
        label: "Kecamatan",
        value: selectedLab.districtName
          ? formatDistrictName(selectedLab.districtName)
          : "",
      },
      {
        label:
          selectedLab.cityType === "KOTA"
            ? "Kota"
            : selectedLab.cityType === "KABUPATEN"
              ? "Kabupaten"
              : "Kabupaten / Kota",
        value:
          selectedLab.cityType === "KOTA" || selectedLab.cityType === "KABUPATEN"
            ? cityDisplay.replace(/^(Kabupaten|Kota)\s+/i, "")
            : cityDisplay,
      },
      {
        label: "Provinsi",
        value: selectedLab.provinceName
          ? formatProvinceName(selectedLab.provinceName)
          : "",
      },
    ].filter((item) => item.value);
  }, [selectedLab]);
  const selectedLabAddressLead = selectedLab
    ? selectedLab.addressDetail?.trim() || selectedLab.address
    : "";
  const selectedLabNavigationUrl = selectedLab
    ? `https://www.google.com/maps/search/?api=1&query=${selectedLab.latitude},${selectedLab.longitude}`
    : null;
  const selectedLabLocation = selectedLab
    ? [formatCityName(selectedLab.cityName, selectedLab.cityType), formatProvinceName(selectedLab.provinceName)]
      .filter(Boolean).join(" · ") || selectedLabAddressLead
    : "";
  const isProfileExpanded = Boolean(selectedLab && expandedLabId === selectedLab.id);
  const focusedActivityNavigationUrl =
    visibleFocusedActivity && hasFocusedActivityCoordinates
      ? `https://www.google.com/maps/search/?api=1&query=${visibleFocusedActivity.eventLatitude},${visibleFocusedActivity.eventLongitude}`
      : null;
  const focusedActivityArticleUrl =
    visibleFocusedActivity?.relatedArticleSlug
      ? `/artikel/${visibleFocusedActivity.relatedArticleSlug}`
      : null;
  const focusedActivityAreaParts = useMemo(
    () =>
      visibleFocusedActivity
        ? buildAdministrativeAddressParts({
            provinceName: visibleFocusedActivity.provinceName,
            cityName: visibleFocusedActivity.cityName,
            cityType: visibleFocusedActivity.cityType,
            districtName: visibleFocusedActivity.districtName,
            villageName: visibleFocusedActivity.villageName,
            villageType: visibleFocusedActivity.villageType,
          })
        : [],
    [visibleFocusedActivity]
  );
  const focusedActivityTitle = visibleFocusedActivity?.locationName ||
    visibleFocusedActivity?.title || mapContent.defaultAgendaLocationLabel;
  const focusedActivitySubtitle = visibleFocusedActivity ? [
    formatActivityRange(
      visibleFocusedActivity.startDate,
      visibleFocusedActivity.endDate,
      visibleFocusedActivity.timeLabel
    ),
    visibleFocusedActivity.addressDetail ||
      visibleFocusedActivity.locationAddress ||
      focusedActivityAreaParts[0],
  ].filter(Boolean).join(" • ") : "";
  const mobileSelectionId = hasFocusedActivityCoordinates ? visibleFocusedActivity?.id : selectedLab?.id;

  useEffect(() => {
    if (isDesktop || !mobileSelectionId) return;
    const summary = mobileSummaryRef.current;
    if (summary && summary.getBoundingClientRect().bottom > window.innerHeight) {
      summary.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }, [isDesktop, mobileSelectionId]);

  useEffect(() => {
    if (!isDesktop || !visibleFocusedActivity || !hasFocusedActivityCoordinates) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      focusedActivityMarkerRef.current?.openPopup();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [visibleFocusedActivity, hasFocusedActivityCoordinates, isDesktop]);

  useEffect(() => {
    if (!isDesktop || !selectedLab || hasFocusedActivityCoordinates) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      selectedLabMarkerRef.current?.openPopup();
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [hasFocusedActivityCoordinates, isDesktop, selectedLab]);

  function handleSelectLab(nextLabId: string | null) {
    if (nextLabId !== activeSelectedLabId) setExpandedLabId(null);
    if (!isControlled) {
      setInternalSelectedLabId(nextLabId);
    }

    onSelectLab?.(nextLabId);
  }

  function handleLayerFilterClick(target: Exclude<MapLayerFilter, "all">) {
    if (!onLayerFilterChange) return;
    onLayerFilterChange(layerFilter === target ? "all" : target);
  }

  const detailContent = selectedLab ? (
    <div className="flex flex-col gap-3">
      <DetailSection eyebrow={mapContent.labDetail.photoSectionTitle} className="smartmaps-map-detail-photo">
        <PhotoFrame
          src={resolvePhotoUrl(selectedLab.labPhotoUrl)}
          alt={selectedLab.name}
          width="100%"
          aspectRatio="4 / 3"
          rounded={18}
        />
      </DetailSection>

      <DetailSection eyebrow={mapContent.labDetail.structureSectionTitle}>
        <div className="grid gap-3 md:grid-cols-2">
          <StructurePersonCard
            photoUrl={resolvePhotoUrl(selectedLab.head1PhotoUrl)}
            name={selectedLab.head1Name}
            role={mapContent.labDetail.headRoleLabel}
            roleClassName="smartmaps-role-pill smartmaps-role-pill-head"
            emptyLabel={mapContent.labDetail.emptyValueLabel}
          />

          <StructurePersonCard
            photoUrl={resolvePhotoUrl(selectedLab.head2PhotoUrl)}
            name={selectedLab.head2Name}
            role={mapContent.labDetail.adminRoleLabel}
            roleClassName="smartmaps-role-pill smartmaps-role-pill-tu"
            emptyLabel={mapContent.labDetail.emptyValueLabel}
          />
        </div>
      </DetailSection>

      <DetailSection eyebrow={mapContent.labDetail.contactSectionTitle}>
        <div className="flex flex-col gap-2">
          <DetailInfoRow
            icon={<PhoneOutlined />}
            label={mapContent.labDetail.phoneLabel}
          >
            {selectedLab.phone ? (
              <a
                href={`tel:${selectedLab.phone.replace(/\s+/g, "")}`}
                className="text-slate-900"
              >
                {selectedLab.phone}
              </a>
            ) : (
              <span className="font-normal text-slate-500">{mapContent.labDetail.emptyValueLabel}</span>
            )}
          </DetailInfoRow>

          <DetailInfoRow
            icon={<GlobalOutlined />}
            label={mapContent.labDetail.websiteLabel}
          >
            {selectedLab.websiteUrl ? (
              <a
                href={normalizeWebsiteUrl(selectedLab.websiteUrl) ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="block break-all text-slate-900"
                title={normalizeWebsiteUrl(selectedLab.websiteUrl) ?? selectedLab.websiteUrl}
              >
                {formatWebsiteDisplay(selectedLab.websiteUrl) ?? selectedLab.websiteUrl}
              </a>
            ) : (
              <span className="font-normal text-slate-500">{mapContent.labDetail.emptyValueLabel}</span>
            )}
          </DetailInfoRow>

          <DetailInfoRow
            icon={<EnvironmentOutlined />}
            label={mapContent.labDetail.coordinatesLabel}
          >
            <span className="text-slate-900">
              {selectedLab.latitude}, {selectedLab.longitude}
            </span>
          </DetailInfoRow>

          <DetailInfoRow
            icon={<EnvironmentOutlined />}
            label={mapContent.labDetail.locationAccessLabel}
          >
            {selectedLabNavigationUrl ? (
              <a
                href={selectedLabNavigationUrl}
                target="_blank"
                rel="noreferrer"
                className="text-slate-900"
              >
                {mapContent.labDetail.openMapsLabel}
              </a>
            ) : (
              <span className="font-normal text-slate-500">{mapContent.labDetail.unavailableValueLabel}</span>
            )}
          </DetailInfoRow>
        </div>
      </DetailSection>

      <DetailSection eyebrow={mapContent.labDetail.profileEyebrow}>
        <div className="space-y-2.5">
          {selectedLab.types.length > 0 ? (
            <div
              className="smartmaps-detail-summary-card rounded-[18px] border px-3.5 py-3"
              style={{
                borderColor: "var(--border)",
                background: "var(--surface-strong)",
              }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Jenis Laboratorium
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedLab.types.map((type) => (
                  <span
                    key={type.id}
                    className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getLabTypePillClass(type.name)}`}
                  >
                    {type.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {selectedLabAddressLead ? (
            <div
              className="smartmaps-detail-summary-card rounded-[18px] border px-3.5 py-3"
              style={{
                borderColor: "var(--border)",
                background: "var(--surface-strong)",
              }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                Alamat Utama
              </div>
              <TypographyParagraph
                ellipsis={{ rows: 4 }}
                style={{
                  margin: "6px 0 0",
                  fontSize: 13.5,
                  lineHeight: 1.65,
                  color: "var(--foreground)",
                }}
              >
                {selectedLabAddressLead}
              </TypographyParagraph>
            </div>
          ) : null}

          {selectedLabAreaDetails.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {selectedLabAreaDetails.map((item) => (
                <div
                  key={item.label}
                  className="smartmaps-detail-summary-card rounded-[16px] border px-3 py-2.5"
                  style={{
                    borderColor: "var(--border)",
                    background: "color-mix(in srgb, var(--surface-muted) 72%, var(--surface-strong))",
                  }}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {item.label}
                  </div>
                  <div className="mt-1 text-[13px] font-semibold leading-5 text-slate-900">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </DetailSection>
    </div>
  ) : null;

  return (
    <div className="smartmaps-map-layout">
      <div className="smartmaps-map-stage">
        <div className="smartmaps-map-legend-wrap pointer-events-none absolute bottom-3 left-3 z-500">
          <div className="rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 text-xs text-slate-600 shadow-[0_10px_30px_rgba(15,23,42,0.08)] backdrop-blur">
            <span className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleLayerFilterClick("lab")}
                aria-pressed={layerFilter !== "agenda"}
                className={`smartmaps-map-legend-chip pointer-events-auto ${layerFilter !== "agenda" ? "smartmaps-map-legend-chip-active smartmaps-map-legend-chip-lab" : "smartmaps-map-legend-chip-inactive"}`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-(--map-lab-red)" />
                {mapContent.legend.labLocation}
              </button>
              <button
                type="button"
                onClick={() => handleLayerFilterClick("agenda")}
                aria-pressed={layerFilter !== "lab"}
                className={`smartmaps-map-legend-chip pointer-events-auto ${layerFilter !== "lab" ? "smartmaps-map-legend-chip-active smartmaps-map-legend-chip-agenda" : "smartmaps-map-legend-chip-inactive"}`}
              >
                <span className="map-legend-pulse map-legend-pulse-active" />
                {mapContent.legend.activeAgenda}
              </button>
              {highlightedLabIds.length > 0 ? (
                <span className="inline-flex items-center gap-2">
                  <span className="map-legend-pulse map-legend-pulse-search" />
                  {mapContent.legend.searchResults}
                </span>
              ) : null}
              {hasFocusedActivityCoordinates ? (
                <span className="inline-flex items-center gap-2">
                  <span className="map-legend-pulse map-legend-pulse-event" />
                  {mapContent.legend.agendaLocation}
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="home-map-viewport relative">
          <div className="smartmaps-map-attribution-wrap pointer-events-none absolute bottom-3 right-3 z-500">
            <MapAttributionBadge />
          </div>

          {isMapReady ? (
            <MapContainer
              key="smart-map-canvas"
              ref={(map) => {
                mapInstanceRef.current = map ?? null;
              }}
              center={[-6.9, 107.45]}
              zoom={8}
              minZoom={6}
              maxZoom={18}
              attributionControl={false}
              scrollWheelZoom={false}
              zoomControl={false}
              className="h-full w-full"
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
                url={tileLayerUrl}
              />
              <ZoomControl position="topright" />
              <MapViewportController
                selectedLab={selectedLab}
                focusedActivity={focusedActivity}
                labsBounds={labsBounds}
                focusedLabsBounds={focusedLabsBounds}
                focusKey={focusKey}
              />

              {hasFocusedActivityCoordinates && visibleFocusedActivity ? (
                <Marker
                  key={`activity-focus:${visibleFocusedActivity.id}:${visibleFocusedActivity.eventLatitude}:${visibleFocusedActivity.eventLongitude}`}
                  ref={(marker) => {
                    focusedActivityMarkerRef.current = marker;
                  }}
                  position={[visibleFocusedActivity.eventLatitude!, visibleFocusedActivity.eventLongitude!]}
                  icon={createActivityFocusIcon()}
                  zIndexOffset={1200}
                >
                  {isDesktop ? <Popup
                    className="smartmaps-map-popup smartmaps-map-popup-event"
                    autoPan={false}
                    closeButton={false}
                    offset={[0, -34]}
                    minWidth={220}
                    maxWidth={280}
                  >
                    <MapPopupCard
                      variant="event"
                      eyebrow={siteContent.publicHome.sidebar.agendaTitle}
                      title={focusedActivityTitle}
                      subtitle={focusedActivitySubtitle}
                      primaryHref={focusedActivityNavigationUrl}
                      primaryLabel={mapContent.labDetail.openMapsLabel}
                      secondaryHref={focusedActivityArticleUrl}
                      secondaryLabel={
                        focusedActivityArticleUrl
                          ? siteContent.publicHome.calendar.readRelatedArticleLabel
                          : null
                      }
                    />
                  </Popup> : null}
                </Marker>
              ) : null}

              {labs.map((lab) => {
                const isSelected = activeSelectedLabId === lab.id;
                const isHighlighted = highlightedLabIdSet.has(lab.id);
                const isActive = visibleActiveLabIdSet.has(lab.id);
                const isMuted = mutedLabIdSet.has(lab.id);
                const isBestMatch = bestMatchLabId === lab.id;
                const zIndexOffset = isSelected
                  ? 960
                  : isBestMatch
                    ? 760
                    : isHighlighted
                      ? 640
                      : isActive
                        ? 520
                        : isMuted
                          ? -120
                          : 0;

                return (
                  <Marker
                    key={`${lab.id}:${isSelected ? "selected" : "idle"}:${isHighlighted ? "search" : "no-search"}:${isBestMatch ? "best" : "regular"}:${isActive ? "active" : "no-active"}:${isMuted ? "muted" : "normal"}`}
                    ref={(marker) => {
                      if (isSelected) {
                        selectedLabMarkerRef.current = marker;
                      }
                    }}
                    title={lab.name}
                    position={[lab.latitude, lab.longitude]}
                    icon={createLabIcon(
                      lab.labPhotoUrl,
                      isSelected,
                      isHighlighted,
                      isActive,
                      isMuted,
                      isBestMatch
                    )}
                    zIndexOffset={zIndexOffset}
                    eventHandlers={{
                      click: () => handleSelectLab(lab.id),
                    }}
                  >
                    {isDesktop && isSelected && !hasFocusedActivityCoordinates ? (
                      <Popup
                        className="smartmaps-map-popup smartmaps-map-popup-selected"
                        autoPan={false}
                        closeButton={false}
                        offset={[0, -34]}
                        minWidth={220}
                        maxWidth={280}
                      >
                        <MapPopupCard
                          variant="lab"
                          eyebrow={mapContent.detailDrawerTitle}
                          title={lab.name}
                          subtitle={
                            buildAdministrativeAddressParts({
                              provinceName: lab.provinceName,
                              cityName: lab.cityName,
                              cityType: lab.cityType,
                              districtName: lab.districtName,
                              villageName: lab.villageName,
                              villageType: lab.villageType,
                            })
                              .slice(0, 2)
                              .join(" • ") || null
                          }
                          primaryHref={`https://www.google.com/maps/search/?api=1&query=${lab.latitude},${lab.longitude}`}
                          primaryLabel={mapContent.labDetail.openMapsLabel}
                        />
                      </Popup>
                    ) : null}
                  </Marker>
                );
              })}
            </MapContainer>
          ) : (
            <div className="h-full w-full bg-slate-50" />
          )}
        </div>
      </div>

      {!isDesktop && selectedLab && !hasFocusedActivityCoordinates ? (
        <div className="smartmaps-map-mobile-selection">
          <section className="liquid-glass smartmaps-map-mobile-summary" ref={mobileSummaryRef} aria-labelledby={`${mobileDetailId}-title`}>
            <div className="smartmaps-map-mobile-summary-header">
              <div aria-live="polite">
                <h2 id={`${mobileDetailId}-title`}>{selectedLab.name}</h2>
                {selectedLabLocation ? <p>{selectedLabLocation}</p> : null}
              </div>
              <button type="button" className="liquid-glass glass-button smartmaps-map-mobile-close"
                aria-label="Tutup ringkasan laboratorium" onClick={() => handleSelectLab(null)}>
                <CloseOutlined aria-hidden />
              </button>
            </div>
            <div className="smartmaps-map-mobile-actions">
              <button type="button" className="liquid-glass glass-button smartmaps-map-mobile-profile"
                aria-expanded={isProfileExpanded} aria-controls={mobileDetailId}
                onClick={() => setExpandedLabId(isProfileExpanded ? null : selectedLab.id)}>
                {isProfileExpanded ? "Tutup profil" : "Lihat profil"} <DownOutlined aria-hidden />
              </button>
              <a className="liquid-glass glass-button" href={selectedLabNavigationUrl ?? undefined}
                target="_blank" rel="noreferrer" aria-label={mapContent.labDetail.openMapsLabel}>
                <EnvironmentOutlined aria-hidden /> Google Maps
              </a>
            </div>
          </section>
          <div id={mobileDetailId} className="smartmaps-map-mobile-detail" hidden={!isProfileExpanded}>
            {isProfileExpanded ? detailContent : null}
          </div>
        </div>
      ) : null}

      {!isDesktop && hasFocusedActivityCoordinates ? (
        <section className="liquid-glass smartmaps-map-mobile-summary" ref={mobileSummaryRef} aria-labelledby={`${mobileDetailId}-agenda`}>
          <div className="smartmaps-map-mobile-summary-header">
            <div aria-live="polite">
              <h2 id={`${mobileDetailId}-agenda`}>{focusedActivityTitle}</h2>
              {focusedActivitySubtitle ? <p>{focusedActivitySubtitle}</p> : null}
            </div>
            <button type="button" className="liquid-glass glass-button smartmaps-map-mobile-close"
              aria-label="Tutup ringkasan agenda" onClick={() => handleSelectLab(null)}>
              <CloseOutlined aria-hidden />
            </button>
          </div>
          <div className="smartmaps-map-mobile-actions">
            {focusedActivityNavigationUrl ? (
              <a className="liquid-glass glass-button" href={focusedActivityNavigationUrl}
                target="_blank" rel="noreferrer" aria-label={mapContent.labDetail.openMapsLabel}>
                <EnvironmentOutlined aria-hidden /> Google Maps
              </a>
            ) : null}
            {focusedActivityArticleUrl ? (
              <a className="liquid-glass glass-button" href={focusedActivityArticleUrl}>
                {siteContent.publicHome.calendar.readRelatedArticleLabel}
              </a>
            ) : null}
          </div>
        </section>
      ) : null}

      {isDesktop && selectedLab ? (
        <Drawer
          className="smartmaps-detail-drawer"
          open={Boolean(selectedLab)}
          onClose={() => handleSelectLab(null)}
          title={
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {mapContent.detailDrawerTitle}
              </div>
              <div
                className="mt-0.5 overflow-hidden text-[15px] font-semibold leading-5 text-slate-950"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                }}
                title={selectedLab.name}
              >
                {selectedLab.name}
              </div>
            </div>
          }
          closeIcon={<CloseOutlined />}
          placement="left"
          size={430}
          mask={false}
          styles={{
            header: {
              padding: "14px 18px",
              borderBottom: "1px solid var(--border)",
              background: "var(--surface)",
            },
            body: {
              padding: 16,
              background: "var(--surface-muted)",
            },
          }}
        >
          {detailContent}
        </Drawer>
      ) : null}
    </div>
  );
}
