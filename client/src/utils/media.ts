const configuredUploadsUrl = (import.meta.env.VITE_UPLOADS_URL ?? '').trim();
const UPLOADS_BASE = (configuredUploadsUrl || '/uploads').replace(/\/+$/, '');

export function resolveUploadUrl(value: string | null | undefined): string | null {
  if (!value) return null;

  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value;
  }

  if (value.startsWith('/uploads/')) {
    return `${UPLOADS_BASE}${value.slice('/uploads'.length)}`;
  }

  if (value.startsWith('/')) return value;

  return `${UPLOADS_BASE}/${value.replace(/^\/+/, '')}`;
}

export function resolveAvatarUrl(value: string | null | undefined): string {
  return resolveUploadUrl(value) ?? '/Defpfp.png';
}
