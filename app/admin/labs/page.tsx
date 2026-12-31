import { PlusOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Tag } from "antd";
import AdminLabsTable from "@/components/admin/AdminLabsTable";
import { requireDashboardPageAccess } from "@/lib/clerk-auth";
import { prisma } from "@/lib/prisma";

const labFields = {
  id: true,
  name: true,
  address: true,
  types: { select: { id: true, name: true } },
} as const;

export default async function AdminLabsPage() {
  const session = await requireDashboardPageAccess();

  if (session.isAdmin) {
    const labs = await prisma.lab.findMany({
      select: labFields,
      orderBy: { createdAt: "desc" },
    });

    return (
      <Card variant="borderless" className="smartmaps-admin-panel">
        <div className="admin-section-actions">
          <span className="text-sm text-slate-600">{labs.length} laboratorium</span>
          <Button type="primary" href="/admin/new" icon={<PlusOutlined />}>Tambah Lab</Button>
        </div>
        <div className="mt-3 min-w-0"><AdminLabsTable labs={labs} canDelete /></div>
      </Card>
    );
  }

  const lab = session.labId
    ? await prisma.lab.findUnique({ where: { id: session.labId }, select: labFields })
    : null;

  if (!lab) {
    return <Alert type="warning" showIcon title="Akun Labkesda belum memiliki data laboratorium yang terhubung." />;
  }

  return (
    <Card variant="borderless" className="smartmaps-admin-panel">
      <div className="admin-section-actions">
        <div className="min-w-0">
          <h2 className="smartmaps-admin-heading">{lab.name}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{lab.address}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {lab.types.map((type) => <Tag key={type.id} color="blue">{type.name}</Tag>)}
          </div>
        </div>
        <Button type="primary" href={`/admin/${lab.id}/edit`}>Edit Laboratorium</Button>
      </div>
    </Card>
  );
}
