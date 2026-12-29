export function normalizePhotoPublicUrl(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(trimmed)?.[1];
  const hostnameWithPort = /^[^:]+:\d+(?:\/|[?#]|$)/.test(trimmed);
  const absoluteUrl = scheme && !hostnameWithPort ? trimmed : `https://${trimmed}`;
  const url = new URL(absoluteUrl);
  if (url.protocol !== "https:") throw new Error("R2_PUBLIC_URL must use HTTPS.");
  return url.toString().replace(/\/+$/, "");
}
