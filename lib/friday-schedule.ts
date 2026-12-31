export const FRIDAY_SCHEDULE_TITLE = "Jum’at Berbagi Ilmu";

export type FridayScheduleItem = {
  id: string;
  date: string;
  topic: string;
  material: string | null;
  materialUrl: string | null;
  zoomUrl: string;
  zoomMeetingId: string | null;
  zoomPasscode: string | null;
  isPublished: boolean;
};

export type PublicFridayScheduleItem = Pick<FridayScheduleItem, "id" | "date" | "topic" | "material"> & {
  link:
    | { kind: "zoom"; url: string; meetingId: string | null; passcode: string | null }
    | { kind: "material"; url: string }
    | null;
};

function parseHttpsUrl(input: unknown) {
  if (typeof input !== "string") return null;
  try {
    const url = new URL(input.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function normalizeMaterialUrl(input: unknown) {
  const url = parseHttpsUrl(input);
  return url && url.href.length <= 2048 ? url.href : null;
}

export function normalizeZoomUrl(input: unknown) {
  const url = parseHttpsUrl(input);
  if (!url) return null;
  const isZoom = ["zoom.us", "zoom.com", "zoomgov.com"].some(
    (domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)
  );
  return isZoom ? url.href : null;
}

export function toPublicFridaySession(item: FridayScheduleItem, todayKey: string): PublicFridayScheduleItem {
  const { id, date, topic, material } = item;
  let link: PublicFridayScheduleItem["link"] = null;
  if (date === todayKey) {
    const url = normalizeZoomUrl(item.zoomUrl);
    if (url) {
      link = {
        kind: "zoom",
        url,
        meetingId: item.zoomMeetingId,
        passcode: item.zoomPasscode,
      };
    }
  } else if (date < todayKey) {
    const url = normalizeMaterialUrl(item.materialUrl);
    if (url) link = { kind: "material", url };
  }
  return { id, date, topic, material, link };
}
