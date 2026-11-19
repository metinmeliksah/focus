export function readCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }

  const key = `${encodeURIComponent(name)}=`;
  const found = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(key));

  if (!found) {
    return null;
  }

  return decodeURIComponent(found.slice(key.length));
}

export function writeCookie(name: string, value: string, days = 365): void {
  if (typeof document === "undefined") {
    return;
  }

  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}