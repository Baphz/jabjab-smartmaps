import type { NextConfig } from "next";
import { getOrganizationPhotoStorage } from "./lib/organization-photo";

const photoStorage = getOrganizationPhotoStorage();
const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: photoStorage ? [new URL(`${photoStorage.origin}${photoStorage.path}**`)] : [],
  },
};

export default nextConfig;
