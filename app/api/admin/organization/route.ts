import { NextResponse } from "next/server";
import { requireAdminApiAccess } from "@/lib/clerk-auth";
import { saveOrganization, validateOrganizationChart } from "@/lib/organization-server";

export async function PUT(request: Request) {
  const denied = await requireAdminApiAccess();
  if (denied) return denied;

  const payload = await request.json().catch(() => null);
  if (!payload || !Number.isSafeInteger(payload.revision) || payload.revision < 0
    || !["save", "publish", "unpublish"].includes(payload.action)) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  let chart;
  try {
    chart = validateOrganizationChart(payload.draft);
    if (payload.action === "publish" && chart.nodes.length === 0) {
      return NextResponse.json({ error: "Tambahkan minimal satu jabatan sebelum menerbitkan." }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Data struktur tidak valid." },
      { status: 400 }
    );
  }

  const revision = await saveOrganization(chart, payload.revision, payload.action);
  if (revision === null) {
    return NextResponse.json(
      { error: "Struktur sudah diubah di sesi lain. Muat ulang sebelum menyimpan kembali." },
      { status: 409 }
    );
  }

  return NextResponse.json({ revision });
}
