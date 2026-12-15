export type SafeAudioExtension = 'webm' | 'ogg' | 'wav' | 'm4a' | 'mp3';

export interface ExtractedAudioMeta {
  mimeType: string;
  extension: SafeAudioExtension;
  base64Payload: string;
}

/**
 * Strict allowlist validator for offline audio Data URLs.
 * Matches exclusively audio/(webm|ogg|wav|x-wav|mp4|mpeg) with optional safe codecs token
 * and pure Base64 payload. Rejects any other scheme, MIME, HTML characters, or injection attempt.
 */
const SAFE_AUDIO_DATA_URL_REGEX =
  /^data:audio\/(webm|ogg|wav|x-wav|mp4|mpeg)(;codecs=[^;,"'<>\\\s]+)?;base64,([A-Za-z0-9+/=]+)$/i;

export function sanitizeSafeAudioDataUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!SAFE_AUDIO_DATA_URL_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function extractAudioExtensionAndMime(
  dataUrl: string,
): { mimeType: string; extension: SafeAudioExtension } | null {
  const safe = sanitizeSafeAudioDataUrl(dataUrl);
  if (!safe) {
    return null;
  }

  const match = SAFE_AUDIO_DATA_URL_REGEX.exec(safe);
  if (!match) {
    return null;
  }

  const subtype = match[1].toLowerCase();
  switch (subtype) {
    case 'webm':
      return { mimeType: 'audio/webm', extension: 'webm' };
    case 'ogg':
      return { mimeType: 'audio/ogg', extension: 'ogg' };
    case 'wav':
    case 'x-wav':
      return { mimeType: 'audio/wav', extension: 'wav' };
    case 'mp4':
      return { mimeType: 'audio/mp4', extension: 'm4a' };
    case 'mpeg':
      return { mimeType: 'audio/mpeg', extension: 'mp3' };
    default:
      return null;
  }
}

export function dataUrlToAudioBlob(
  dataUrl: string,
): { blob: Blob; mimeType: string; extension: SafeAudioExtension } | null {
  const safe = sanitizeSafeAudioDataUrl(dataUrl);
  if (!safe) {
    return null;
  }

  const meta = extractAudioExtensionAndMime(safe);
  const commaIdx = safe.indexOf(',');
  if (!meta || commaIdx < 0) {
    return null;
  }

  const base64Data = safe.slice(commaIdx + 1);
  try {
    const binaryStr = atob(base64Data);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i += 1) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: meta.mimeType });
    return {
      blob,
      mimeType: meta.mimeType,
      extension: meta.extension,
    };
  } catch {
    return null;
  }
}

export function formatDossierAudioFilenameBase(timestampIso: string): string {
  const parsed = new Date(timestampIso);
  if (Number.isNaN(parsed.getTime())) {
    return 'sinalia-audio-registro';
  }
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `sinalia-audio-${y}-${m}-${d}-${hh}${mm}`;
}

export function formatDossierAudioFilename(
  timestampIso: string,
  extension: SafeAudioExtension,
): string {
  return `${formatDossierAudioFilenameBase(timestampIso)}.${extension}`;
}

export function formatDossierDocumentFilename(
  extension: 'html' | 'txt',
  referenceDate: Date = new Date(),
): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `sinalia-dossie-consulta-${y}-${m}-${d}.${extension}`;
}

function sanitizeFilenameSegment(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\.(webm|ogg|wav|m4a|mp3|html|txt)$/i, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'sinalia-arquivo';
}

function triggerBrowserBlobDownload(blob: Blob, filename: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return false;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return true;
  } finally {
    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
}

export function downloadHtmlFile(filename: string, htmlContent: string): boolean {
  const finalName = filename.toLowerCase().endsWith('.html')
    ? filename
    : `${sanitizeFilenameSegment(filename)}.html`;
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  return triggerBrowserBlobDownload(blob, finalName);
}

export function downloadTextFile(filename: string, textContent: string): boolean {
  const finalName = filename.toLowerCase().endsWith('.txt')
    ? filename
    : `${sanitizeFilenameSegment(filename)}.txt`;
  const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
  return triggerBrowserBlobDownload(blob, finalName);
}

export function downloadAudioDataUrl(
  filenameBase: string,
  dataUrl: string,
): boolean {
  const converted = dataUrlToAudioBlob(dataUrl);
  if (!converted) {
    return false;
  }
  const cleanBase = sanitizeFilenameSegment(filenameBase);
  const finalFilename = `${cleanBase}.${converted.extension}`;
  return triggerBrowserBlobDownload(converted.blob, finalFilename);
}

export class DossierFileDownloader {
  downloadHtmlFile(filename: string, htmlContent: string): boolean {
    return downloadHtmlFile(filename, htmlContent);
  }

  downloadTextFile(filename: string, textContent: string): boolean {
    return downloadTextFile(filename, textContent);
  }

  extractAudioExtensionAndMime(
    dataUrl: string,
  ): { mimeType: string; extension: SafeAudioExtension } | null {
    return extractAudioExtensionAndMime(dataUrl);
  }

  downloadAudioDataUrl(filenameBase: string, dataUrl: string): boolean {
    return downloadAudioDataUrl(filenameBase, dataUrl);
  }
}

export const defaultDossierFileDownloader = new DossierFileDownloader();
