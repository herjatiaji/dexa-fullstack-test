import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ScanFace,
  SwitchCamera,
  Trash2,
  Upload,
} from 'lucide-react';
import { detectFacesInVideo, getFaceDetector, TrackedFace } from '../../lib/faceTracker';
import { Button } from './Button';

export interface ImageUploadCaptureProps {
  file: File | null;
  onChange: (file: File | null) => void;
  required?: boolean;
  label?: string;
  maxSizeMb?: number;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

type TrackerStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  label?: string,
) {
  const corner = Math.max(14, Math.min(28, Math.min(w, h) * 0.22));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle translucent fill
  ctx.fillStyle = color === '#10b981' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)';
  ctx.fillRect(x, y, w, h);

  ctx.beginPath();
  // Top-left
  ctx.moveTo(x, y + corner);
  ctx.lineTo(x, y);
  ctx.lineTo(x + corner, y);
  // Top-right
  ctx.moveTo(x + w - corner, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + corner);
  // Bottom-right
  ctx.moveTo(x + w, y + h - corner);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - corner, y + h);
  // Bottom-left
  ctx.moveTo(x + corner, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - corner);
  ctx.stroke();

  if (label) {
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    const textWidth = ctx.measureText(label).width;
    const pillW = textWidth + 14;
    const pillH = 22;
    const pillX = Math.max(8, Math.min(x, ctx.canvas.width - pillW - 8));
    const pillY = y > pillH + 10 ? y - pillH - 6 : y + h + 6;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 6);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, pillX + 7, pillY + 15);
  }
  ctx.restore();
}

