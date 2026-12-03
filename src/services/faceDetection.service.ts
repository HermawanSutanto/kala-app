import { NativeModules, Platform } from 'react-native';

export interface FaceDetectionResult {
  faceCount: number;
  focalX: number;
  focalY: number;
  smileScore: number;
  hasSmile: boolean;
}

const DEFAULT_RESULT: FaceDetectionResult = {
  faceCount: 0,
  focalX: 0.5,
  focalY: 0.5,
  smileScore: 0,
  hasSmile: false,
};

interface NativeFaceModule {
  detectFaces?: (uri: string) => Promise<{
    faceCount?: number;
    focalX?: number;
    focalY?: number;
    smileScore?: number;
    hasSmile?: boolean;
  }>;
}

export async function detectFacesOnImage(uri: string): Promise<FaceDetectionResult> {
  if (Platform.OS !== 'android' || !uri) {
    return DEFAULT_RESULT;
  }

  const nativeMod = NativeModules.KalaFaceDetector as NativeFaceModule | undefined;
  if (!nativeMod?.detectFaces) {
    return DEFAULT_RESULT;
  }

  try {
    const raw = await nativeMod.detectFaces(uri);
    const faceCount = typeof raw.faceCount === 'number' ? raw.faceCount : 0;
    const focalX =
      typeof raw.focalX === 'number' && Number.isFinite(raw.focalX)
        ? Math.max(0.05, Math.min(0.95, raw.focalX))
        : 0.5;
    const focalY =
      typeof raw.focalY === 'number' && Number.isFinite(raw.focalY)
        ? Math.max(0.05, Math.min(0.95, raw.focalY))
        : 0.5;
    const smileScore =
      typeof raw.smileScore === 'number' && Number.isFinite(raw.smileScore)
        ? Math.max(0, Math.min(1, raw.smileScore))
        : 0;
    return {
      faceCount,
      focalX,
      focalY,
      smileScore,
      hasSmile: Boolean(raw.hasSmile || smileScore >= 0.65),
    };
  } catch {
    return DEFAULT_RESULT;
  }
}
