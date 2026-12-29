import "server-only";

import { Prisma } from "@prisma/client";
import { unstable_cache, revalidateTag } from "next/cache";
import type { OrganizationChart, OrganizationNode } from "@/lib/organization";
import { prisma } from "@/lib/prisma";

const organizationId = "default";
const organizationTag = "public-organization";
const emptyDraft: OrganizationChart = {
  title: "Struktur Organisasi DPW ASLABKESDA",
  period: "",
  nodes: [],
};

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Data struktur organisasi tidak valid.");
  }
  return value as Record<string, unknown>;
}

function cleanText(value: unknown, max: number) {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.trim().length > max) {
    throw new Error("Ada kolom dengan format atau panjang yang tidak valid.");
  }
  return value.trim();
}

export function validateOrganizationChart(input: unknown): OrganizationChart {
  const record = asRecord(input);
  const title = cleanText(record.title, 160);
  const period = cleanText(record.period, 50);
  if (!title || !Array.isArray(record.nodes)) {
    throw new Error("Judul dan susunan organisasi wajib diisi.");
  }

  const nodes = record.nodes.map((entry): OrganizationNode => {
    const node = asRecord(entry);
    const id = cleanText(node.id, 80);
    const role = cleanText(node.role, 150);
    const parentId = node.parentId === null ? null : cleanText(node.parentId, 80);

    if (!/^[a-zA-Z0-9_-]+$/.test(id) || !role || parentId === "" || (node.kind !== "person" && node.kind !== "group")) {
      throw new Error("Ada jabatan atau entri organisasi yang belum valid.");
    }

    const photoUrl = node.kind === "person" ? cleanText(node.photoUrl, 2048) : "";
    if (photoUrl && !/^https?:\/\//i.test(photoUrl)) {
      throw new Error("Tautan foto harus menggunakan HTTP atau HTTPS.");
    }
    if (photoUrl) {
      const url = URL.parse(photoUrl);
      if (!url?.hostname || url.username || url.password) {
        throw new Error("Tautan foto tidak valid.");
      }
    }

    return {
      id,
      parentId,
      role,
      kind: node.kind,
      name: node.kind === "person" ? cleanText(node.name, 160) : "",
      affiliation: node.kind === "person" ? cleanText(node.affiliation, 180) : "",
      photoUrl,
    };
  });

  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (byId.size !== nodes.length) throw new Error("Ada entri dengan ID yang sama.");

  const checked = new Set<string>();
  for (const node of nodes) {
    const path = new Set<string>();
    let current: OrganizationNode | undefined = node;
    while (current && !checked.has(current.id)) {
      if (path.has(current.id)) throw new Error("Hubungan atasan membentuk lingkaran.");
      path.add(current.id);
      if (current.parentId === null) break;
      current = byId.get(current.parentId);
      if (!current) throw new Error("Ada atasan atau bagian yang sudah tidak tersedia.");
    }
    for (const id of path) checked.add(id);
  }

  return { title, period, nodes };
}

export async function getOrganizationDraft() {
  const current = await prisma.organizationStructure.findUnique({ where: { id: organizationId } });

  return {
    draft: current ? validateOrganizationChart(current.draft) : emptyDraft,
    revision: current?.revision ?? 0,
    isPublished: current?.published != null,
  };
}

export const getPublishedOrganization = unstable_cache(
  async () => {
    const current = await prisma.organizationStructure.findUnique({
      where: { id: organizationId },
      select: { published: true },
    });
    return current?.published ? validateOrganizationChart(current.published) : null;
  },
  ["published-organization-v1"],
  { tags: [organizationTag], revalidate: 300 }
);

export async function saveOrganization(
  draft: OrganizationChart,
  revision: number,
  action: "save" | "publish" | "unpublish"
) {
  const published = action === "publish" ? draft : action === "unpublish" ? Prisma.DbNull : undefined;
  const changes = await (revision === 0
    ? prisma.organizationStructure.createMany({
        data: { id: organizationId, draft, published },
        skipDuplicates: true,
      })
    : prisma.organizationStructure.updateMany({
        where: { id: organizationId, revision },
        data: { draft, published, revision: { increment: 1 } },
      }));

  if (!changes.count) return null;
  if (action !== "save") revalidateTag(organizationTag, { expire: 0 });
  return revision + 1;
}
