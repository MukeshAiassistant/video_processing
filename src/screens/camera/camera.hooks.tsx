import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {ClipOp, Skia, TileMode} from '@shopify/react-native-skia';
import * as React from 'react';
import {useEffect, useState} from 'react';
import {Alert, AppState, useWindowDimensions} from 'react-native';
import KeepAwake from 'react-native-keep-awake';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  Camera,
  CameraPosition,
  DrawableFrame,
  Frame,
  useCameraDevice,
  useFrameProcessor,
  VisionCameraProxy,
} from 'react-native-vision-camera';
import {useRunOnJS} from 'react-native-worklets-core';
import {Contours, FaceDetectionOptions, Landmarks} from '../../lib';
import {colors} from '../../theme/colors';
import {
  ICamera,
  ICameraType,
  IFlashMode,
  IVideoMode,
  ObjectDetectionResponse,
} from './camera.props';

export const useCamera = (): ICamera => {
  const [hasPermission, setHasPermission] = useState(false);
  const [cameraType, setCameraType] = useState<ICameraType>(ICameraType.BACK);
  const device = useCameraDevice(cameraType);
  const [isCameraActive, setCameraActive] = useState(false);
  const cameraRef = React.useRef<Camera>(null);
  const [flash, setFlash] = useState<IFlashMode>(IFlashMode.OFF);
  const [mode, setMode] = useState<IVideoMode>(IVideoMode.PHOTO);
  const [isRecording, setIsRecording] = useState(false);
  const [videoPath, setVideoPath] = useState<string | undefined>(undefined);
  const [timer, setTimer] = useState(0); // Timer state in seconds
  const [intervalId, setIntervalId] = useState<NodeJS.Timeout | null>(null); // Interval ID to clear timer
  const {width, height} = useWindowDimensions();
  const [autoMode, setAutoMode] = useState<boolean>(true);
  const [cameraFacing, setCameraFacing] = useState<CameraPosition>('front');
  const faceDetectionOptions = React.useRef<FaceDetectionOptions>({
    performanceMode: 'fast',
    classificationMode: 'all',
    contourMode: 'all',
    landmarkMode: 'all',
    windowWidth: width,
    windowHeight: height,
  }).current;

  // face rectangle position
  //
  const aFaceW = useSharedValue(0);
  const aFaceH = useSharedValue(0);
  const aFaceX = useSharedValue(0);
  const aFaceY = useSharedValue(0);
  const aRot = useSharedValue(0);

  const posX = useSharedValue(0);
  const posY = useSharedValue(0);
  const motion = useSharedValue(false);
  const poseData = useSharedValue(null);

  const noseX = useSharedValue(0);
  const noseY = useSharedValue(0);

  const commonStyle = {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'red', // Change color if needed
  };
  const noseStyle = useAnimatedStyle(() => ({
    commonStyle,
    right: withTiming(noseX.value, {duration: 100}),
    top: withTiming(noseY.value, {duration: 100}),
    transform: [
      {
        rotate: `${aRot.value}deg`,
      },
    ],
  }));

  const boundingBoxStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    borderWidth: 4,
    borderLeftColor: colors.green,
    borderRightColor: colors.green,
    borderBottomColor: colors.green,
    borderTopColor: colors.green,
    width: withTiming(aFaceW.value, {
      duration: 100,
    }),
    height: withTiming(aFaceH.value, {
      duration: 100,
    }),
    left: withTiming(aFaceX.value, {
      duration: 100,
    }),
    top: withTiming(aFaceY.value, {
      duration: 100,
    }),
    // transform: [
    //   {
    //     rotate: `${aRot.value}deg`,
    //   },
    // ],
  }));

  const motionDetectionStyles = useAnimatedStyle(() => {
    const showBorder = motion.value;

    return {
      position: 'absolute',
      borderWidth: showBorder ? 5 : 0,
      borderColor: showBorder ? 'red' : '#000000',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    };
  });

  /**
   * Handle camera UI rotation
   *
   * @param {number} rotation Camera rotation
   */
  function handleUiRotation(rotation: number) {
    console.log(aRot.value);
    aRot.value = rotation;
  }

  /**
   * Handle detection result
   *
   * @param {Face[]} faces Detection result
   * @param {Frame} frame Current frame
   * @returns {void}
   */
  const cooldownRef = React.useRef(false);
  const motionDetectionCallback = e => {
    if (e?.motion) {
      motion.value = true;
      if (!cooldownRef.current) {
        cooldownRef.current = true;
        takePicture();
        console.log('took pic');
        // ⏳ Start cooldown timer (e.g., 5 seconds)
        setTimeout(() => {
          cooldownRef.current = false;
        }, 5000);
      }
    } else {
      motion.value = false;
    }
  };

  const positionDetectionCallback = e => {
    const position = e?.['poseData'];
    console.log('position', position);
    noseX.value = position?.['0']?.['x'];
    noseY.value = position?.['0']?.['y'];
  };

  const JointDot = ({joint}) => {
    const animatedStyle = useAnimatedStyle(() => {
      const position = poseData.value?.['poseData']?.[joint];
      return {
        position: 'absolute',
        width: 10,
        height: 10,
        backgroundColor: colors.green,
        borderRadius: 5,
        right: position ? position['x'] : -500,
        top: position ? position['y'] : -500,
      };
    });
    return <Animated.View style={animatedStyle} />;
  };

  function handleFacesDetected(faces: Face[], frame: Frame): void {
    const currentTime = Date.now();
    // console.log(faces);
    // If no faces are detected, reset values
    if (faces.length === 0) {
      aFaceW.value = 0;
      aFaceH.value = 0;
      aFaceX.value = 0;
      aFaceY.value = 0;
      return;
    }

    const {bounds} = faces[0]; // Get first detected face
    // console.log(bounds);
    const {width, height, x, y} = bounds;

    // 🔥 Increase threshold (movement must be > 30 pixels)
    // if ((dx > 30 || dy > 30) && currentTime - lastAlertTime > 3000) {
    //   lastAlertTime = currentTime; // Update last alert time
    //   runOnJS(() => {
    //     Alert.alert('🚨 Motion Detected!', 'Face movement detected.', [
    //       {text: 'OK'},
    //     ]);
    //   })();
    // }

    // Animate values to smooth transitions
    aFaceW.value = withTiming(width, {duration: 100});
    aFaceH.value = withTiming(height, {duration: 100});
    aFaceX.value = withTiming(x, {duration: 100});
    aFaceY.value = withTiming(y, {duration: 100});
  }
  /**
   * Handle skia frame actions
   *
   * @param {Face[]} faces Detection result
   * @param {DrawableFrame} frame Current frame
   * @returns {void}
   */
  function handleSkiaActions(faces: Face[], frame: DrawableFrame): void {
    'worklet';
    // if no faces are detected we do nothing
    if (Object.keys(faces).length <= 0) return;

    console.log('SKIA - faces', faces.length, 'frame', frame.toString());

    const {bounds, contours, landmarks} = faces[0];

    // draw a blur shape around the face points
    const blurRadius = 25;
    const blurFilter = Skia.ImageFilter.MakeBlur(
      blurRadius,
      blurRadius,
      TileMode.Repeat,
      null,
    );
    const blurPaint = Skia.Paint();
    blurPaint.setImageFilter(blurFilter);
    const contourPath = Skia.Path.Make();
    const necessaryContours: (keyof Contours)[] = [
      'FACE',
      'LEFT_CHEEK',
      'RIGHT_CHEEK',
    ];

    necessaryContours.map(key => {
      contours?.[key]?.map((point, index) => {
        if (index === 0) {
          // it's a starting point
          contourPath.moveTo(point.x, point.y);
        } else {
          // it's a continuation
          contourPath.lineTo(point.x, point.y);
        }
      });
      contourPath.close();
    });

    frame.save();
    frame.clipPath(contourPath, ClipOp.Intersect, true);
    frame.render(blurPaint);
    frame.restore();

    // draw mouth shape
    const mouthPath = Skia.Path.Make();
    const mouthPaint = Skia.Paint();
    mouthPaint.setColor(Skia.Color('red'));
    const necessaryLandmarks: (keyof Landmarks)[] = [
      'MOUTH_BOTTOM',
      'MOUTH_LEFT',
      'MOUTH_RIGHT',
    ];

    necessaryLandmarks.map((key, index) => {
      const point = landmarks?.[key];
      if (!point) return;

      if (index === 0) {
        // it's a starting point
        mouthPath.moveTo(point.x, point.y);
      } else {
        // it's a continuation
        mouthPath.lineTo(point.x, point.y);
      }
    });
    mouthPath.close();
    frame.drawPath(mouthPath, mouthPaint);

    // draw a rectangle around the face
    const rectPaint = Skia.Paint();
    rectPaint.setColor(Skia.Color('blue'));
    rectPaint.setStyle(1);
    rectPaint.setStrokeWidth(5);
    frame.drawRect(bounds, rectPaint);
  }

  /**
   * Hanldes camera mount error event
   *
   * @param {any} error Error event
   */
  function handleCameraMountError(error: any) {
    console.error('camera mount error', error);
  }

  // Timer function to update every second
  const startTimer = () => {
    const id = setInterval(() => {
      setTimer(prevTimer => prevTimer + 1);
    }, 1000);
    setIntervalId(id);
  };

  // Stop the timer when recording stops
  const stopTimer = () => {
    if (intervalId) {
      clearInterval(intervalId);
      setIntervalId(null);
      setTimer(0);
    }
  };

  const plugin = VisionCameraProxy.initFrameProcessorPlugin(
    'ObjectDetection',
    {},
  );

  const scanFaces = (frame: Frame): ObjectDetectionResponse => {
    'worklet'; // Ensure this runs in the VisionCamera worklet environment

    if (!plugin) {
      runOnJS(console.error)(
        'Failed to load Frame Processor Plugin "ObjectDetection"!',
      );
      return {}; // Avoid crashing
    }

    try {
      return plugin.call(frame);
    } catch (error) {
      runOnJS(console.error)('Error processing frame:', error.message);
      return {};
    }
  };

  // Function to run on JS thread and update Reanimated shared values
  const updatePosition = (x: number, y: number) => {
    'worklet'; // This makes sure it runs correctly in JS
    posX.value = withTiming(x, {duration: 1000});
    posY.value = withTiming(y, {duration: 1000});
  };

  // // Ensure updatePosition is wrapped with useCallback
  // const updatePosition = React.useCallback((x: number, y: number) => {
  //   console.log('Updating position:', x, y);
  // }, []);

  // const frameProcessor = useFrameProcessor(frame => {
  //   'worklet'; // Runs inside VisionCamera frame processor

  //   try {
  // //     const faces: ObjectDetectionResponse = scanFaces(frame);

  //     if (faces?.motionEvents?.length > 0) {
  //       const motionFrame = faces.motionEvents[0];

  //       if (
  //         motionFrame?.to?.x !== undefined &&
  //         motionFrame?.to?.y !== undefined
  //       ) {
  //         runOnJS(updatePosition)(motionFrame.to.x, motionFrame.to.y);
  //       }
  //     }
  //   } catch (error) {
  //     runOnJS(console.error)('Error in frame processor:', error.message);
  //   }
  // }, []);

  const useWorklets = useRunOnJS((motionFrame: any): void => {
    updatePosition(motionFrame.to.x, motionFrame.to.y);
  }, []);

  const frameProcessor = useFrameProcessor(frame => {
    'worklet';
    console.log('im external frameprocessor ');
    // runAtTargetFps(1, () => {
    //   'worklet';

    //   const faces: ObjectDetectionResponse = scanFaces(frame);
    //   console.log('faces', faces);
    //   if (faces?.motionEvents?.length > 0) {
    //     const motionFrame = faces.motionEvents[0];

    //     if (
    //       motionFrame?.to?.x !== undefined &&
    //       motionFrame?.to?.y !== undefined
    //     ) {
    //       // eslint-disable-next-line react-hooks/rules-of-hooks
    //       useWorklets(motionFrame);
    //     }
    //   }
    // });
  }, []);

  useEffect(() => {
    if (device) {
      setCameraActive(true);
    } else {
      setCameraActive(false);
    }
    KeepAwake.activate();
  }, [device]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      console.log('apstate', nextAppState);
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        if (isRecording) {
          checkIsVideoRecording();
          setIsRecording(false);
        }
      }
    });
    return () => subscription.remove();
  }, [isRecording]);

  const checkIsVideoRecording = async () => {
    await stopRecording();
  };

  useEffect(() => {
    if (cameraType === ICameraType.FRONT) {
      setFlash(IFlashMode.OFF);
    }
  }, [cameraType]);

  useEffect(() => {
    (async () => {
      const cameraPermission = await Camera.requestCameraPermission();
      const microphonePermission = await Camera.requestMicrophonePermission();
      console.log(cameraPermission, microphonePermission);
      if (
        cameraPermission === 'granted' &&
        microphonePermission === 'granted'
      ) {
        setHasPermission(true);
      } else {
        setHasPermission(false);
      }
    })();
  }, []);

  const saveToGallery = async (filePath: string, type: 'photo' | 'video') => {
    try {
      if (type === 'photo') {
        const savedUri = await CameraRoll.saveAsset(filePath, {type: 'photo'});
        // Alert.alert('Success', 'Photo saved to gallery!');
      } else if (type === 'video') {
        console.log('filePath', filePath);
        const savedUri = await CameraRoll.saveAsset(filePath, {type: 'video'});
        // Alert.alert('Success', 'Video saved to gallery!');
      }
      return;
    } catch (error) {
      console.error('Error saving to gallery:', error);
      Alert.alert('Error', 'Failed to save to gallery');
    }
  };

  const takePicture = async (): Promise<string | undefined> => {
    try {
      if (!cameraRef.current) {
        // Alert.alert('Error', 'Camera is not ready.');
        return;
      }
      const photo = await cameraRef.current.takePhoto({
        flash: flash, // Enable flash based on lighting
      });
      if (photo) {
        saveToGallery(photo.path, 'photo'); // Save to gallery
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
      //   Alert.alert('Error', 'Failed to capture photo.');
    }
  };

  const takeVideo = async (): Promise<string | undefined> => {
    try {
      if (isRecording) {
        console.log('Recording in progress. Stopping...');
        await stopRecording(); // Stop the current recording before starting a new one
      }

      if (!cameraRef.current) {
        Alert.alert('Error', 'Camera is not ready.');
        return undefined;
      }

      // Start recording only if no recording is in progress
      if (!isRecording) {
        setIsRecording(true); // Set the state to indicate recording has started
        setTimer(0); // Reset the timer when starting the recording
        startTimer(); // Start the timer

        const video = await cameraRef.current.startRecording({
          flash: flash,
          onRecordingFinished: video => {
            console.log('Recording finished:', video);
            saveToGallery(video.path, 'video');
            setVideoPath(video.path); // Save the video path in the state
            setIsRecording(false); // Reset the state after recording finishes
            stopTimer(); // Stop the timer after finishing recording
          },
          onRecordingError: error => {
            console.error('Error recording video:', error);
            Alert.alert('Error', 'Failed to record video.');
            setIsRecording(false); // Reset the state if an error occurs
            stopTimer(); // Stop the timer if there's an error
          },
        });
      }

      return undefined; // This will not return the video path because it's handled in onRecordingFinished
    } catch (error) {
      console.error('Error starting video recording:', error);
      Alert.alert('Error', 'Failed to start recording.');
      setIsRecording(false); // Reset the state if an error occurs
      stopTimer(); // Stop the timer if there's an error
      return undefined;
    }
  };
  const stopRecording = async (): Promise<string | undefined> => {
    try {
      if (!cameraRef.current) {
        console.error('Camera is not ready.');
        return undefined;
      }

      if (!isRecording) {
        console.log('No recording in progress.');
        return undefined;
      }

      // Stop the recording if one is in progress
      const video = await cameraRef.current.stopRecording();
      setIsRecording(false); // Reset the state after stopping the recording
      stopTimer(); // Stop the timer after stopping the recording
      return videoPath; // Return the saved video path
    } catch (error) {
      console.error('Error stopping video recording:', error);
      return undefined;
    }
  };

  return {
    device,
    hasPermission,
    isCameraActive,
    takePicture,
    takeVideo,
    cameraRef,
    setFlash,
    flash,
    setMode,
    mode,
    timer,
    cameraType,
    setCameraType,
    boundingBoxStyle,
    handleUiRotation,
    handleCameraMountError,
    handleFacesDetected,
    faceDetectionOptions,
    autoMode,
    cameraFacing,
    handleSkiaActions,
    frameProcessor,
    posX,
    posY,
    motionDetectionCallback,
    motionDetectionStyles,
    positionDetectionCallback,
    poseData,
    JointDot,
    noseStyle,
  };
};
