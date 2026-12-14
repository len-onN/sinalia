export interface AudioRecorderCallbacks {
  onTick?: (elapsedSeconds: number) => void;
  onStop?: (audioDataUrl: string, durationSeconds: number) => void;
  onError?: (reason: 'unsupported' | 'permission_denied' | 'failed') => void;
}

const MAX_DURATION_SECONDS = 60;
export const DEMO_AUDIO_PREFIX = 'data:audio/wav;base64,';

/**
 * Generates a calm, soft 2-second 8kHz mono WAV chime as a base64 Data URL
 * for offline prototype demonstration when a device has no microphone or denies permission.
 */
export function createDemoVoiceNoteDataUrl(): string {
  const sampleRate = 8000;
  const durationSec = 2;
  const numSamples = sampleRate * durationSec;
  const dataSize = numSamples * 2; // 16-bit mono PCM
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  // Gentle low-volume two-note soft sine tone (330 Hz -> 392 Hz) with smooth fade-in/out
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const freq = t < 1.0 ? 329.63 : 392.0;
    const localT = t < 1.0 ? t : t - 1.0;
    const fadeIn = Math.min(1, localT / 0.15);
    const fadeOut = Math.min(1, (1.0 - localT) / 0.25);
    const envelope = Math.max(0, fadeIn * fadeOut) * 0.12;
    const sample = Math.sin(2 * Math.PI * freq * t) * envelope;
    const pcm = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    view.setInt16(44 + i * 2, pcm, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }

  const base64 = btoa(binary);

  return `${DEMO_AUDIO_PREFIX}${base64}`;
}

export function isDemoVoiceNoteUrl(url?: string): boolean {
  return Boolean(url && url.startsWith(DEMO_AUDIO_PREFIX));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio blob'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export class AudioRecorderAdapter {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private tickIntervalId: number | null = null;
  private autoStopTimeoutId: number | null = null;
  private elapsedSeconds = 0;

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }

  async start(callbacks: AudioRecorderCallbacks): Promise<boolean> {
    if (!this.isSupported()) {
      callbacks.onError?.('unsupported');
      return false;
    }

    this.cleanupTimers();
    this.chunks = [];
    this.elapsedSeconds = 0;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      callbacks.onError?.('permission_denied');
      return false;
    }

    try {
      const preferredMimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const supportedMime = preferredMimeTypes.find(
        (mime) =>
          typeof MediaRecorder.isTypeSupported === 'function' &&
          MediaRecorder.isTypeSupported(mime),
      );

      this.mediaRecorder = supportedMime
        ? new MediaRecorder(this.stream, {
            mimeType: supportedMime,
            audioBitsPerSecond: 32000,
          })
        : new MediaRecorder(this.stream);

      this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        const finalDuration = Math.max(1, this.elapsedSeconds);
        const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type: mimeType });
        this.releaseStream();
        this.cleanupTimers();

        try {
          const dataUrl = await blobToDataUrl(blob);
          callbacks.onStop?.(dataUrl, finalDuration);
        } catch {
          callbacks.onError?.('failed');
        }
      };

      this.mediaRecorder.start(250);
      callbacks.onTick?.(0);

      this.tickIntervalId = window.setInterval(() => {
        this.elapsedSeconds += 1;
        callbacks.onTick?.(this.elapsedSeconds);
      }, 1000);

      this.autoStopTimeoutId = window.setTimeout(() => {
        if (this.isRecording()) {
          this.stop();
        }
      }, MAX_DURATION_SECONDS * 1000);

      return true;
    } catch {
      this.releaseStream();
      this.cleanupTimers();
      callbacks.onError?.('failed');
      return false;
    }
  }

  stop(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    } else {
      this.releaseStream();
      this.cleanupTimers();
    }
  }

  cancel(): void {
    this.cleanupTimers();
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.onstop = null;
      this.mediaRecorder.stop();
    }
    this.releaseStream();
    this.chunks = [];
  }

  private cleanupTimers(): void {
    if (this.tickIntervalId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.tickIntervalId);
      this.tickIntervalId = null;
    }
    if (this.autoStopTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.autoStopTimeoutId);
      this.autoStopTimeoutId = null;
    }
  }

  private releaseStream(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
  }
}

export { AudioRecorderAdapter as BrowserAudioRecorder };
