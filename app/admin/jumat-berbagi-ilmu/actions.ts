"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { dateKeyToUtcDate } from "@/lib/activity-server";
import { requireAdminPageAccess } from "@/lib/clerk-auth";
import { normalizeMaterialUrl, normalizeZoomUrl } from "@/lib/friday-schedule";
import { isFridayScheduleTableMissing } from "@/lib/friday-schedule-server";
import { prisma } from "@/lib/prisma";
import { invalidatePublicHome } from "@/lib/public-cache";

const route = "/admin/jumat-berbagi-ilmu";

function updateScheduleViews() {
  invalidatePublicHome();
  revalidatePath(route);
}

function handleScheduleError(error: unknown) {
  if (isFridayScheduleTableMissing(error)) {
    return { error: "Penyimpanan jadwal belum tersedia." };
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return { error: "Jadwal sudah tidak tersedia." };
  }
  console.error("Pengelolaan jadwal Jum’at Berbagi Ilmu gagal.", error);
  return { error: "Gagal memperbarui jadwal. Coba lagi." };
}

export async function saveFridaySession(input: {
  id?: string;
  date: string;
  topic: string;
  material?: string;
  materialUrl?: string;
  zoomUrl: string;
  zoomMeetingId?: string;
  zoomPasscode?: string;
  isPublished: boolean;
}) {
  await requireAdminPageAccess();

  const dateKey = typeof input?.date === "string" ? input.date.trim() : "";
  const date = dateKeyToUtcDate(dateKey);
  const topic = typeof input?.topic === "string" ? input.topic.trim() : "";
  const material = typeof input?.material === "string" ? input.material.trim() : "";
  const materialLink = typeof input?.materialUrl === "string" ? input.materialUrl.trim() : "";
  const materialUrl = normalizeMaterialUrl(materialLink);
  const zoomUrl = normalizeZoomUrl(input?.zoomUrl);
  const zoomMeetingId = typeof input?.zoomMeetingId === "string" ? input.zoomMeetingId.trim() : "";
  const zoomPasscode = typeof input?.zoomPasscode === "string" ? input.zoomPasscode.trim() : "";

  if (!date || date.toISOString().slice(0, 10) !== dateKey) return { error: "Tanggal tidak valid." };
  if (!topic || topic.length > 180) return { error: "Isi tema dengan maksimal 180 karakter." };
  if (material.length > 1500) return { error: "Materi maksimal 1.500 karakter." };
  if (!zoomUrl || zoomUrl.length > 2048) return { error: "Masukkan tautan Zoom HTTPS yang valid." };
  if (materialLink && !materialUrl) return { error: "Masukkan tautan materi HTTPS yang valid." };
  if (zoomMeetingId && (zoomMeetingId.length > 24 || !/^\d+(?:[ -]\d+)*$/.test(zoomMeetingId))) {
    return { error: "Meeting ID hanya boleh berisi angka, spasi, atau tanda hubung." };
  }
  if (zoomPasscode.length > 64) return { error: "Passcode Zoom maksimal 64 karakter." };

  const data = {
    date,
    topic,
    material: material || null,
    materialUrl,
    zoomUrl,
    zoomMeetingId: zoomMeetingId || null,
    zoomPasscode: zoomPasscode || null,
    isPublished: input.isPublished === true,
  };
  try {
    if (typeof input.id === "string" && input.id) {
      await prisma.fridayKnowledgeSession.update({ where: { id: input.id }, data });
    } else {
      await prisma.fridayKnowledgeSession.create({ data });
    }
    updateScheduleViews();
    return { ok: true };
  } catch (error) {
    return handleScheduleError(error);
  }
}

export async function deleteFridaySession(id: string) {
  await requireAdminPageAccess();
  if (typeof id !== "string" || !id) return { error: "Jadwal tidak ditemukan." };
  try {
    await prisma.fridayKnowledgeSession.delete({ where: { id } });
    updateScheduleViews();
    return { ok: true };
  } catch (error) {
    return handleScheduleError(error);
  }
}
