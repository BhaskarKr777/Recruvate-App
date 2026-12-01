import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export const SUPABASE_SAFE_VIDEO_BYTES = 45 * 1024 * 1024; // 45 MB ceiling under 50 MB Supabase limit
export const AUTO_COMPRESS_THRESHOLD_BYTES = 35 * 1024 * 1024; // Compress any video > 35 MB

let ffmpegInstance = null;
let ffmpegLoadPromise = null;

async function getFFmpeg() {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (ffmpegLoadPromise) return ffmpegLoadPromise;

  ffmpegLoadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await ffmpegLoadPromise;
  } catch (err) {
    ffmpegLoadPromise = null;
    throw err;
  }
}

/**
 * Fallback real-time compression using HTMLVideoElement.captureStream + MediaRecorder
 * when WebAssembly FFmpeg cannot load (e.g. restricted network).
 */
async function compressWithMediaRecorder(file, targetBytes, onProgress) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => URL.revokeObjectURL(url);

    video.onloadedmetadata = () => {
      const duration = Math.max(10, Number.isFinite(video.duration) ? video.duration : 60);
      const stream = video.captureStream?.() || video.mozCaptureStream?.();
      if (!stream) {
        cleanup();
        reject(new Error('Browser does not support video stream compression.'));
        return;
      }

      const targetTotalBps = Math.floor((targetBytes * 8) / duration);
      const videoBps = Math.max(350_000, Math.min(1_800_000, targetTotalBps - 96_000));
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: videoBps,
        audioBitsPerSecond: 96_000,
      });

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        cleanup();
        const blob = new Blob(chunks, { type: 'video/webm' });
        const baseName = (file.name || 'video').replace(/\.[^.]+$/, '');
        resolve(new File([blob], `${baseName}-compressed.webm`, { type: 'video/webm' }));
      };

      recorder.onerror = () => {
        cleanup();
        reject(new Error('MediaRecorder compression failed.'));
      };

      video.ontimeupdate = () => {
        if (onProgress && video.duration) {
          onProgress(Math.min(99, Math.round((video.currentTime / video.duration) * 100)));
        }
      };

      video.onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };

      recorder.start(250);
      video.play().catch((err) => {
        cleanup();
        reject(err);
      });
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Unable to read video file for compression.'));
    };
  });
}

/**
 * Automatically compresses video files larger than `thresholdMB` (default 35 MB)
 * so uploads like 80 MB phone videos fit comfortably under Supabase's 50 MB limit.
 */
export async function compressVideoIfNeeded(
  file,
  {
    durationSeconds = 0,
    thresholdMB = 35,
    targetMaxMB = 30,
    onProgress,
  } = {}
) {
  if (!file) return file;
  const thresholdBytes = thresholdMB * 1024 * 1024;
  if (file.size <= thresholdBytes) {
    return file;
  }

  const targetBytes = targetMaxMB * 1024 * 1024;
  const estDuration = Math.max(15, durationSeconds || 60);
  // Target bitrate in kbps leaving room for 96k audio + MP4 container overhead
  const targetVideoKbps = Math.max(
    450,
    Math.min(2000, Math.floor((targetBytes * 8) / 1000 / estDuration) - 110)
  );

  const extMatch = (file.name || '').match(/\.([a-z0-9]+)$/i);
  const inputExt = extMatch ? extMatch[1].toLowerCase() : 'mp4';
  const inputName = `input_${Date.now()}.${inputExt}`;
  const outputName = `output_${Date.now()}.mp4`;

  try {
    onProgress?.(5);
    const ffmpeg = await getFFmpeg();

    const progressHandler = ({ progress }) => {
      if (typeof progress === 'number' && Number.isFinite(progress)) {
        onProgress?.(Math.min(99, Math.max(5, Math.round(progress * 100))));
      }
    };
    ffmpeg.on('progress', progressHandler);

    try {
      await ffmpeg.writeFile(inputName, await fetchFile(file));
      await ffmpeg.exec([
        '-i', inputName,
        '-vf', "scale='min(720,iw)':-2",
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '28',
        '-maxrate', `${targetVideoKbps}k`,
        '-bufsize', `${targetVideoKbps * 2}k`,
        '-c:a', 'aac',
        '-b:a', '96k',
        '-movflags', '+faststart',
        outputName,
      ]);

      const data = await ffmpeg.readFile(outputName);
      onProgress?.(100);
      const baseName = (file.name || 'intro').replace(/\.[^.]+$/, '');
      const compressedFile = new File([data.buffer], `${baseName}-compressed.mp4`, {
        type: 'video/mp4',
      });

      if (compressedFile.size < file.size && compressedFile.size <= SUPABASE_SAFE_VIDEO_BYTES) {
        return compressedFile;
      }
      // If still above 45 MB (e.g., very long/dense file), re-encode tighter or return smallest
      if (compressedFile.size <= SUPABASE_SAFE_VIDEO_BYTES) {
        return compressedFile;
      }
    } finally {
      ffmpeg.off?.('progress', progressHandler);
      await ffmpeg.deleteFile(inputName).catch(() => {});
      await ffmpeg.deleteFile(outputName).catch(() => {});
    }
  } catch (wasmErr) {
    console.warn('FFmpeg WASM compression fallback:', wasmErr?.message || wasmErr);
  }

  // Fallback to native browser MediaRecorder compression
  const fallbackFile = await compressWithMediaRecorder(file, targetBytes, onProgress);
  if (fallbackFile.size > SUPABASE_SAFE_VIDEO_BYTES) {
    throw new Error(
      `Compressed video is still ${(fallbackFile.size / (1024 * 1024)).toFixed(1)} MB (limit 50 MB). Please trim or lower resolution.`
    );
  }
  return fallbackFile;
}
