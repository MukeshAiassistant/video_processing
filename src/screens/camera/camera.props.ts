import {
  Camera,
  CameraDevice,
  CameraPosition,
  CameraProps,
  CameraRuntimeError,
  Frame,
  FrameProcessorPlugin,
} from 'react-native-vision-camera';
import {Face, FaceDetectionOptions} from '../../lib';

// Enum for video modes
export enum IVideoMode {
  PHOTO = 'photo',
  VIDEO = 'video',
}

// Enum for flash modes
export enum IFlashMode {
  ON = 'on',
  OFF = 'off',
}

export enum ICameraType {
  FRONT = 'front',
  BACK = 'back',
}
// Interface for Camera
export interface ICamera {
  device: CameraDevice;
  hasPermission: boolean;
  isCameraActive: boolean;
  cameraRef: React.RefObject<Camera>;
  takePicture: () => Promise<string | undefined>;
  takeVideo: () => Promise<string | undefined>;
  setFlash: (mode: IFlashMode) => void;
  flash: IFlashMode;
  mode: IVideoMode;
  cameraType: ICameraType;
  setCameraType: (e: ICameraType) => void;
  setMode: (mode: IVideoMode) => void;
  timer: number;
  handleUiRotation?: (uiRotation: number) => void;
  handleCameraMountError?: (error: CameraRuntimeError) => void;
  faceDetectionOptions?: FaceDetectionOptions;
  faceDetectionCallback: CallbackType;
  handleFacesDetected: CallbackType;
  autoMode?: boolean;
  cameraFacing?: CameraPosition;
  frameProcessor?: any;
  handleSkiaActions?: (
    faces: Face[],
    frame: Frame,
  ) => void | (Promise<void> & CameraProps);
  boundingBoxStyle: any;
}
type CallbackType = (faces: Face[], frame: Frame) => void | Promise<void>;

// Interface for a bounding box
interface BoundingBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

// Interface for a detected object
interface DetectedObject {
  trackingId: number;
  boundingBox: BoundingBox;
  labels: string[]; // Labels like "Person", "Car", etc.
}

// Interface for motion event (when an object moves)
interface MotionEvent {
  trackingId: number;
  from: {x: number; y: number};
  to: {x: number; y: number};
  labels: string[]; // Labels of the moving object
}

// Interface for the overall response
export interface ObjectDetectionResponse {
  detectedObjects: DetectedObject[];
  motionEvents: MotionEvent[];
}
