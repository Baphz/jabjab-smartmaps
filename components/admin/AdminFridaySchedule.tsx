"use client";

import { DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, Form, Input, Modal, Space, Switch, Table, Tag } from "antd";
import { useState } from "react";
import { deleteFridaySession, saveFridaySession } from "@/app/admin/jumat-berbagi-ilmu/actions";
import { formatDateKey, formatMediumDate } from "@/lib/activity-calendar";
import { normalizeMaterialUrl, normalizeZoomUrl, type FridayScheduleItem } from "@/lib/friday-schedule";

type ScheduleValues = Omit<FridayScheduleItem, "id" | "material" | "materialUrl" | "zoomMeetingId" | "zoomPasscode"> & {
  material?: string;
  materialUrl?: string;
  zoomMeetingId?: string;
  zoomPasscode?: string;
};

export default function AdminFridaySchedule({ schedule }: { schedule: FridayScheduleItem[] }) {
  const { message, modal } = App.useApp();
  const [form] = Form.useForm<ScheduleValues>();
  const [editor, setEditor] = useState<{ id?: string; defaults: ScheduleValues } | null>(null);
  const [saving, setSaving] = useState(false);

  function openEditor(item?: FridayScheduleItem) {
    const defaults = item
      ? {
        ...item,
        material: item.material ?? "",
        materialUrl: item.materialUrl ?? "",
        zoomMeetingId: item.zoomMeetingId ?? "",
        zoomPasscode: item.zoomPasscode ?? "",
      }
      : { date: formatDateKey(new Date()), topic: "", material: "", materialUrl: "", zoomUrl: "", isPublished: false };
    setEditor({ id: item?.id, defaults });
  }

  async function save(values: ScheduleValues) {
    if (saving) return;
    setSaving(true);
    try {
      const result = await saveFridaySession({ ...values, id: editor?.id });
      if ("error" in result) {
        message.error(result.error);
        return;
      }
      setEditor(null);
      message.success("Jadwal berhasil disimpan.");
    } catch {
      message.error("Gagal menyimpan jadwal.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: FridayScheduleItem) {
    modal.confirm({
      title: "Hapus jadwal?",
      content: item.topic,
      okText: "Hapus",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      async onOk() {
        const result = await deleteFridaySession(item.id);
        if ("error" in result) {
          message.error(result.error);
          return;
        }
        message.success("Jadwal dihapus.");
      },
    });
  }

  return (
    <>
      <Card variant="borderless" className="smartmaps-admin-panel">
        <div className="admin-section-actions mb-3">
          <span className="text-sm text-slate-600">{schedule.length} jadwal</span>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()}>Tambah jadwal</Button>
        </div>
        <Table<FridayScheduleItem>
          className="smartmaps-admin-table"
          rowKey="id"
          dataSource={schedule}
          locale={{ emptyText: "Belum ada jadwal." }}
          pagination={{ pageSize: 8, showSizeChanger: false }}
          columns={[
            { title: "Tanggal", dataIndex: "date", render: (date: string) => formatMediumDate(date) },
            {
              title: "Tema / Materi",
              dataIndex: "topic",
              render: (topic: string, item) => (
                <div>
                  <strong>{topic}</strong>
                  {item.material ? <p className="mt-1 text-sm text-slate-600">{item.material}</p> : null}
                </div>
              ),
            },
            {
              title: "Tautan",
              render: (_, item) => {
                const zoomUrl = normalizeZoomUrl(item.zoomUrl);
                const materialUrl = normalizeMaterialUrl(item.materialUrl);
                return (
                  <Space direction="vertical" size={2}>
                    {zoomUrl ? <a href={zoomUrl} target="_blank" rel="noreferrer">Buka Zoom</a> : null}
                    {materialUrl ? <a href={materialUrl} target="_blank" rel="noreferrer">Buka materi</a> : null}
                  </Space>
                );
              },
            },
            {
              title: "Status",
              render: (_, item) => <Tag color={item.isPublished ? "green" : "default"}>{item.isPublished ? "Publik" : "Draf"}</Tag>,
            },
            {
              title: "Aksi",
              render: (_, item) => (
                <Space wrap>
                  <Button type="link" icon={<EditOutlined />} onClick={() => openEditor(item)}>Edit</Button>
                  <Button type="link" danger icon={<DeleteOutlined />} onClick={() => confirmDelete(item)}>Hapus</Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        className="smartmaps-admin-modal"
        title={editor?.id ? "Edit jadwal" : "Tambah jadwal"}
        open={editor !== null}
        onCancel={() => { if (!saving) setEditor(null); }}
        onOk={() => form.submit()}
        okText="Simpan"
        cancelText="Batal"
        confirmLoading={saving}
        closable={!saving}
        cancelButtonProps={{ disabled: saving }}
        mask={{ closable: false }}
        destroyOnHidden
      >
        <Form
          className="smartmaps-admin-form"
          form={form}
          layout="vertical"
          initialValues={editor?.defaults}
          onFinish={save}
          disabled={saving}
          clearOnDestroy
        >
          <Form.Item name="date" label="Tanggal" rules={[{ required: true, message: "Pilih tanggal." }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="topic" label="Tema" rules={[{ required: true, whitespace: true, message: "Masukkan tema." }]}>
            <Input maxLength={180} />
          </Form.Item>
          <Form.Item name="material" label="Ringkasan materi">
            <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={1500} />
          </Form.Item>
          <Form.Item
            name="zoomUrl"
            label="Tautan Zoom"
            rules={[{
              required: true,
              validator: async (_, value) => {
                if (!normalizeZoomUrl(value)) throw new Error("Masukkan tautan Zoom HTTPS yang valid.");
              },
            }]}
          >
            <Input type="url" placeholder="https://…zoom.us/j/…" />
          </Form.Item>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Form.Item name="zoomMeetingId" label="Meeting ID Zoom">
              <Input inputMode="numeric" maxLength={24} placeholder="Opsional" />
            </Form.Item>
            <Form.Item name="zoomPasscode" label="Passcode Zoom" extra="Tampil di Beranda pada hari sesi.">
              <Input autoComplete="off" maxLength={64} placeholder="Opsional" />
            </Form.Item>
          </div>
          <Form.Item
            name="materialUrl"
            label="Tautan materi"
            extra="Opsional. Tampil di Beranda setelah tanggal sesi lewat."
            rules={[{
              validator: async (_, value?: string) => {
                if (value?.trim() && !normalizeMaterialUrl(value)) {
                  throw new Error("Masukkan tautan materi HTTPS yang valid.");
                }
              },
            }]}
          >
            <Input type="url" placeholder="https://…" maxLength={2048} />
          </Form.Item>
          <Form.Item name="isPublished" label="Status" valuePropName="checked">
            <Switch checkedChildren="Publik" unCheckedChildren="Draf" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
