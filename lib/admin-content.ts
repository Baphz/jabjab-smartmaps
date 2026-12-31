import "server-only";
import type { requireDashboardPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

type DashboardSession = Awaited<ReturnType<typeof requireDashboardPageAccess>>;

export function getAdminContentScope({ isAdmin, labId }: DashboardSession) {
  if (isAdmin) return undefined;
  return labId ? { OR: [{ labId }, { isGlobal: true }] } : { isGlobal: true };
}

export async function getAdminLabOptions({ isAdmin, labId }: DashboardSession) {
  if (!isAdmin && !labId) return [];

  const labs = await prisma.lab.findMany({
    where: !isAdmin && labId ? { id: labId } : undefined,
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });
  return labs.map(({ id, name }) => ({ value: id, label: name }));
}
