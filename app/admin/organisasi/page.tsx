import { Button } from "antd";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";
import AdminOrganizationEditor from "@/components/admin/AdminOrganizationEditor";
import { requireAdminPageAccess } from "@/lib/clerk-auth";
import { getOrganizationDraft } from "@/lib/organization-server";

export default async function AdminOrganizationPage() {
  await requireAdminPageAccess();
  const { draft, revision, isPublished } = await getOrganizationDraft();

  return (
    <main className="mx-auto flex max-w-[1120px] flex-col gap-5 px-3 py-5 sm:px-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="smartmaps-title-page">Struktur Organisasi</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeModeToggle />
          <Button href="/admin">Dashboard</Button>
          <Button href="/organisasi">Halaman publik</Button>
        </div>
      </header>
      <AdminOrganizationEditor
        initialDraft={draft}
        initialRevision={revision}
        initiallyPublished={isPublished}
      />
    </main>
  );
}