export const ImageUploadCapture: React.FC<ImageUploadCaptureProps> = ({
  file,
  onChange,
  required = false,
  label = 'Foto Bukti WFH',
  maxSizeMb = 5,
}) => {
  const [mode, setMode] = useState<'upload' | 'camera'>('upload');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const [trackerStatus, setTrackerStatus] = useState<TrackerStatus>('idle');
  const [faceCount, setFaceCount] = useState(0);
  const [confidence, setConfidence] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedBoxRef = useRef<TrackedFace | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const stopTrackingLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    smoothedBoxRef.current = null;
    lastVideoTimeRef.current = -1;
    setFaceCount(0);
    setConfidence(0);
  }, []);

  const stopCamera = useCallback(() => {
    stopTrackingLoop();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, [stopTrackingLoop]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const validateAndSelect = (selected: File | null) => {
    setError(null);
    if (!selected) {
      onChange(null);
      return;
    }
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    if (selected.size > maxSizeMb * 1024 * 1024) {
      setError(`Ukuran file maksimal ${maxSizeMb} MB.`);
      return;
    }
    onChange(selected);
  };

  // Run live face tracking loop while camera is active
  useEffect(() => {
    if (!cameraActive) return;

    let cancelled = false;
    setTrackerStatus('loading');

    getFaceDetector()
      .then((detector) => {
        if (cancelled) return;
        setTrackerStatus('ready');

        const renderLoop = () => {
          if (cancelled) return;

          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
            const displayW = video.clientWidth || video.videoWidth;
            const displayH = video.clientHeight || video.videoHeight;

            if (canvas.width !== displayW || canvas.height !== displayH) {
              canvas.width = displayW;
              canvas.height = displayH;
            }

            if (video.currentTime !== lastVideoTimeRef.current) {
              lastVideoTimeRef.current = video.currentTime;
              const faces = detectFacesInVideo(detector, video, performance.now());

              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                // Compute object-cover transform so overlay aligns accurately on all aspect ratios
                const videoRatio = video.videoWidth / video.videoHeight;
                const displayRatio = displayW / displayH;
                let scale: number;
                let offsetX = 0;
                let offsetY = 0;

                if (videoRatio > displayRatio) {
                  scale = displayH / video.videoHeight;
                  offsetX = (displayW - video.videoWidth * scale) / 2;
                } else {
                  scale = displayW / video.videoWidth;
                  offsetY = (displayH - video.videoHeight * scale) / 2;
                }

                const mirror = facingMode === 'user';

                setFaceCount(faces.length);

                if (faces.length === 0) {
                  smoothedBoxRef.current = null;
                  setConfidence(0);

                  // Subtle center framing guide when no face is found
                  const guideW = Math.min(displayW * 0.44, 210);
                  const guideH = guideW * 1.25;
                  const gx = (displayW - guideW) / 2;
                  const gy = (displayH - guideH) / 2;
                  ctx.save();
                  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
                  ctx.setLineDash([6, 6]);
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.roundRect(gx, gy, guideW, guideH, 16);
                  ctx.stroke();
                  ctx.restore();
                } else {
                  const primary = faces[0];
                  setConfidence(Math.round(primary.score * 100));

                  const mapBox = (face: TrackedFace) => {
                    const rawX = face.x * scale + offsetX;
                    const mappedW = face.width * scale;
                    const mappedH = face.height * scale;
                    const mappedY = face.y * scale + offsetY;
                    const mappedX = mirror ? displayW - rawX - mappedW : rawX;
                    return { x: mappedX, y: mappedY, width: mappedW, height: mappedH, score: face.score };
                  };

                  const mappedPrimary = mapBox(primary);
                  if (!smoothedBoxRef.current) {
                    smoothedBoxRef.current = mappedPrimary;
                  } else {
                    const alpha = 0.35;
                    const prev = smoothedBoxRef.current;
                    smoothedBoxRef.current = {
                      x: prev.x + (mappedPrimary.x - prev.x) * alpha,
                      y: prev.y + (mappedPrimary.y - prev.y) * alpha,
                      width: prev.width + (mappedPrimary.width - prev.width) * alpha,
                      height: prev.height + (mappedPrimary.height - prev.height) * alpha,
                      score: mappedPrimary.score,
                    };
                  }

                  const boxColor = faces.length === 1 ? '#10b981' : '#f59e0b';
                  const s = smoothedBoxRef.current;
                  drawCornerBrackets(
                    ctx,
                    s.x,
                    s.y,
                    s.width,
                    s.height,
                    boxColor,
                    `Wajah · ${Math.round(s.score * 100)}%`,
                  );

                  // Draw additional detected faces if > 1
                  for (let i = 1; i < faces.length; i++) {
                    const extra = mapBox(faces[i]);
                    drawCornerBrackets(ctx, extra.x, extra.y, extra.width, extra.height, '#f59e0b');
                  }
                }
              }
            }
          }

          rafRef.current = requestAnimationFrame(renderLoop);
        };

        rafRef.current = requestAnimationFrame(renderLoop);
      })
      .catch(() => {
        if (!cancelled) {
          setTrackerStatus('unavailable');
        }
      });

    return () => {
      cancelled = true;
      stopTrackingLoop();
    };
  }, [cameraActive, facingMode, stopTrackingLoop]);

  const startCamera = async (nextFacing: 'user' | 'environment' = facingMode) => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Browser ini tidak mendukung akses kamera. Gunakan mode upload file.');
      return;
    }

    stopCamera();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: nextFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(nextFacing);
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      setError('Tidak dapat mengakses kamera. Pastikan izin kamera aktif atau gunakan upload file.');
    }
  };

  const toggleFacingMode = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    startCamera(next);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Gagal mengambil gambar dari kamera.');
          return;
        }
        const capturedFile = new File([blob], `wfh-face-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopCamera();
        validateAndSelect(capturedFile);
      },
      'image/jpeg',
      0.9,
    );
  };

  const handleModeChange = (nextMode: 'upload' | 'camera') => {
    setError(null);
    if (nextMode === 'upload') {
      stopCamera();
    }
    setMode(nextMode);
  };

  const canCapture = trackerStatus === 'unavailable' || faceCount === 1;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-red-500">*</span>}
        </label>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => handleModeChange('upload')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              mode === 'upload'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Foto
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('camera')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
              mode === 'camera'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScanFace className="h-3.5 w-3.5" />
            Kamera Face Tracking
          </button>
        </div>
      </div>

      {previewUrl ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          <img
            src={previewUrl}
            alt="Preview bukti WFH"
            className="max-h-64 w-full bg-slate-900/5 object-contain sm:max-h-72 phone-land:max-h-44"
          />
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
            <span className="truncate font-medium">
              {file?.name} ({((file?.size || 0) / 1024).toFixed(0)} KB)
            </span>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="inline-flex shrink-0 items-center gap-1 font-medium text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>
        </div>
      ) : mode === 'upload' ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const dropped = e.dataTransfer.files?.[0] || null;
            validateAndSelect(dropped);
          }}
          onClick={() => fileInputRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition-colors hover:border-brand-500 hover:bg-brand-50/30 phone-land:py-4"
        >
          <Upload className="h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            Klik untuk memilih foto atau tarik file ke sini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            JPG, PNG, atau WebP (maksimal {maxSizeMb} MB)
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => validateAndSelect(e.target.files?.[0] || null)}
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
          {cameraActive ? (
            <div>
              <div className="relative aspect-[4/3] max-h-[54dvh] w-full overflow-hidden bg-black sm:aspect-video phone-land:aspect-[16/10] phone-land:max-h-[48dvh]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                />
                <canvas
                  ref={canvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                />

                {/* Face tracking live status pill */}
                <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                  {trackerStatus === 'loading' && (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                      <span>Menyiapkan pelacakan wajah...</span>
                    </>
                  )}
                  {trackerStatus === 'ready' && faceCount === 1 && (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Wajah terdeteksi ({confidence}%)</span>
                    </>
                  )}
                  {trackerStatus === 'ready' && faceCount === 0 && (
                    <>
                      <ScanFace className="h-3.5 w-3.5 text-amber-400" />
                      <span>Posisikan wajah di dalam frame</span>
                    </>
                  )}
                  {trackerStatus === 'ready' && faceCount > 1 && (
                    <>
                      <ScanFace className="h-3.5 w-3.5 text-amber-400" />
                      <span>Terdeteksi {faceCount} wajah — pastikan hanya 1 orang</span>
                    </>
                  )}
                  {trackerStatus === 'unavailable' && (
                    <>
                      <Camera className="h-3.5 w-3.5 text-slate-300" />
                      <span>Mode kamera standar</span>
                    </>
                  )}
                </div>

                {/* Camera flip button for mobile/tablet */}
                <button
                  type="button"
                  onClick={toggleFacingMode}
                  title="Ganti kamera depan/belakang"
                  className="absolute right-3 top-3 rounded-full bg-slate-900/75 p-2 text-white transition-colors hover:bg-slate-900"
                >
                  <SwitchCamera className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-800 px-3 py-2.5">
                <p className="text-xs text-slate-300">
                  {trackerStatus === 'ready' && faceCount !== 1
                    ? 'Arahkan satu wajah dengan jelas ke kamera untuk mengambil foto.'
                    : 'Siap mengambil foto bukti WFH.'}
                </p>
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={stopCamera}>
                    Batalkan
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canCapture}
                    onClick={captureFromCamera}
                    leftIcon={<Camera className="h-4 w-4" />}
                  >
                    Ambil Foto
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center bg-slate-50 px-4 py-7 text-center phone-land:py-4">
              <ScanFace className="h-8 w-8 text-brand-700" />
              <p className="mt-2 text-sm font-medium text-slate-800">
                Ambil foto langsung dengan pelacakan wajah (Face Tracking)
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Kamera akan melacak posisi wajah Anda secara real-time untuk memastikan foto bukti WFH jelas.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-4"
                onClick={() => startCamera('user')}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Aktifkan Kamera
              </Button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
};
