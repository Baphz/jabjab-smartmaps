"use client";

import { CopyOutlined, ShareAltOutlined } from "@ant-design/icons";
import { message } from "antd";
import { useId } from "react";
import {
  FacebookIcon,
  FacebookShareButton,
  LinkedinIcon,
  LinkedinShareButton,
  TelegramIcon,
  TelegramShareButton,
  WhatsappIcon,
  WhatsappShareButton,
  XIcon,
  TwitterShareButton,
} from "react-share";

type ArticleSharePanelProps = {
  url: string;
  title: string;
  summary?: string | null;
};

export default function ArticleSharePanel({ url, title, summary }: ArticleSharePanelProps) {
  const [messageApi, contextHolder] = message.useMessage();
  const shareId = useId();
  const shareTitle = summary ? `${title} — ${summary}` : title;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      messageApi.success("Tautan artikel disalin.");
    } catch {
      document.getElementById(shareId)?.focus();
      messageApi.error("Tautan dapat disalin dari kolom alamat.");
    }
  }

  return (
    <details className="publication-share">
      {contextHolder}
      <summary className="liquid-glass glass-button publication-share-toggle">
        <ShareAltOutlined aria-hidden /> Bagikan artikel
      </summary>
      <div className="publication-share-options">
        <label className="sr-only" htmlFor={shareId}>Tautan artikel</label>
        <div className="publication-share-url">
          <input id={shareId} value={url} readOnly onFocus={(event) => event.currentTarget.select()} />
          <button type="button" className="liquid-glass glass-button publication-share-copy" onClick={handleCopy}>
            <CopyOutlined aria-hidden /> Salin tautan
          </button>
        </div>
        <div className="publication-share-socials">
          <WhatsappShareButton url={url} title={shareTitle} aria-label="Bagikan ke WhatsApp"><WhatsappIcon size={26} round /></WhatsappShareButton>
          <TelegramShareButton url={url} title={shareTitle} aria-label="Bagikan ke Telegram"><TelegramIcon size={26} round /></TelegramShareButton>
          <TwitterShareButton url={url} title={shareTitle} aria-label="Bagikan ke X"><XIcon size={26} round /></TwitterShareButton>
          <FacebookShareButton url={url} hashtag="#SmartMapsLabkesda" aria-label="Bagikan ke Facebook"><FacebookIcon size={26} round /></FacebookShareButton>
          <LinkedinShareButton url={url} title={title} summary={summary ?? ""} aria-label="Bagikan ke LinkedIn"><LinkedinIcon size={26} round /></LinkedinShareButton>
        </div>
      </div>
    </details>
  );
}
