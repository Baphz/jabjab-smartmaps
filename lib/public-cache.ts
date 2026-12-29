import "server-only";

import { revalidateTag } from "next/cache";

export const PUBLIC_HOME_TAG = "public-home";
export const APP_BRANDING_TAG = "app-branding";

export function invalidatePublicHome() {
  revalidateTag(PUBLIC_HOME_TAG, { expire: 0 });
}

export function invalidateAppBranding() {
  revalidateTag(APP_BRANDING_TAG, { expire: 0 });
}
