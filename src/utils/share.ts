/** DOMException is not always `instanceof Error`; check the name only. */
export function isAbortError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name: unknown }).name === 'AbortError'
  );
}

/** True when this browser will hand these File objects to the OS share sheet. */
export function canShareFiles(files: File[]) {
  if (typeof window !== 'undefined' && window.isSecureContext === false) return false;
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function') return false;
  if (typeof navigator.canShare !== 'function') return false;
  if (!files.length || !files.every((file) => file instanceof File)) return false;

  try {
    // Probe files alone: adding title/text can make canShare return false even
    // when the browser still accepts the image (and we degrade the payload later).
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

/** Pick the richest ShareData this browser will accept for these files. */
export function shareDataForFiles(
  files: File[],
  meta: { title?: string; text?: string; url?: string }
): ShareData {
  const full: ShareData = { ...meta, files };
  try {
    if (typeof navigator.canShare === 'function' && navigator.canShare(full)) {
      return full;
    }
  } catch {
    // Fall through to files-only.
  }
  return { files };
}
