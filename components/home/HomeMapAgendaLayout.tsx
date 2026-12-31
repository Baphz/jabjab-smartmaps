"use client";

import {
  ReloadOutlined,
  SearchOutlined,
  PushpinOutlined,
  GlobalOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import { Button, Input, Segmented } from "antd";
import { useMemo, useRef, useState } from "react";
import ActivityCalendar from "@/components/activity/ActivityCalendar";
import UpcomingActivityList from "@/components/activity/UpcomingActivityList";
import SmartMap, { type LabWithTypes, type MapLayerFilter } from "@/components/SmartMap";
import { hasActivityCoordinates, type ActivitySourceItem } from "@/lib/activity-calendar";
import {
  buildLabAreaLabels,
  buildLabSearchText,
  normalizeSearchValue,
} from "@/lib/lab-address";
import { FRIDAY_SCHEDULE_TITLE } from "@/lib/friday-schedule";
import { siteContent } from "@/lib/site-content";

function MapPill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "focus" | "success" | "search";
}) {
  const toneClass = `smartmaps-map-pill smartmaps-map-pill-${tone}`;

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}

type HomeMapAgendaLayoutProps = {
  labs: LabWithTypes[];
  items: ActivitySourceItem[];
  todayKey: string;
  mapTitle?: string;
  regionLabel?: string;
  articlesSlot?: React.ReactNode;
};

function getSearchPriority(lab: LabWithTypes, normalizedQuery: string) {
  const normalizedName = normalizeSearchValue(lab.name);
  const normalizedProvince = normalizeSearchValue(lab.provinceName ?? "");
  const normalizedCity = normalizeSearchValue(lab.cityName ?? "");
  const normalizedDistrict = normalizeSearchValue(lab.districtName ?? "");
  const normalizedVillage = normalizeSearchValue(lab.villageName ?? "");
  const normalizedAddress = normalizeSearchValue(
    `${lab.addressDetail ?? ""} ${lab.address ?? ""}`
  );

  if (normalizedName === normalizedQuery) return 240;
  if (normalizedName.startsWith(normalizedQuery)) return 210;
  if (normalizedVillage === normalizedQuery) return 190;
  if (normalizedDistrict === normalizedQuery) return 180;
  if (normalizedCity === normalizedQuery) return 170;
  if (normalizedProvince === normalizedQuery) return 160;
  if (normalizedVillage.startsWith(normalizedQuery)) return 148;
  if (normalizedDistrict.startsWith(normalizedQuery)) return 138;
  if (normalizedCity.startsWith(normalizedQuery)) return 128;
  if (normalizedProvince.startsWith(normalizedQuery)) return 118;
  if (normalizedName.includes(normalizedQuery)) return 104;
  if (normalizedVillage.includes(normalizedQuery)) return 98;
  if (normalizedDistrict.includes(normalizedQuery)) return 92;
  if (normalizedCity.includes(normalizedQuery)) return 86;
  if (normalizedProvince.includes(normalizedQuery)) return 80;
  if (normalizedAddress.includes(normalizedQuery)) return 62;

  return 0;
}

