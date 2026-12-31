import "server-only";
import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { formatDateKey } from "@/lib/activity-calendar";
import { toPublicFridaySession, type FridayScheduleItem, type PublicFridayScheduleItem } from "@/lib/friday-schedule";
import { prisma } from "@/lib/prisma";
import { PUBLIC_HOME_TAG } from "@/lib/public-cache";

export function isFridayScheduleTableMissing(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021";
}

function serializeFridaySession(item: Omit<FridayScheduleItem, "date"> & { date: Date }): FridayScheduleItem {
  return {
    id: item.id,
    date: formatDateKey(item.date),
    topic: item.topic,
    material: item.material,
    materialUrl: item.materialUrl,
    zoomUrl: item.zoomUrl,
    zoomMeetingId: item.zoomMeetingId,
    zoomPasscode: item.zoomPasscode,
    isPublished: item.isPublished,
  };
}

const readPublishedFridaySchedule = unstable_cache(
  async () => {
    const rows = await prisma.fridayKnowledgeSession.findMany({
      where: { isPublished: true },
      orderBy: [{ date: "asc" }, { id: "asc" }],
    });
    return rows.map(serializeFridaySession);
  },
  ["public-friday-schedule-with-zoom-details"],
  { tags: [PUBLIC_HOME_TAG], revalidate: 300 }
);

export async function getPublishedFridaySchedule(todayKey: string): Promise<PublicFridayScheduleItem[]> {
  try {
    const rows = await readPublishedFridaySchedule();
    return rows.map((row) => toPublicFridaySession(row, todayKey));
  } catch (error) {
    if (isFridayScheduleTableMissing(error)) return [];
    throw error;
  }
}

export async function getAdminFridaySchedule(): Promise<FridayScheduleItem[] | null> {
  try {
    const rows = await prisma.fridayKnowledgeSession.findMany({
      orderBy: [{ date: "desc" }, { id: "desc" }],
    });
    return rows.map(serializeFridaySession);
  } catch (error) {
    if (isFridayScheduleTableMissing(error)) return null;
    throw error;
  }
}
