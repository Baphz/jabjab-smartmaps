"use client";

import {
  AlignCenterOutlined,
  AlignLeftOutlined,
  AlignRightOutlined,
  BgColorsOutlined,
  BoldOutlined,
  CheckSquareOutlined,
  ClearOutlined,
  CodeOutlined,
  DownOutlined,
  EditOutlined,
  FilePdfOutlined,
  ItalicOutlined,
  LinkOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MinusOutlined,
  OrderedListOutlined,
  PictureOutlined,
  PlusOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  TableOutlined,
  UndoOutlined,
  UnderlineOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import Heading from "@tiptap/extension-heading";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import { Button, Dropdown, Input, Modal, Select, Spin, message } from "antd";
import { useEffect, useRef, useState, type ReactNode } from "react";
import ImageFrameDialog from "@/components/admin/ImageFrameDialog";
import { type CalloutVariant, TipTapCallout } from "@/components/admin/tiptap-callout";
import { TipTapPdfEmbed } from "@/components/admin/tiptap-pdf-embed";
import { uploadImage } from "@/lib/client-image-upload";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";

type ArticleRichTextEditorProps = {
  id?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  uploadLabId?: string | null;
  disabled?: boolean;
};

const selectionMenuOptions = { placement: "top" as const, offset: 8, shift: { padding: 8 } };

const alignments = [
  { value: "left", label: "Rata kiri", icon: <AlignLeftOutlined /> },
  { value: "center", label: "Rata tengah", icon: <AlignCenterOutlined /> },
  { value: "right", label: "Rata kanan", icon: <AlignRightOutlined /> },
  { value: "justify", label: "Rata kiri-kanan", icon: <AlignJustifyIcon /> },
];

function resolveInlineImageSources(html: string) {
  return html.replace(
    /<img\b([^>]*?)\bsrc=(['"])(.*?)\2([^>]*)>/gi,
    (_match, beforeSrc, quote, src, afterSrc) => {
      const resolvedSrc = resolveStoredPhotoUrl(src);
      return `<img${beforeSrc}src=${quote}${resolvedSrc}${quote}${afterSrc}>`;
    }
  );
}

function normalizeLinkUrl(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

function ToolbarButton({
  active,
  disabled = false,
  title,
  onClick,
  icon,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className="smartmaps-article-tool"
      disabled={disabled}
      aria-label={title}
      aria-pressed={active}
      title={title}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {icon}
      {children}
    </button>
  );
}

function ToolbarGroup({ label, children }: { label: string; children: ReactNode }) {
  return <div className="smartmaps-article-tool-group" role="group" aria-label={label}>{children}</div>;
}

function AlignJustifyIcon() {
  return (
    <span className="inline-flex h-[14px] w-[14px] items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 14 14" width="14" height="14" fill="none">
        <path
          d="M1.5 3h11M1.5 5.8h11M1.5 8.6h11M1.5 11.4h11"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function QuoteIcon() {
  return (
    <span className="inline-flex h-[14px] w-[14px] items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 14 14" width="14" height="14" fill="none">
        <path
          d="M3.4 4.2c-.93.44-1.72 1.32-1.72 2.65 0 1.5 1.07 2.45 2.33 2.45 1.3 0 2.18-.95 2.18-2.24 0-1.03-.6-1.83-1.55-2.18.22-.62.72-1.1 1.44-1.46l-.42-.86c-.9.31-1.69.77-2.26 1.64Zm5.1 0c-.93.44-1.72 1.32-1.72 2.65 0 1.5 1.07 2.45 2.33 2.45 1.3 0 2.18-.95 2.18-2.24 0-1.03-.6-1.83-1.55-2.18.22-.62.72-1.1 1.44-1.46l-.42-.86c-.9.31-1.69.77-2.26 1.64Z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

function findActiveNodePos(editor: NonNullable<ReturnType<typeof useEditor>>, nodeName: string) {
  const { $from } = editor.state.selection;

  for (let depth = $from.depth; depth >= 0; depth -= 1) {
    const node = $from.node(depth);
    if (node.type.name === nodeName) {
      return depth === 0 ? 0 : $from.before(depth);
    }
  }

  return null;
}

export default function ArticleRichTextEditor({
  id,
  value,
  onChange,
  placeholder = "Tulis isi artikel di sini...",
  uploadLabId,
  disabled = false,
}: ArticleRichTextEditorProps) {
  const onChangeRef = useRef<(value: string) => void>(onChange ?? (() => {}));
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const pdfUploadModeRef = useRef<"insert" | "replace">("insert");
  const selectedImagePosRef = useRef<number | null>(null);
  const selectedPdfPosRef = useRef<number | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [isImageSelected, setIsImageSelected] = useState(false);
  const [isPdfSelected, setIsPdfSelected] = useState(false);
  const [selectedImageCaption, setSelectedImageCaption] = useState("");
  const [selectedPdfTitle, setSelectedPdfTitle] = useState("Dokumen PDF");
  const [selectedPdfCaption, setSelectedPdfCaption] = useState("");
  const [captionDraft, setCaptionDraft] = useState("");
  const [isCaptionModalOpen, setIsCaptionModalOpen] = useState(false);
  const [pdfTitleDraft, setPdfTitleDraft] = useState("");
  const [pdfCaptionDraft, setPdfCaptionDraft] = useState("");
  const [isPdfMetaModalOpen, setIsPdfMetaModalOpen] = useState(false);
  const [linkDraft, setLinkDraft] = useState("");
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    onChangeRef.current = onChange ?? (() => {});
  }, [onChange]);

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          heading: false,
          blockquote: {},
          link: {
            openOnClick: false,
            autolink: true,
            defaultProtocol: "https",
          },
          underline: {},
        }),
        Heading.configure({
          levels: [1, 2, 3],
        }),
        Highlight,
        TaskList,
        TaskItem.configure({ nested: true }),
        Image.configure({
          inline: false,
          allowBase64: false,
        }),
        TipTapCallout,
        TipTapPdfEmbed,
        Table.configure({
          resizable: true,
          lastColumnResizable: false,
        }),
        TableRow,
        TableHeader,
        TableCell,
        Placeholder.configure({
          placeholder,
        }),
        TextAlign.configure({
          types: ["heading", "paragraph", "image"],
          alignments: ["left", "center", "right", "justify"],
          defaultAlignment: "left",
        }),
      ],
      content: resolveInlineImageSources(value || ""),
      editorProps: {
        attributes: {
          ...(id ? { id } : {}),
          class: "smartmaps-article-editor-content",
          role: "textbox",
          "aria-label": "Isi artikel",
          "aria-multiline": "true",
        },
      },
      onUpdate: ({ editor }) => {
        onChangeRef.current(editor.getHTML());
      },
    },
    []
  );

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      const listItem = instance.isActive("taskItem") ? "taskItem" : "listItem";
      const inTable = instance.isActive("table");
      const can = instance.can();
      const calloutVariant = instance.getAttributes("callout").variant;
      return {
        heading: [1, 2, 3].find((level) => instance.isActive("heading", { level })),
        alignment: alignments.find(({ value }) => instance.isActive({ textAlign: value }))?.value,
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        underline: instance.isActive("underline"),
        highlight: instance.isActive("highlight"),
        strike: instance.isActive("strike"),
        link: instance.isActive("link"),
        bulletList: instance.isActive("bulletList"),
        orderedList: instance.isActive("orderedList"),
        listItem,
        canIndent: can.sinkListItem(listItem),
        canOutdent: can.liftListItem(listItem),
        canUndo: can.undo(),
        canRedo: can.redo(),
        blockquote: instance.isActive("blockquote"),
        codeBlock: instance.isActive("codeBlock"),
        inCallout: instance.isActive("callout"),
        calloutVariant: calloutVariant === "warning" || calloutVariant === "success" ? calloutVariant : "info",
        inTable,
        canMerge: inTable && can.mergeCells(),
        canSplit: inTable && can.splitCell(),
      };
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const nextContent = resolveInlineImageSources(value || "");
    if (nextContent !== current) {
      editor.commands.setContent(nextContent, { emitUpdate: false });
    }
  }, [editor, value]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled, false);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) return;

    const syncSelectionState = () => {
      const active = editor.isActive("image");

      if (!active && isCaptionModalOpen && selectedImagePosRef.current !== null) {
        setIsImageSelected(true);
      } else {
        setIsImageSelected(active);

        if (!active) {
          selectedImagePosRef.current = null;
          setSelectedImageCaption("");
        } else {
          selectedImagePosRef.current = editor.state.selection.from;
          const attrs = editor.getAttributes("image") as { title?: string | null };
          setSelectedImageCaption(String(attrs.title ?? ""));
        }
      }

      const pdfPos = findActiveNodePos(editor, "pdfEmbed");
      const pdfActive = pdfPos !== null;

      if (!pdfActive && isPdfMetaModalOpen && selectedPdfPosRef.current !== null) {
        setIsPdfSelected(true);
        return;
      }

      setIsPdfSelected(pdfActive);

      if (!pdfActive) {
        selectedPdfPosRef.current = null;
        setSelectedPdfTitle("Dokumen PDF");
        setSelectedPdfCaption("");
        return;
      }

      selectedPdfPosRef.current = pdfPos;
      const pdfNode = editor.state.doc.nodeAt(pdfPos);
      setSelectedPdfTitle(String(pdfNode?.attrs?.title ?? "Dokumen PDF"));
      setSelectedPdfCaption(String(pdfNode?.attrs?.caption ?? ""));
    };

    syncSelectionState();
    editor.on("selectionUpdate", syncSelectionState);

    return () => {
      editor.off("selectionUpdate", syncSelectionState);
    };
  }, [editor, isCaptionModalOpen, isPdfMetaModalOpen]);

  if (!editor || !toolbarState) {
    return (
      <>
        {contextHolder}

        <div className="overflow-hidden rounded-[18px] border border-slate-200 bg-white">
          <div className="flex min-h-80 items-center justify-center text-slate-400">
            <Spin description="Memuat editor..." />
          </div>
        </div>
      </>
    );
  }

  async function handleImageUpload(file: File) {
    if (disabled || !editor || editor.isDestroyed) {
      throw new Error("Editor artikel belum siap.");
    }

    const { fileId, previewUrl } = await uploadImage(file, "article-inline", "article", uploadLabId);
    editor.chain().focus().setImage({ src: previewUrl ?? fileId, alt: file.name }).run();
    setImageFile(null);
    messageApi.success("Gambar berhasil dimasukkan ke artikel.");
  }

  async function handlePdfUpload(file: File) {
    if (disabled || isUploadingPdf) {
      return;
    }

    setIsUploadingPdf(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "article-pdf");
      formData.append("bucket", "article");

      if (uploadLabId) {
        formData.append("labId", uploadLabId);
      }

      const res = await fetch("/api/uploads/file", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json()) as {
        error?: string;
        fileId?: string;
        previewUrl?: string;
      };

      if (!res.ok || !payload.fileId) {
        throw new Error(payload.error ?? "Gagal upload PDF artikel.");
      }

      if (!editor) {
        throw new Error("Editor belum siap.");
      }

      const nextTitle = file.name.replace(/\.pdf$/i, "") || "Dokumen PDF";
      const nextSrc = payload.previewUrl ?? payload.fileId;

      if (pdfUploadModeRef.current === "replace" && selectedPdfPosRef.current !== null) {
        const pdfNode = editor.state.doc.nodeAt(selectedPdfPosRef.current);

        if (!pdfNode || pdfNode.type.name !== "pdfEmbed") {
          throw new Error("Blok PDF yang dipilih tidak ditemukan.");
        }

        const transaction = editor.state.tr.setNodeMarkup(
          selectedPdfPosRef.current,
          undefined,
          {
            ...pdfNode.attrs,
            src: nextSrc,
            title: nextTitle,
            caption: String(pdfNode.attrs.caption ?? ""),
          }
        );

        editor.view.dispatch(transaction);
        setSelectedPdfTitle(nextTitle);
        messageApi.success("PDF berhasil diganti.");
      } else {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "pdfEmbed",
            attrs: {
              src: nextSrc,
              title: nextTitle,
              caption: "",
            },
          })
          .run();

        messageApi.success("PDF berhasil dimasukkan ke artikel.");
      }
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "Terjadi kesalahan upload PDF.";
      messageApi.error(detail);
    } finally {
      setIsUploadingPdf(false);
      pdfUploadModeRef.current = "insert";

      if (pdfInputRef.current) {
        pdfInputRef.current.value = "";
      }
    }
  }

  function updateSelectedImageCaption(nextCaption: string) {
    if (!editor) return;

    const imagePos = selectedImagePosRef.current;
    if (imagePos === null) return;

    const imageNode = editor.state.doc.nodeAt(imagePos);

    if (!imageNode || imageNode.type.name !== "image") {
      return;
    }

    const transaction = editor.state.tr.setNodeMarkup(imagePos, undefined, {
      ...imageNode.attrs,
      title: nextCaption.trim() || null,
    });

    editor.view.dispatch(transaction);
  }

  function openCaptionModal() {
    if (!isImageSelected || selectedImagePosRef.current === null) {
      return;
    }

    setCaptionDraft(selectedImageCaption);
    setIsCaptionModalOpen(true);
  }

  function closeCaptionModal() {
    setIsCaptionModalOpen(false);

    if (!editor || !editor.isActive("image")) {
      selectedImagePosRef.current = null;
      setIsImageSelected(false);
      setSelectedImageCaption("");
    }
  }

  function updateSelectedPdfMeta(nextTitle: string, nextCaption: string) {
    if (!editor) return;

    const pdfPos = selectedPdfPosRef.current;
    if (pdfPos === null) return;

    const pdfNode = editor.state.doc.nodeAt(pdfPos);

    if (!pdfNode || pdfNode.type.name !== "pdfEmbed") {
      return;
    }

    const transaction = editor.state.tr.setNodeMarkup(pdfPos, undefined, {
      ...pdfNode.attrs,
      title: nextTitle.trim() || "Dokumen PDF",
      caption: nextCaption.trim() || "",
    });

    editor.view.dispatch(transaction);
  }

  function openPdfMetaModal() {
    if (!isPdfSelected || selectedPdfPosRef.current === null) {
      return;
    }

    setPdfTitleDraft(selectedPdfTitle);
    setPdfCaptionDraft(selectedPdfCaption);
    setIsPdfMetaModalOpen(true);
  }

  function closePdfMetaModal() {
    setIsPdfMetaModalOpen(false);

    if (!editor || findActiveNodePos(editor, "pdfEmbed") === null) {
      selectedPdfPosRef.current = null;
      setIsPdfSelected(false);
      setSelectedPdfTitle("Dokumen PDF");
      setSelectedPdfCaption("");
    }
  }

  function replaceSelectedPdf() {
    if (!isPdfSelected || selectedPdfPosRef.current === null) {
      return;
    }

    pdfUploadModeRef.current = "replace";
    pdfInputRef.current?.click();
  }

  function removeSelectedPdf() {
    if (!editor) return;

    const pdfPos = selectedPdfPosRef.current;
    if (pdfPos === null) return;

    const pdfNode = editor.state.doc.nodeAt(pdfPos);
    if (!pdfNode || pdfNode.type.name !== "pdfEmbed") {
      return;
    }

    const transaction = editor.state.tr.delete(
      pdfPos,
      pdfPos + pdfNode.nodeSize
    );

    editor.view.dispatch(transaction);
    selectedPdfPosRef.current = null;
    setIsPdfSelected(false);
    setSelectedPdfTitle("Dokumen PDF");
    setSelectedPdfCaption("");
    setIsPdfMetaModalOpen(false);
    messageApi.success("PDF berhasil dihapus dari artikel.");
  }

  function openLinkModal() {
    if (!editor) return;

    const href = String((editor.getAttributes("link") as { href?: string | null }).href ?? "");
    setLinkDraft(href);
    setIsLinkModalOpen(true);
  }

  function closeLinkModal() {
    setIsLinkModalOpen(false);
    setLinkDraft("");
  }

  function saveLink() {
    if (!editor) return;

    const href = normalizeLinkUrl(linkDraft);

    if (!href) {
      messageApi.warning("Masukkan URL tautan terlebih dahulu.");
      return;
    }

    const { from, empty } = editor.state.selection;

    if (empty && !editor.isActive("link")) {
      const text = href;
      editor
        .chain()
        .focus()
        .insertContent({ type: "text", text })
        .setTextSelection({ from, to: from + text.length })
        .setLink({
          href,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({
          href,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        })
        .run();
    }

    closeLinkModal();
  }

  function removeLink() {
    if (!editor) return;

    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    closeLinkModal();
  }

  function insertCallout(variant: CalloutVariant = "info") {
    if (!editor) return;

    editor
      .chain()
      .focus()
      .insertContent({
        type: "callout",
        attrs: { variant },
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Tulis informasi penting di sini." }],
          },
        ],
      })
      .run();
  }

  function updateCalloutVariant(variant: CalloutVariant) {
    if (!editor) return;

    const calloutPos = findActiveNodePos(editor, "callout");
    if (calloutPos === null) return;

    const activeNode = editor.state.doc.nodeAt(calloutPos);
    if (!activeNode || activeNode.type.name !== "callout") {
      return;
    }

    const transaction = editor.state.tr.setNodeMarkup(calloutPos, undefined, {
      ...activeNode.attrs,
      variant,
    });

    editor.view.dispatch(transaction);
  }

  function removeActiveCallout() {
    if (!editor) return;

    const calloutPos = findActiveNodePos(editor, "callout");
    if (calloutPos === null) return;

    const activeNode = editor.state.doc.nodeAt(calloutPos);
    if (!activeNode || activeNode.type.name !== "callout") {
      return;
    }

    const transaction = editor.state.tr.replaceWith(
      calloutPos,
      calloutPos + activeNode.nodeSize,
      activeNode.content
    );

    editor.view.dispatch(transaction);
  }

  const { heading, inTable, inCallout, listItem } = toolbarState;
  const headingValue = heading ? `h${heading}` : "paragraph";
  const marks = [
    { name: "bold", label: "Tebal", icon: <BoldOutlined />, toggle: () => editor.chain().focus().toggleBold().run() },
    { name: "italic", label: "Miring", icon: <ItalicOutlined />, toggle: () => editor.chain().focus().toggleItalic().run() },
    { name: "underline", label: "Garis bawah", icon: <UnderlineOutlined />, toggle: () => editor.chain().focus().toggleUnderline().run() },
    { name: "strike", label: "Coret", icon: <StrikethroughOutlined />, toggle: () => editor.chain().focus().toggleStrike().run() },
    { name: "highlight", label: "Sorot teks", icon: <BgColorsOutlined />, toggle: () => editor.chain().focus().toggleHighlight().run() },
  ] as const;

  return (
    <>
      {contextHolder}

      {imageFile ? (
        <ImageFrameDialog
          file={imageFile}
          kind="article-inline"
          title="Gambar artikel"
          onCancel={() => setImageFile(null)}
          onConfirm={handleImageUpload}
        />
      ) : null}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file && !disabled) setImageFile(file);
        }}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void handlePdfUpload(file);
          }
        }}
      />

      <div className="smartmaps-article-editor-shell">
        <div className="smartmaps-article-editor-toolbar" role="group" aria-label="Alat penulisan">
          <div className="smartmaps-article-tool-row">
            <ToolbarGroup label="Riwayat dan struktur teks">
              <ToolbarButton
                title="Urungkan"
                disabled={disabled || !toolbarState.canUndo}
                onClick={() => editor.chain().focus().undo().run()}
                icon={<UndoOutlined />}
              />
              <ToolbarButton
                title="Ulangi"
                disabled={disabled || !toolbarState.canRedo}
                onClick={() => editor.chain().focus().redo().run()}
                icon={<RedoOutlined />}
              />
              <select
                className="smartmaps-article-style-select"
                aria-label="Gaya paragraf"
                value={headingValue}
                disabled={disabled}
                onChange={(event) => {
                  const chain = editor.chain().focus();
                  switch (event.currentTarget.value) {
                    case "h1": chain.setHeading({ level: 1 }).run(); break;
                    case "h2": chain.setHeading({ level: 2 }).run(); break;
                    case "h3": chain.setHeading({ level: 3 }).run(); break;
                    default: chain.setParagraph().run();
                  }
                }}
              >
                <option value="paragraph">Paragraf</option>
                <option value="h1">Judul 1</option>
                <option value="h2">Judul 2</option>
                <option value="h3">Judul 3</option>
              </select>
            </ToolbarGroup>

            <ToolbarGroup label="Format teks">
              {marks.map((mark) => (
                <ToolbarButton
                  key={mark.name}
                  title={mark.label}
                  disabled={disabled}
                  active={toolbarState[mark.name]}
                  onClick={mark.toggle}
                  icon={mark.icon}
                />
              ))}
              <ToolbarButton
                title="Tautan"
                disabled={disabled}
                active={toolbarState.link}
                onClick={openLinkModal}
                icon={<LinkOutlined />}
              />
              <ToolbarButton
                title="Bersihkan format"
                disabled={disabled}
                onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().unsetTextAlign().run()}
                icon={<ClearOutlined />}
              />
            </ToolbarGroup>

            <ToolbarGroup label="Perataan">
              {alignments.map(({ value, label, icon }) => (
                <ToolbarButton
                  key={value}
                  title={label}
                  disabled={disabled}
                  active={toolbarState.alignment === value}
                  onClick={() => editor.chain().focus().setTextAlign(value).run()}
                  icon={icon}
                />
              ))}
            </ToolbarGroup>

            <ToolbarGroup label="Daftar dan inden">
              <ToolbarButton
                title="Daftar poin"
                disabled={disabled}
                active={toolbarState.bulletList}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                icon={<UnorderedListOutlined />}
              />
              <ToolbarButton
                title="Daftar nomor"
                disabled={disabled}
                active={toolbarState.orderedList}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                icon={<OrderedListOutlined />}
              />
              <ToolbarButton
                title="Checklist"
                disabled={disabled}
                active={listItem === "taskItem"}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
                icon={<CheckSquareOutlined />}
              />
              <ToolbarButton
                title="Kurangi inden"
                disabled={disabled || !toolbarState.canOutdent}
                onClick={() => editor.chain().focus().liftListItem(listItem).run()}
                icon={<MenuFoldOutlined />}
              />
              <ToolbarButton
                title="Tambah inden"
                disabled={disabled || !toolbarState.canIndent}
                onClick={() => editor.chain().focus().sinkListItem(listItem).run()}
                icon={<MenuUnfoldOutlined />}
              />
            </ToolbarGroup>
          </div>

          <div className="smartmaps-article-tool-row">
            <ToolbarGroup label="Sisipkan media dan tabel">
              <ToolbarButton
                title="Upload gambar"
                disabled={disabled || Boolean(imageFile)}
                onClick={() => imageInputRef.current?.click()}
                icon={<PictureOutlined />}
              >
                Gambar
              </ToolbarButton>
              <ToolbarButton
                title="Sisipkan PDF"
                disabled={disabled || isUploadingPdf}
                onClick={() => {
                  pdfUploadModeRef.current = "insert";
                  pdfInputRef.current?.click();
                }}
                icon={<FilePdfOutlined />}
              >
                PDF
              </ToolbarButton>
              <ToolbarButton
                title="Sisipkan tabel"
                disabled={disabled || inTable}
                onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                icon={<TableOutlined />}
              >
                Tabel
              </ToolbarButton>
            </ToolbarGroup>

            <ToolbarGroup label="Sisipkan blok">
              <ToolbarButton
                title="Kutipan"
                disabled={disabled}
                active={toolbarState.blockquote}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                icon={<QuoteIcon />}
              >
                Kutipan
              </ToolbarButton>
              <ToolbarButton
                title="Blok informasi"
                disabled={disabled}
                active={inCallout}
                onClick={() => insertCallout()}
                icon={<BgColorsOutlined />}
              >
                Blok info
              </ToolbarButton>
              <ToolbarButton
                title="Blok kode"
                disabled={disabled}
                active={toolbarState.codeBlock}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                icon={<CodeOutlined />}
              />
              <ToolbarButton
                title="Garis pemisah"
                disabled={disabled}
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
                icon={<MinusOutlined />}
              />
            </ToolbarGroup>
          </div>

          {inTable || isImageSelected || isPdfSelected || inCallout ? (
            <div className="smartmaps-article-tool-row smartmaps-article-tool-context">
              {inTable ? (
                <ToolbarGroup label="Ubah tabel">
                  <Button size="small" aria-label="Baris" disabled={disabled} icon={<PlusOutlined aria-hidden />}
                    onClick={() => editor.chain().focus().addRowAfter().run()}>
                    Baris
                  </Button>
                  <Button size="small" aria-label="Kolom" disabled={disabled} icon={<PlusOutlined aria-hidden />}
                    onClick={() => editor.chain().focus().addColumnAfter().run()}>
                    Kolom
                  </Button>
                  <Dropdown
                    trigger={["click"]}
                    menu={{ items: [
                      { key: "header", label: "Alihkan baris judul", onClick: () => editor.chain().focus().toggleHeaderRow().run() },
                      { key: "merge", label: "Gabungkan sel", disabled: !toolbarState.canMerge, onClick: () => editor.chain().focus().mergeCells().run() },
                      { key: "split", label: "Pisahkan sel", disabled: !toolbarState.canSplit, onClick: () => editor.chain().focus().splitCell().run() },
                      { type: "divider" },
                      { key: "row", label: "Hapus baris", danger: true, onClick: () => editor.chain().focus().deleteRow().run() },
                      { key: "column", label: "Hapus kolom", danger: true, onClick: () => editor.chain().focus().deleteColumn().run() },
                      { key: "table", label: "Hapus tabel", danger: true, onClick: () => editor.chain().focus().deleteTable().run() },
                    ] }}
                  >
                    <Button size="small" aria-label="Opsi tabel" disabled={disabled} icon={<DownOutlined aria-hidden />} iconPlacement="end">Opsi tabel</Button>
                  </Dropdown>
                </ToolbarGroup>
              ) : null}
              {isImageSelected ? (
                <ToolbarGroup label="Ubah gambar">
                  <ToolbarButton
                    title="Caption gambar"
                    disabled={disabled}
                    active={isCaptionModalOpen}
                    onClick={openCaptionModal}
                    icon={<EditOutlined />}
                  >
                    Caption gambar
                  </ToolbarButton>
                </ToolbarGroup>
              ) : null}
              {isPdfSelected ? (
                <ToolbarGroup label="Ubah PDF">
                  <Button size="small" disabled={disabled} onClick={openPdfMetaModal}>Detail PDF</Button>
                  <Button size="small" disabled={disabled || isUploadingPdf} onClick={replaceSelectedPdf}>Ganti PDF</Button>
                  <Button size="small" danger disabled={disabled} onClick={removeSelectedPdf}>Hapus PDF</Button>
                </ToolbarGroup>
              ) : null}
              {inCallout ? (
                <ToolbarGroup label="Ubah blok informasi">
                  <Select
                    aria-label="Jenis blok informasi"
                    size="small"
                    value={toolbarState.calloutVariant}
                    style={{ width: 108 }}
                    disabled={disabled}
                    onChange={updateCalloutVariant}
                    options={[
                      { value: "info", label: "Info" },
                      { value: "success", label: "Sukses" },
                      { value: "warning", label: "Penting" },
                    ]}
                  />
                  <Button size="small" danger disabled={disabled} onClick={removeActiveCallout}>Lepas blok</Button>
                </ToolbarGroup>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="smartmaps-article-editor-body">
          {!disabled ? (
            <BubbleMenu
              editor={editor}
              updateDelay={0}
              options={selectionMenuOptions}
              className="smartmaps-article-bubble"
              aria-label="Format teks terpilih"
            >
              {marks.filter((mark) => mark.name !== "strike").map((mark) => (
                <ToolbarButton
                  key={mark.name}
                  title={mark.label}
                  active={toolbarState[mark.name]}
                  onClick={mark.toggle}
                  icon={mark.icon}
                />
              ))}
              <ToolbarButton title="Tautan" active={toolbarState.link} onClick={openLinkModal} icon={<LinkOutlined />} />
            </BubbleMenu>
          ) : null}
          <EditorContent editor={editor} />
        </div>
      </div>

      <Modal
        open={isCaptionModalOpen}
        title="Caption gambar"
        okText="Simpan"
        cancelText="Batal"
        onCancel={closeCaptionModal}
        onOk={() => {
          updateSelectedImageCaption(captionDraft);
          setSelectedImageCaption(captionDraft);
          closeCaptionModal();
        }}
      >
        <Input
          autoFocus
          value={captionDraft}
          placeholder="Tulis caption untuk gambar yang dipilih"
          onChange={(event) => setCaptionDraft(event.target.value)}
        />
      </Modal>

      <Modal
        open={isPdfMetaModalOpen}
        title="Detail PDF"
        okText="Simpan"
        cancelText="Batal"
        onCancel={closePdfMetaModal}
        onOk={() => {
          updateSelectedPdfMeta(pdfTitleDraft, pdfCaptionDraft);
          setSelectedPdfTitle(pdfTitleDraft.trim() || "Dokumen PDF");
          setSelectedPdfCaption(pdfCaptionDraft.trim());
          closePdfMetaModal();
        }}
      >
        <div className="flex flex-col gap-3">
          <Input
            autoFocus
            value={pdfTitleDraft}
            placeholder="Judul PDF"
            onChange={(event) => setPdfTitleDraft(event.target.value)}
          />
          <Input.TextArea
            value={pdfCaptionDraft}
            placeholder="Caption PDF (opsional)"
            autoSize={{ minRows: 3, maxRows: 6 }}
            onChange={(event) => setPdfCaptionDraft(event.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={isLinkModalOpen}
        title="Tautan artikel"
        okText="Simpan"
        cancelText="Batal"
        onCancel={closeLinkModal}
        onOk={saveLink}
        footer={[
          toolbarState.link ? (
            <Button key="unlink" danger onClick={removeLink}>
              Hapus tautan
            </Button>
          ) : null,
          <Button key="cancel" onClick={closeLinkModal}>
            Batal
          </Button>,
          <Button key="submit" type="primary" onClick={saveLink}>
            Simpan
          </Button>,
        ]}
      >
        <Input
          autoFocus
          value={linkDraft}
          placeholder="https://contoh.com/artikel"
          onChange={(event) => setLinkDraft(event.target.value)}
        />
      </Modal>

      <style jsx global>{`
        .smartmaps-article-editor-content p {
          margin: 0 0 0.9rem;
        }
        .smartmaps-article-editor-content p:last-child {
          margin-bottom: 0;
        }
        .smartmaps-article-editor-content h1,
        .smartmaps-article-editor-content h2,
        .smartmaps-article-editor-content h3 {
          margin: 1.1rem 0 0.65rem;
          font-weight: 700;
          color: var(--foreground);
          line-height: 1.3;
        }
        .smartmaps-article-editor-content h1 {
          font-size: 1.5rem;
        }
        .smartmaps-article-editor-content h2 {
          font-size: 1.25rem;
        }
        .smartmaps-article-editor-content h3 {
          font-size: 1.1rem;
        }
        .smartmaps-article-editor-content ul,
        .smartmaps-article-editor-content ol {
          margin: 0 0 1rem;
          padding-left: 1.3rem;
        }
        .smartmaps-article-editor-content blockquote {
          margin: 1rem 0;
          padding: 0.9rem 1rem;
          border-left: 4px solid #2563eb;
          border-radius: 0 16px 16px 0;
          background: linear-gradient(180deg, rgba(239, 246, 255, 0.92), rgba(248, 250, 252, 0.96));
          color: #334155;
        }
        .smartmaps-article-editor-content .smartmaps-callout {
          margin: 1rem 0;
          padding: 1rem 1rem 0.15rem;
          border-radius: 18px;
          border: 1px solid rgba(191, 219, 254, 0.92);
          background: rgba(239, 246, 255, 0.84);
        }
        .smartmaps-article-editor-content .smartmaps-callout--success {
          border-color: rgba(110, 231, 183, 0.9);
          background: rgba(220, 252, 231, 0.84);
        }
        .smartmaps-article-editor-content .smartmaps-callout--warning {
          border-color: rgba(252, 211, 77, 0.9);
          background: rgba(254, 243, 199, 0.88);
        }
        .smartmaps-article-editor-content table {
          width: 100%;
          margin: 1rem 0;
          border-collapse: collapse;
          table-layout: fixed;
          overflow: hidden;
          border-radius: 14px;
          border: 1px solid rgba(226, 232, 240, 0.92);
        }
        .smartmaps-article-editor-content th,
        .smartmaps-article-editor-content td {
          min-width: 96px;
          padding: 0.7rem 0.8rem;
          border: 1px solid rgba(226, 232, 240, 0.92);
          vertical-align: top;
        }
        .smartmaps-article-editor-content th {
          background: rgba(239, 246, 255, 0.86);
          color: #0f172a;
          font-weight: 700;
        }
        .smartmaps-article-editor-content img {
          display: block;
          max-width: 100%;
          height: auto;
          margin: 1rem 0;
          border-radius: 16px;
        }
        .smartmaps-article-editor-content [data-pdf-embed] {
          position: relative;
          display: block;
          margin: 1rem 0;
          border-radius: 18px;
          border: 1px solid rgba(96, 165, 250, 0.28);
          background: linear-gradient(180deg, rgba(239, 246, 255, 0.92), rgba(255, 255, 255, 0.98));
          padding: 1rem 1rem 0.95rem;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5);
        }
        .smartmaps-article-editor-content .smartmaps-pdf-embed-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 22px;
          border-radius: 999px;
          border: 1px solid rgba(59, 130, 246, 0.22);
          background: #eef4ff;
          padding: 0 9px;
          font-size: 10px;
          font-weight: 800;
          line-height: 1;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #1d4ed8;
        }
        .smartmaps-article-editor-content .smartmaps-pdf-embed-title {
          display: block;
          margin-top: 0.75rem;
          font-size: 14px;
          line-height: 1.55;
          font-weight: 700;
          color: #0f172a;
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .smartmaps-article-editor-content .smartmaps-pdf-embed-caption {
          margin: 0.42rem 0 0;
          font-size: 12px;
          line-height: 1.6;
          color: #64748b;
          white-space: normal;
          overflow-wrap: anywhere;
        }
        html.theme-dark .smartmaps-article-editor-content [data-pdf-embed] {
          border-color: rgba(125, 172, 255, 0.22);
          background: linear-gradient(180deg, rgba(19, 35, 61, 0.98), rgba(15, 23, 42, 0.98));
          box-shadow: inset 0 1px 0 rgba(148, 163, 184, 0.08);
        }
        html.theme-dark .smartmaps-article-editor-content .smartmaps-pdf-embed-badge {
          border-color: rgba(125, 172, 255, 0.28);
          background: rgba(39, 68, 116, 0.86);
          color: #dbeafe;
        }
        html.theme-dark .smartmaps-article-editor-content .smartmaps-pdf-embed-title {
          color: #e8f1fd;
        }
        html.theme-dark .smartmaps-article-editor-content .smartmaps-pdf-embed-caption {
          color: #a6b6cc;
        }
        .smartmaps-article-editor-content img[style*="text-align: center"] {
          margin-left: auto;
          margin-right: auto;
        }
        .smartmaps-article-editor-content img[style*="text-align: right"] {
          margin-left: auto;
        }
        .smartmaps-article-editor-content [style*="text-align: center"] img {
          margin-left: auto;
          margin-right: auto;
        }
        .smartmaps-article-editor-content [style*="text-align: right"] img {
          margin-left: auto;
        }
        .smartmaps-article-editor-content li {
          margin: 0.2rem 0;
        }
        .smartmaps-article-editor-content p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #94a3b8;
          pointer-events: none;
          height: 0;
        }
      `}</style>
    </>
  );
}