export default function HomeMapAgendaLayout({
  labs,
  items,
  todayKey,
  mapTitle,
  regionLabel,
  articlesSlot,
}: HomeMapAgendaLayoutProps) {
  const publicHomeContent = siteContent.publicHome;
  const mapSectionRef = useRef<HTMLElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mapLayerFilter, setMapLayerFilter] = useState<MapLayerFilter>("all");
  const [scheduleView, setScheduleView] = useState<"agenda" | "calendar">("agenda");
  const [focusedActivity, setFocusedActivity] = useState<ActivitySourceItem | null>(null);
  const activeAgendaLabIds = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .filter(
              (item) =>
                item.kind === "lab_event" &&
                Boolean(item.labId) &&
                item.endDate >= todayKey
            )
            .map((item) => item.labId)
            .filter((labId): labId is string => Boolean(labId))
        )
      ),
    [items, todayKey]
  );
  const [selectedLabId, setSelectedLabId] = useState<string | null>(null);
  const activeAgendaLabIdSet = useMemo(
    () => new Set(activeAgendaLabIds),
    [activeAgendaLabIds]
  );
  const normalizedSearchQuery = useMemo(
    () => normalizeSearchValue(searchQuery),
    [searchQuery]
  );
  const selectedLabCandidate = useMemo(
    () => labs.find((lab) => lab.id === selectedLabId) ?? null,
    [labs, selectedLabId]
  );
  const searchIndexedLabs = useMemo(
    () =>
      labs.map((lab) => ({
        lab,
        areaLabels: buildLabAreaLabels({
          provinceName: lab.provinceName,
          cityName: lab.cityName,
          cityType: lab.cityType,
          districtName: lab.districtName,
          villageName: lab.villageName,
          villageType: lab.villageType,
        }),
        searchText: buildLabSearchText({
          name: lab.name,
          address: lab.address,
          provinceName: lab.provinceName,
          cityName: lab.cityName,
          cityType: lab.cityType,
          districtName: lab.districtName,
          villageName: lab.villageName,
        }),
      })),
    [labs]
  );
  const matchedSearchEntries = useMemo(() => {
    if (normalizedSearchQuery.length < 2) {
      return [];
    }

    return searchIndexedLabs
      .map((entry) => ({
        ...entry,
        priority: getSearchPriority(entry.lab, normalizedSearchQuery),
      }))
      .filter(
        (entry) =>
          entry.priority > 0 || entry.searchText.includes(normalizedSearchQuery)
      )
      .sort((left, right) => {
        if (right.priority !== left.priority) {
          return right.priority - left.priority;
        }

        return left.lab.name.localeCompare(right.lab.name, "id");
      });
  }, [normalizedSearchQuery, searchIndexedLabs]);
  const searchedLabIds = useMemo(
    () => matchedSearchEntries.map((entry) => entry.lab.id),
    [matchedSearchEntries]
  );
  const effectiveSelectedLabId =
    normalizedSearchQuery &&
    searchedLabIds.length > 0 &&
    selectedLabCandidate &&
    !searchedLabIds.includes(selectedLabCandidate.id)
      ? null
      : selectedLabId;

  const selectedLab = useMemo(
    () => labs.find((lab) => lab.id === effectiveSelectedLabId) ?? null,
    [effectiveSelectedLabId, labs]
  );
  const bestMatchLabId = matchedSearchEntries[0]?.lab.id ?? null;
  const hasSearchFocus = normalizedSearchQuery.length >= 2 && searchedLabIds.length > 0;
  const searchAreaPreview = useMemo(
    () =>
      Array.from(
        new Set(matchedSearchEntries.flatMap((entry) => entry.areaLabels))
      ).slice(0, 3),
    [matchedSearchEntries]
  );
  const mutedLabIds = useMemo(
    () =>
      hasSearchFocus
        ? labs
            .filter((lab) => !searchedLabIds.includes(lab.id))
            .map((lab) => lab.id)
        : [],
    [hasSearchFocus, labs, searchedLabIds]
  );
  const visibleLabs = useMemo(
    () =>
      hasSearchFocus
        ? labs.filter((lab) => searchedLabIds.includes(lab.id))
        : labs,
    [hasSearchFocus, labs, searchedLabIds]
  );
  const layerVisibleLabs = useMemo(() => {
    if (mapLayerFilter === "agenda") {
      return visibleLabs.filter((lab) => activeAgendaLabIdSet.has(lab.id));
    }

    return visibleLabs;
  }, [activeAgendaLabIdSet, mapLayerFilter, visibleLabs]);

  function handleSelectLab(nextLabId: string | null) {
    setFocusedActivity(null);
    setSelectedLabId(nextLabId);
  }

  function handleSelectActivityLocation(item: ActivitySourceItem) {
    setSearchQuery("");
    setMapLayerFilter("all");
    setFocusedActivity(item);
    setSelectedLabId(hasActivityCoordinates(item) ? null : item.labId ?? null);
    mapSectionRef.current?.scrollIntoView({ block: "nearest" });
  }

  function handleResetMapView() {
    setSearchQuery("");
    setFocusedActivity(null);
    setSelectedLabId(null);
    setMapLayerFilter("all");
  }

  function handleChangeMapLayerFilter(nextFilter: MapLayerFilter) {
    setMapLayerFilter(nextFilter);

    if (nextFilter === "lab") {
      setFocusedActivity(null);
      return;
    }

    if (
      nextFilter === "agenda" &&
      selectedLabId &&
      !activeAgendaLabIdSet.has(selectedLabId)
    ) {
      setSelectedLabId(null);
    }
  }

  return (
    <div className="home-content">
      <section id="peta" className="liquid-glass home-panel home-map" aria-labelledby="home-map-title" ref={mapSectionRef}>
        <div className="home-map-toolbar">
          <div className="home-map-toolbar-main">
            <div className="home-section-heading">
              <span className="home-section-icon" aria-hidden>
                <GlobalOutlined />
              </span>
              <div className="min-w-0">
                <h1 id="home-map-title" className="home-section-title">
                  {mapTitle ?? publicHomeContent.sections.mapTitle}
                </h1>
                {regionLabel ? <p className="home-map-region">{regionLabel}</p> : null}
              </div>
            </div>

            <div className="home-search">
              <Input
                className="liquid-glass"
                aria-label={publicHomeContent.map.searchPlaceholder}
                allowClear
                size="middle"
                value={searchQuery}
                prefix={<SearchOutlined aria-hidden />}
                placeholder={publicHomeContent.map.searchPlaceholder}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setFocusedActivity(null);
                  setSelectedLabId(null);
                }}
              />
              {normalizedSearchQuery || focusedActivity || effectiveSelectedLabId ? (
                <Button
                  type="default"
                  size="middle"
                  icon={<ReloadOutlined />}
                  aria-label={publicHomeContent.map.resetLabel}
                  onClick={handleResetMapView}
                  className="liquid-glass glass-button home-reset-button"
                >
                  <span className="home-reset-label">{publicHomeContent.map.resetLabel}</span>
                </Button>
              ) : null}
            </div>
          </div>

          <div className="home-map-status" aria-live="polite">
            {activeAgendaLabIds.length > 0 ? (
              <MapPill tone="success">
                {activeAgendaLabIds.length} {publicHomeContent.map.activeAgendaSuffix}
              </MapPill>
            ) : null}
            {normalizedSearchQuery ? (
              <MapPill tone="search">
                {matchedSearchEntries.length > 0
                  ? `${matchedSearchEntries.length} ${publicHomeContent.map.resultsLabel}`
                  : publicHomeContent.map.noResultsLabel}
              </MapPill>
            ) : null}
            {selectedLab ? (
              <MapPill tone="focus">
                <PushpinOutlined />
                <span className="truncate">
                  {publicHomeContent.map.focusPrefix}: {selectedLab.name}
                </span>
              </MapPill>
            ) : null}
          </div>

          {normalizedSearchQuery && matchedSearchEntries.length > 0 ? (
            <div className="home-search-areas">
              {searchAreaPreview.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1"
                >
                  {label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="home-map-frame">
          <div className="home-map-viewport">
            <SmartMap
              labs={layerVisibleLabs}
              highlightedLabIds={searchedLabIds}
              activeLabIds={activeAgendaLabIds}
              focusedLabIds={searchedLabIds}
              mutedLabIds={mutedLabIds}
              bestMatchLabId={bestMatchLabId}
              focusedActivity={mapLayerFilter === "lab" ? null : focusedActivity}
              selectedLabId={effectiveSelectedLabId}
              onSelectLab={handleSelectLab}
              layerFilter={mapLayerFilter}
              onLayerFilterChange={handleChangeMapLayerFilter}
            />
          </div>
        </div>
      </section>

      <aside className="home-sidebar" aria-label="Jadwal dan artikel">
        <section id="kalender" className="liquid-glass home-panel home-schedule" aria-labelledby="home-schedule-title">
          <div className="home-schedule-header">
            <div className="home-section-heading">
              <span className="home-section-icon" aria-hidden><CalendarOutlined /></span>
              <h2 id="home-schedule-title" className="home-section-title">Jadwal</h2>
            </div>
            <Segmented<"agenda" | "calendar">
              className="liquid-glass"
              aria-label="Tampilan jadwal"
              options={[{ label: "Agenda", value: "agenda" }, { label: "Kalender", value: "calendar" }]}
              value={scheduleView}
              onChange={setScheduleView}
            />
          </div>
          <div className="home-calendar" hidden={scheduleView !== "calendar"}>
            <ActivityCalendar
              items={items}
              title={publicHomeContent.sidebar.calendarTitle}
              description=""
              todayKey={todayKey}
              compact
              hideSummary
              hideNote
              onSelectActivityLocation={handleSelectActivityLocation}
              weekdayLabels={publicHomeContent.calendar.weekdayLabels}
              kindLabels={publicHomeContent.calendar.kinds}
              globalArticleScopeLabel={publicHomeContent.calendar.scopes.globalArticle}
              globalAgendaScopeLabel={publicHomeContent.calendar.scopes.globalAgenda}
              todayLabel={publicHomeContent.calendar.todayLabel}
              detailTitlePrefix={publicHomeContent.calendar.detailPrefix}
              closeLabel={publicHomeContent.calendar.closeLabel}
              emptyDayLabel={publicHomeContent.calendar.emptyDayLabel}
              readArticleLabel={publicHomeContent.calendar.readArticleLabel}
              readRelatedArticleLabel={
                publicHomeContent.calendar.readRelatedArticleLabel
              }
              viewMapLabel={publicHomeContent.calendar.viewMapLabel}
              openMapsLabel={siteContent.publicHome.map.labDetail.openMapsLabel}
            />
          </div>

          <div className="home-agenda" hidden={scheduleView !== "agenda"}>
            <UpcomingActivityList
              items={items}
              description=""
              todayKey={todayKey}
              limit={2}
              compact
              emptyMessage={publicHomeContent.sidebar.emptyAgendaLabel}
              onSelectActivityLocation={handleSelectActivityLocation}
              kindLabels={publicHomeContent.calendar.kinds}
              globalArticleScopeLabel={publicHomeContent.calendar.scopes.globalArticle}
              globalAgendaScopeLabel={publicHomeContent.calendar.scopes.globalAgenda}
              readRelatedArticleLabel={
                publicHomeContent.calendar.readRelatedArticleLabel
              }
              viewMapLabel={publicHomeContent.calendar.viewMapLabel}
            />
          </div>
          <a href="#jumat-berbagi-ilmu" className="liquid-glass glass-button home-friday-link">
            {FRIDAY_SCHEDULE_TITLE} <CalendarOutlined aria-hidden />
          </a>
        </section>
        {articlesSlot}
      </aside>
    </div>
  );
}
