function safePhotoURL(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, document.baseURI);
    const project = new URL('./', document.baseURI);
    if (url.username || url.password || url.hash) return null;
    if (url.origin === project.origin && url.pathname.startsWith(project.pathname) &&
        /\.(?:jpe?g|png|webp|gif|avif)$/i.test(url.pathname)) return url.href;
    if (url.protocol === 'https:' && (url.hostname === 'drive.google.com' ||
        url.hostname === 'drive.usercontent.google.com' || url.hostname.endsWith('.googleusercontent.com'))) return url.href;
  } catch {}
  return null;
}
