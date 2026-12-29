import "server-only";

import type { Article, HolidayType, MasterHoliday, Prisma, LabEvent } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ActivitySourceItem,
  formatDateKey,
  getCurrentIndonesiaYear,
} from "@/lib/activity-calendar";

export type ActivityQueryArgs = {
  labId?: string | null;
  onlyPublished?: boolean;
  includeInactiveHolidays?: boolean;
  includeArticles?: boolean;
  rangeStart?: Date;
  rangeEnd?: Date;
};

const INDONESIA_UTC_OFFSET = "+07:00";

function dateKeyToIndonesiaBoundaryDate(
  dateKey: string,
  boundary: "start" | "end"
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;

  const time = boundary === "start" ? "00:00:00.000" : "23:59:59.999";
  const date = new Date(`${dateKey}T${time}${INDONESIA_UTC_OFFSET}`);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildDefaultActivityRange(currentYear = getCurrentIndonesiaYear()) {
  return {
    rangeStart:
      dateKeyToIndonesiaBoundaryDate(`${currentYear}-01-01`, "start") ??
      new Date(Date.UTC(currentYear, 0, 1)),
    rangeEnd:
      dateKeyToIndonesiaBoundaryDate(`${currentYear + 1}-12-31`, "end") ??
      new Date(Date.UTC(currentYear + 1, 11, 31, 23, 59, 59, 999)),
  };
}

export function normalizeText(value: unknown) {
  if (typeof value !== "string") return "";
  return value.trim();
}

export function normalizeOptionalText(value: unknown) {
  const normalized = normalizeText(value);
  return normalized || null;
}

export function normalizeDateInput(value: unknown) {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const date = new Date(`${trimmed}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function normalizeDateKeyInput(value: unknown) {
  const date = normalizeDateInput(value);
  return date ? formatDateKey(date) : null;
}

export function dateKeyToUtcDate(dateKey: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;

  const date = new Date(`${dateKey}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function mapHolidayTypeToKind(type: HolidayType): ActivitySourceItem["kind"] {
  if (type === "CUTI_BERSAMA") return "cuti_bersama";
  return "libur_nasional";
}

export function mapLabEventToActivitySource(
  event: LabEvent & {
    lab: { id: string; name: string } | null;
    relatedArticle: { slug: string; title: string; isPublished: boolean } | null;
  }
): ActivitySourceItem {
  return {
    id: event.id,
    kind: "lab_event",
    isGlobal: event.isGlobal,
    title: event.title,
    description: event.description,
    startDate: formatDateKey(event.startDate),
    endDate: formatDateKey(event.endDate),
    timeLabel: event.timeLabel,
    labId: event.isGlobal ? null : event.lab?.id ?? null,
    labName: event.isGlobal ? "Agenda DPW" : event.lab?.name ?? null,
    locationName: event.locationName,
    locationAddress: event.locationAddress,
    addressDetail: event.addressDetail,
    provinceName: event.provinceName,
    cityName: event.cityName,
    cityType: event.cityType,
    districtName: event.districtName,
    villageName: event.villageName,
    villageType: event.villageType,
    eventLatitude: event.latitude ?? null,
    eventLongitude: event.longitude ?? null,
    relatedArticleSlug: event.relatedArticle?.slug ?? null,
    relatedArticleTitle: event.relatedArticle?.title ?? null,
  };
}

export function mapHolidayToActivitySource(
  holiday: Pick<MasterHoliday, "id" | "date" | "name" | "type">
): ActivitySourceItem {
  const dateKey = formatDateKey(holiday.date);

  return {
    id: holiday.id,
    kind: mapHolidayTypeToKind(holiday.type),
    isGlobal: false,
    title: holiday.name,
    description: null,
    startDate: dateKey,
    endDate: dateKey,
    timeLabel: null,
    labId: null,
    labName: null,
    locationName: null,
    locationAddress: null,
    addressDetail: null,
    provinceName: null,
    cityName: null,
    cityType: null,
    districtName: null,
    villageName: null,
    villageType: null,
    eventLatitude: null,
    eventLongitude: null,
    articleSlug: null,
    relatedArticleSlug: null,
    relatedArticleTitle: null,
    coverImageUrl: null,
  };
}

export function mapArticleToActivitySource(
  article: Omit<Article, "contentHtml"> & { lab: { id: string; name: string } | null }
): ActivitySourceItem {
  const dateKey = formatDateKey(article.publishedAt);

  return {
    id: article.id,
    kind: "article",
    isGlobal: article.isGlobal,
    title: article.title,
    description: article.excerpt,
    startDate: dateKey,
    endDate: dateKey,
    timeLabel: null,
    labId: article.isGlobal ? null : article.lab?.id ?? null,
    labName: article.isGlobal ? "Artikel DPW" : article.lab?.name ?? null,
    locationName: null,
    locationAddress: null,
    addressDetail: null,
    provinceName: null,
    cityName: null,
    cityType: null,
    districtName: null,
    villageName: null,
    villageType: null,
    eventLatitude: null,
    eventLongitude: null,
    articleSlug: article.slug,
    relatedArticleSlug: null,
    relatedArticleTitle: null,
    coverImageUrl: article.coverImageUrl,
  };
}

export async function getActivitySources(args: ActivityQueryArgs = {}) {
  const defaultRange = buildDefaultActivityRange();
  const rangeStart = args.rangeStart ?? defaultRange.rangeStart;
  const rangeEnd = args.rangeEnd ?? defaultRange.rangeEnd;
  const includeArticles = args.includeArticles !== false;

  const labWhere: Prisma.LabEventWhereInput = {
    endDate: {
      gte: rangeStart,
    },
    startDate: {
      lte: rangeEnd,
    },
  };

  if (args.onlyPublished) {
    labWhere.isPublished = true;
  }

  if (args.labId) {
    labWhere.OR = [{ labId: args.labId }, { isGlobal: true }];
  }

  const holidayWhere: Prisma.MasterHolidayWhereInput = {
    date: {
      gte: rangeStart,
      lte: rangeEnd,
    },
  };

  if (!args.includeInactiveHolidays) {
    holidayWhere.isActive = true;
  }

  const articleWhere: Prisma.ArticleWhereInput = {
    publishedAt: {
      gte: rangeStart,
      lte: rangeEnd,
    },
  };

  if (args.onlyPublished) {
    articleWhere.isPublished = true;
  }

  if (args.labId) {
    articleWhere.OR = [{ labId: args.labId }, { isGlobal: true }];
  }

  const [events, holidays, articles] = await Promise.all([
    prisma.labEvent.findMany({
      where: labWhere,
      include: {
        lab: {
          select: {
            id: true,
            name: true,
          },
        },
        relatedArticle: {
          select: {
            isPublished: true,
            slug: true,
            title: true,
          },
        },
      },
      orderBy: [{ startDate: "asc" }, { title: "asc" }],
    }),
    prisma.masterHoliday.findMany({
      where: holidayWhere,
      orderBy: [{ date: "asc" }, { name: "asc" }],
    }),
    includeArticles
      ? prisma.article.findMany({
          omit: { contentHtml: true },
          where: articleWhere,
          include: {
            lab: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
        })
      : Promise.resolve([]),
  ]);

  return {
    events,
    holidays,
    articles,
    sources: [
      ...events.map((event) =>
        mapLabEventToActivitySource(
          args.onlyPublished && !event.relatedArticle?.isPublished
            ? { ...event, relatedArticle: null }
            : event
        )
      ),
      ...articles.map(mapArticleToActivitySource),
      ...holidays.map(mapHolidayToActivitySource),
    ],
  };
}
