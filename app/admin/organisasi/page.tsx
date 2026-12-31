import { Button } from "antd";
import AdminOrganizationEditor from "@/components/admin/AdminOrganizationEditor";
import { requireAdminPageAccess } from "@/lib/clerk-auth";
import { getOrganizationDraft } from "@/lib/organization-server";

export default async function AdminOrganizationPage() {
  await requireAdminPageAccess();
  const { draft, revision, isPublished } = await getOrganizationDraft();

  return (
    <>
      <div className="flex justify-end">
        <Button href="/organisasi">Halaman publik</Button>
      </div>
      <AdminOrganizationEditor
        initialDraft={draft}
        initialRevision={revision}
        initiallyPublished={isPublished}
      />
    </>
  );
}
