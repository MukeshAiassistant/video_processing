import {useMemo} from 'react';
import {VisionCameraProxy, type Frame} from 'react-native-vision-camera';

export interface IPath {
  x: number;
  y: number;
}

export interface Motion {
  from: IPath;
  to: IPath;
  labels: Array<string[]>;
  trackingId: string;
}

export interface Bounds {
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface MotionDetectionOptions {
  /**
   * Sensitivity level for motion detection (higher values = more sensitive).
   *
   * @default 0.5
   */
  sensitivity?: number;

  /**
   * Minimum movement threshold to trigger motion detection.
   *
   * @default 0.1
   */
  threshold?: number;

  /**
   * Whether to return motion area bounds.
   *
   * @default true
   */
  returnBounds?: boolean;
}

/**
 * Create a new instance of motion detector plugin
 *
 * @param {MotionDetectionOptions | undefined} options Detection options
 * @returns {MotionDetectorPlugin} Plugin instance
 */
function createPoseDetectorPlugin(
  options?: MotionDetectionOptions,
): MotionDetectorPlugin {
  const plugin = VisionCameraProxy.initFrameProcessorPlugin('detectPosition', {
    ...options,
  });

  if (!plugin) {
    throw new Error('Failed to load Frame Processor Plugin "poseDetector"!');
  }

  return {
    detectPosition: (frame: Frame): Motion => {
      'worklet';
      // @ts-ignore
      return plugin.call(frame) as Motion;
    },
  };
}

type MotionDetectorPlugin = {
  /**
   * Detect motion in the frame.
   *
   * @param {Frame} frame Frame to analyze motion
   */
  detectPosition: (frame: Frame) => Motion[];
};

/**
 * Use an instance of motion detector plugin.
 *
 * @param {MotionDetectionOptions | undefined} options Detection options
 * @returns {MotionDetectorPlugin} Memoized plugin instance
 */
export function usePoseDetector(
  options?: MotionDetectionOptions,
): MotionDetectorPlugin {
  return useMemo(() => createPoseDetectorPlugin(options), [options]);
}
