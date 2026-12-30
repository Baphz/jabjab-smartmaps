"use client";

import { DeleteOutlined, EditOutlined, UploadOutlined } from "@ant-design/icons";
import { Button, Empty, Image, Space, Upload, message } from "antd";
import { useState } from "react";
import ImageFrameDialog from "@/components/admin/ImageFrameDialog";
import { uploadImage } from "@/lib/client-image-upload";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";
import { imageFrames, isCircularImageFrame, type ImageUploadKind } from "@/lib/image-framing";

type ImageUploadFieldProps = {
  value?: string;
  onChange?: (value: string) => void;
  kind: ImageUploadKind;
  labId?: string | null;
  bucket?: "profile" | "article" | "branding" | "organization";
  title?: string;
  disabled?: boolean;
};

export default function ImageUploadField({
  value,
  onChange,
  kind,
  labId,
  bucket = "profile",
  title = "Upload gambar",
  disabled = false,
}: ImageUploadFieldProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [isLoadingSource, setIsLoadingSource] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const previewUrl = resolveStoredPhotoUrl(value);
  const frame = imageFrames[kind];
  const circular = isCircularImageFrame(kind);
  const branding = kind === "app-logo" || kind === "app-favicon";
  const busy = disabled || isLoadingSource || Boolean(sourceFile);

  async function editCurrentImage() {
    setIsLoadingSource(true);
    try {
      const response = await fetch(previewUrl);
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!blob.type.startsWith("image/")) throw new Error();

      const url = new URL(previewUrl, window.location.href);
      const name = url.pathname.split("/").pop() || "gambar";
      setSourceFile(new File([blob], name, { type: blob.type }));
    } catch {
      messageApi.error("Gambar tersimpan tidak bisa dibuka. Pilih Ganti Gambar untuk memakai file aslinya.");
    } finally {
      setIsLoadingSource(false);
    }
  }

  return (
    <>
      {contextHolder}

      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-3">
          {previewUrl ? (
            <div
              className="relative mx-auto overflow-hidden"
              style={{
                width: "100%",
                maxWidth: circular ? 180 : branding ? 112 : undefined,
                aspectRatio: frame ? `${frame.width} / ${frame.height}` : "auto",
                borderRadius: circular ? "50%" : 16,
              }}
            >
              <Image
                src={previewUrl}
                alt={title}
                width="100%"
                height={frame ? "100%" : "auto"}
                wrapperStyle={frame ? { display: "block", height: "100%" } : undefined}
                style={{ objectFit: branding ? "contain" : "cover" }}
              />
            </div>
          ) : (
            <div className="smartmaps-empty-panel py-4">
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Belum ada gambar" />
            </div>
          )}
        </div>

        <Space wrap size={[8, 8]}>
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={(file) => {
              setSourceFile(file);
              return Upload.LIST_IGNORE;
            }}
            disabled={busy}
          >
            <Button icon={<UploadOutlined />} disabled={busy}>
              {previewUrl ? "Ganti Gambar" : "Upload Gambar"}
            </Button>
          </Upload>

          {previewUrl ? (
            <>
              <Button
                icon={<EditOutlined />}
                onClick={() => void editCurrentImage()}
                disabled={busy}
                loading={isLoadingSource}
              >
                Atur Bingkai
              </Button>
              <Button
                icon={<DeleteOutlined />}
                danger
                onClick={() => onChange?.("")}
                disabled={busy}
              >
                Kosongkan
              </Button>
            </>
          ) : null}
        </Space>
      </Space>

      {sourceFile ? (
        <ImageFrameDialog
          file={sourceFile}
          kind={kind}
          title={title}
          onCancel={() => setSourceFile(null)}
          onConfirm={async (file) => {
            const { fileId } = await uploadImage(file, kind, bucket, labId);
            onChange?.(fileId);
            setSourceFile(null);
            messageApi.success("Gambar berhasil diunggah.");
          }}
        />
      ) : null}
    </>
  );
}
