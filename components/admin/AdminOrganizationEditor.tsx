"use client";

import { PlusOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Input, Select, Space, Tag, Tree, type TreeDataNode } from "antd";
import { useState } from "react";
import ImageUploadField from "@/components/admin/ImageUploadField";
import {
  buildOrganizationTree,
  getOrganizationDescendants,
  type OrganizationChart,
  type OrganizationNode,
  type OrganizationTreeNode,
} from "@/lib/organization";

type SaveAction = "save" | "publish" | "unpublish";

function makeTreeData(nodes: OrganizationTreeNode[]): TreeDataNode[] {
  return nodes.map((node) => ({
    key: node.id,
    title: node.name ? `${node.role} · ${node.name}` : node.role || "Entri baru",
    children: makeTreeData(node.children),
  }));
}

export default function AdminOrganizationEditor({
  initialDraft,
  initialRevision,
  initiallyPublished,
}: {
  initialDraft: OrganizationChart;
  initialRevision: number;
  initiallyPublished: boolean;
}) {
  const { message, modal } = App.useApp();
  const [draft, setDraft] = useState(initialDraft);
  const [revision, setRevision] = useState(initialRevision);
  const [isPublished, setIsPublished] = useState(initiallyPublished);
  const [activeId, setActiveId] = useState<string | null>(initialDraft.nodes[0]?.id ?? null);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>(() => [
    ...new Set(initialDraft.nodes.flatMap((node) => node.parentId ? [node.parentId] : [])),
  ]);
  const [pendingAction, setPendingAction] = useState<SaveAction | null>(null);
  const [saveError, setSaveError] = useState("");
  const selected = draft.nodes.find((node) => node.id === activeId);
  const siblings = selected ? draft.nodes.filter((node) => node.parentId === selected.parentId) : [];
  const selectedIndex = siblings.findIndex((node) => node.id === activeId);
  const descendants = activeId ? getOrganizationDescendants(draft.nodes, activeId) : new Set<string>();
  const hasChildren = Boolean(activeId && descendants.size > 1);

  function updateNode(id: string, changes: Partial<OrganizationNode>) {
    setDraft((current) => ({
      ...current,
      nodes: current.nodes.map((node) => node.id === id ? { ...node, ...changes } : node),
    }));
  }

  function addNode(parentId: string | null) {
    const id = crypto.randomUUID();
    setDraft((current) => ({
      ...current,
      nodes: [...current.nodes, { id, parentId, kind: "person", role: "", name: "", affiliation: "", photoUrl: "" }],
    }));
    if (parentId) setExpandedKeys((keys) => [...new Set([...keys, parentId])]);
    setActiveId(id);
  }

  function moveSelected(direction: -1 | 1) {
    const neighbor = siblings[selectedIndex + direction];
    if (!selected || !neighbor) return;

    setDraft((current) => ({
      ...current,
      nodes: current.nodes.map((node) => node.id === selected.id
        ? neighbor
        : node.id === neighbor.id ? selected : node),
    }));
  }

  function removeSelected() {
    if (!selected || hasChildren) return;
    modal.confirm({
      title: "Hapus entri ini dari draf?",
      content: selected.name || selected.role || "Entri baru",
      okText: "Hapus",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: () => {
        setDraft((current) => ({
          ...current,
          nodes: current.nodes.filter((node) => node.id !== selected.id),
        }));
        setActiveId(selected.parentId);
      },
    });
  }

  async function save(action: SaveAction) {
    if (pendingAction) return;
    setPendingAction(action);
    setSaveError("");

    try {
      const response = await fetch("/api/admin/organization", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft, revision, action }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.revision !== "number") {
        throw new Error(data?.error || "Struktur organisasi belum berhasil disimpan.");
      }

      setRevision(data.revision);
      if (action !== "save") setIsPublished(action === "publish");
      message.success({
        save: "Draf tersimpan.",
        publish: "Struktur organisasi terbit.",
        unpublish: "Struktur organisasi disembunyikan. Draf tersimpan.",
      }[action]);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Penyimpanan gagal.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="smartmaps-admin-panel">
        <Space orientation="vertical" size={12} className="w-full">
          <Space wrap>
            <Tag color={isPublished ? "green" : "default"}>{isPublished ? "Terbit" : "Belum terbit"}</Tag>
            <span className="smartmaps-copy-muted">
              Perubahan draf tampil di halaman publik setelah diterbitkan.
            </span>
          </Space>
          {initialRevision === 0 ? (
            <Alert type="info" showIcon message="Tambahkan susunan jabatan dan lengkapi foto sebelum menerbitkan." />
          ) : null}
          {saveError ? <Alert type="error" showIcon message={saveError} /> : null}
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <label className="grid gap-1 font-medium">
              Judul
              <Input disabled={!!pendingAction} value={draft.title} maxLength={160}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </label>
            <label className="grid gap-1 font-medium">
              Periode
              <Input disabled={!!pendingAction} value={draft.period} maxLength={50}
                onChange={(event) => setDraft({ ...draft, period: event.target.value })} />
            </label>
          </div>
          <Space wrap>
            <Button disabled={!!pendingAction} loading={pendingAction === "save"} onClick={() => void save("save")}>
              Simpan draf
            </Button>
            <Button type="primary" disabled={!!pendingAction} loading={pendingAction === "publish"} onClick={() => void save("publish")}>
              {isPublished ? "Terbitkan perubahan" : "Terbitkan"}
            </Button>
            {isPublished ? (
              <Button disabled={!!pendingAction} loading={pendingAction === "unpublish"} onClick={() => {
                modal.confirm({
                  title: "Sembunyikan struktur dari halaman publik?",
                  okText: "Sembunyikan",
                  cancelText: "Batal",
                  onOk: () => save("unpublish"),
                });
              }}>Sembunyikan dari publik</Button>
            ) : null}
          </Space>
        </Space>
      </Card>

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card title="Hierarki" className="smartmaps-admin-panel min-w-0">
          <Space wrap className="mb-3">
            <Button icon={<PlusOutlined />} disabled={!!pendingAction} onClick={() => addNode(null)}>Tambah tingkat atas</Button>
            <Button disabled={!!pendingAction || !selected} onClick={() => addNode(activeId)}>Tambah di bawah pilihan</Button>
          </Space>
          {draft.nodes.length ? (
            <div className="max-h-[min(36rem,62svh)] overflow-auto">
              <Tree
                aria-label="Hierarki organisasi"
                showLine
                expandedKeys={expandedKeys}
                onExpand={setExpandedKeys}
                disabled={!!pendingAction}
                selectedKeys={activeId ? [activeId] : []}
                onSelect={(keys) => setActiveId(keys.length ? String(keys[0]) : null)}
                treeData={makeTreeData(buildOrganizationTree(draft.nodes))}
              />
            </div>
          ) : <p>Hierarki masih kosong.</p>}
        </Card>

        <Card title="Detail entri" className="smartmaps-admin-panel min-w-0">
          {selected ? (
            <Space orientation="vertical" size={12} className="w-full" key={selected.id}>
              <div className="grid gap-1">
                <label htmlFor="organization-kind">Jenis entri</label>
                <Select id="organization-kind" disabled={!!pendingAction} value={selected.kind}
                  onChange={(kind) => updateNode(selected.id, { kind })}
                  options={[{ label: "Pengurus", value: "person" }, { label: "Kelompok / bidang", value: "group" }]} />
              </div>
              <label className="grid gap-1">
                {selected.kind === "group" ? "Nama kelompok" : "Jabatan"}
                <Input disabled={!!pendingAction} maxLength={150} value={selected.role}
                  onChange={(event) => updateNode(selected.id, { role: event.target.value })} />
              </label>
              <div className="grid gap-1">
                <label htmlFor="organization-parent">Atasan atau kelompok induk</label>
                <Select
                  id="organization-parent"
                  disabled={!!pendingAction}
                  showSearch={{ optionFilterProp: "label" }}
                  value={selected.parentId ?? ""}
                  onChange={(value) => updateNode(selected.id, { parentId: value || null })}
                  options={[
                    { value: "", label: "Tingkat atas" },
                    ...draft.nodes.filter((node) => !descendants.has(node.id)).map((node) => ({
                      value: node.id,
                      label: node.name ? `${node.role} · ${node.name}` : node.role || "Entri baru",
                    })),
                  ]}
                />
              </div>

              {selected.kind === "person" ? (
                <>
                  <label className="grid gap-1">
                    Nama
                    <Input disabled={!!pendingAction} maxLength={160} value={selected.name}
                      onChange={(event) => updateNode(selected.id, { name: event.target.value })} />
                  </label>
                  <label className="grid gap-1">
                    Instansi
                    <Input disabled={!!pendingAction} maxLength={180} value={selected.affiliation}
                      onChange={(event) => updateNode(selected.id, { affiliation: event.target.value })} />
                  </label>
                  <ImageUploadField
                    kind="organization-photo"
                    bucket="organization"
                    title="Foto pengurus"
                    value={selected.photoUrl}
                    disabled={!!pendingAction}
                    onChange={(photoUrl) => updateNode(selected.id, { photoUrl })}
                  />
                </>
              ) : null}
              <Space wrap>
                <Button disabled={!!pendingAction || selectedIndex <= 0} onClick={() => moveSelected(-1)}>Naikkan urutan</Button>
                <Button disabled={!!pendingAction || selectedIndex >= siblings.length - 1} onClick={() => moveSelected(1)}>Turunkan urutan</Button>
                <Button danger disabled={!!pendingAction || hasChildren} onClick={removeSelected}>Hapus entri</Button>
              </Space>
              {hasChildren ? <span className="smartmaps-copy-muted text-xs">Pindahkan entri di bawahnya sebelum menghapus bagian ini.</span> : null}
            </Space>
          ) : <p>Pilih salah satu entri atau tambahkan yang baru.</p>}
        </Card>
      </div>
    </div>
  );
}
