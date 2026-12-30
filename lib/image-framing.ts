const square = { width: 640, height: 640, label: "1:1" };
const photo = { width: 1200, height: 900, label: "4:3" };
const wide = { width: 1600, height: 900, label: "16:9" };
const portrait = { width: 900, height: 1200, label: "3:4" };
const logo = { width: 512, height: 512, label: "1:1" };
const icon = { width: 64, height: 64, label: "1:1" };

export const inlineImageFrames = [wide, photo, square, portrait];
export const imageFrames = {
  "lab-photo": photo,
  "head1-photo": square,
  "head2-photo": square,
  "organization-photo": square,
  "article-cover": wide,
  "article-inline": null,
  "app-logo": logo,
  "app-favicon": icon,
};

export type ImageUploadKind = keyof typeof imageFrames;
export type ImageFrame = (typeof inlineImageFrames)[number];
export type ImageFit = "cover" | "contain";
export type ImagePosition = { x: number; y: number };
type ImageSize = { width: number; height: number };

export function isCircularImageFrame(kind: ImageUploadKind) {
  return kind === "head1-photo" || kind === "head2-photo" || kind === "organization-photo";
}

export function getImageFrameLayout(
  image: ImageSize,
  frame: ImageSize,
  fit: ImageFit,
  zoom: number,
  position: ImagePosition
) {
  const fitScale = fit === "cover"
    ? Math.max(frame.width / image.width, frame.height / image.height)
    : Math.min(frame.width / image.width, frame.height / image.height);
  const scale = fitScale * zoom;
  const width = image.width * scale / frame.width;
  const height = image.height * scale / frame.height;
  const maxX = Math.abs(width - 1) / 2;
  const maxY = Math.abs(height - 1) / 2;
  const x = Math.max(-maxX, Math.min(maxX, position.x));
  const y = Math.max(-maxY, Math.min(maxY, position.y));

  return { width, height, scale, x, y, left: (1 - width) / 2 + x, top: (1 - height) / 2 + y };
}
