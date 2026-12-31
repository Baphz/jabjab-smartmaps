export function getOrganizationPhotoStorage() {
  const storage = URL.parse(process.env.SUPABASE_URL?.trim() ?? "");
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim();
  if (!storage || storage.protocol !== "https:" || !bucket) return null;
  return { origin: storage.origin, path: `/storage/v1/object/public/${bucket}/` };
}

export function canOptimizeOrganizationPhoto(source: string) {
  const storage = getOrganizationPhotoStorage();
  const url = URL.parse(source);
  return Boolean(storage && url && url.origin === storage.origin && url.pathname.startsWith(storage.path) && !url.search);
}
