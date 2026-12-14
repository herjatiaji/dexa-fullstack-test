import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';

export interface TrackedFace {
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
}

let detectorPromise: Promise<FaceDetector> | null = null;

async function createDetector(): Promise<FaceDetector> {
  const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');

  try {
    return await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: '/mediapipe/blaze_face_short_range.tflite',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      minDetectionConfidence: 0.55,
    });
  } catch {
    // Fallback to CPU delegate on devices without WebGL2/GPU acceleration
    return await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: '/mediapipe/blaze_face_short_range.tflite',
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      minDetectionConfidence: 0.55,
    });
  }
}

export function getFaceDetector(): Promise<FaceDetector> {
  if (!detectorPromise) {
    detectorPromise = createDetector().catch((err) => {
      detectorPromise = null;
      throw err;
    });
  }
  return detectorPromise;
}

export function detectFacesInVideo(
  detector: FaceDetector,
  video: HTMLVideoElement,
  timestampMs: number,
): TrackedFace[] {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return [];
  }

  const result = detector.detectForVideo(video, timestampMs);
  return (result.detections || [])
    .filter((d) => Boolean(d.boundingBox))
    .map((d) => ({
      x: d.boundingBox!.originX,
      y: d.boundingBox!.originY,
      width: d.boundingBox!.width,
      height: d.boundingBox!.height,
      score: d.categories?.[0]?.score ?? 0,
    }));
}
