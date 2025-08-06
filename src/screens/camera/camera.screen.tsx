import React, {useMemo, useState} from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {useAnimatedStyle} from 'react-native-reanimated';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Camera} from '../../lib';
import {goBack} from '../../navigators/navigation-utilities';
import {colors} from '../../theme/colors';
import {scale} from '../../theme/scale';
import {useCamera} from './camera.hooks';
import {ICameraType, IFlashMode, IVideoMode} from './camera.props';
import createStyles from './camera.style';
import {usePositionStyle} from './positionStyle';
import Slider from '@react-native-community/slider';
import {getCameraFormat} from 'react-native-vision-camera';

export const CameraScreen = () => {
  const {
    device,
    hasPermission,
    flash,
    setFlash,
    takePicture,
    takeVideo,
    cameraRef,
    mode,
    setMode,
    isCameraActive,
    timer,
    cameraType,
    setCameraType,
    handleCameraMountError,
    handleFacesDetected,
    faceDetectionOptions,
    autoMode,
    cameraFacing,
    boundingBoxStyle,
    handleSkiaActions,
    frameProcessor,
    motionDetectionCallback,
    motionDetectionStyles,
    poseData,
    JointDot,
  } = useCamera();
  const [slider, setSlider] = useState(30);
  const {noseStyle, handleUiRotation, positionDetectionCallback} =
    usePositionStyle();
  const styles = createStyles();
  const format = useMemo(() => {
    return getCameraFormat(device, [
      {
        fps: slider,
      },
    ]);
  }, [device]);
  if (device === null)
    return (
      <View style={styles.container}>
        <Text>No device found</Text>
      </View>
    );

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text>No camera permissions</Text>
      </View>
    );
  }
  console.log(slider);
  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />
      <View />

      <Camera
        ref={cameraRef}
        style={[StyleSheet.absoluteFill]}
        device={device}
        isActive={isCameraActive}
        audio={true}
        photo={mode === IVideoMode.PHOTO}
        video={mode === IVideoMode.VIDEO}
        onError={handleCameraMountError}
        enableFpsGraph={true}
        frameProcessor={frameProcessor}
        faceDetectionCallback={handleFacesDetected}
        onUIRotationChanged={handleUiRotation}
        // @ts-ignore
        // skiaActions={handleSkiaActions}
        faceDetectionOptions={{
          ...faceDetectionOptions,
          autoMode,
          cameraFacing,
        }}
        positionDetectionCallback={positionDetectionCallback}
        motionDetectionCallback={motionDetectionCallback}
        fps={slider}
        format={format}
      />

      <Animated.View style={motionDetectionStyles} />
      <Animated.View style={noseStyle} />
      <View style={styles.iconsHeader}>
        <MaterialCommunityIcons
          onPress={goBack}
          name="chevron-left"
          size={scale(34)}
          color={colors.white}
        />
        {cameraType === ICameraType.BACK && (
          <MaterialIcons
            onPress={() =>
              setFlash(flash === IFlashMode.ON ? IFlashMode.OFF : IFlashMode.ON)
            }
            name={flash === 'off' ? 'flash-off' : 'flash-on'}
            size={scale(22)}
            color={colors.white}
          />
        )}
      </View>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={30}
        minimumTrackTintColor={colors.white}
        maximumTrackTintColor={colors.white}
        thumbTintColor={colors.white}
        value={slider}
        onValueChange={e => setSlider(e)}
        step={1}
      />
      {/* Vision Camera */}
      {/* Bottom Icons */}
      <View style={styles.iconsContainer}>
        <TouchableOpacity
          style={[{flex: 1 / 10}, styles.mb20]}
          activeOpacity={0.8}>
          <MaterialIcons
            onPress={() =>
              setCameraType(
                cameraType === ICameraType.BACK
                  ? ICameraType.FRONT
                  : ICameraType.BACK,
              )
            }
            name={'cameraswitch'}
            size={scale(32)}
            color={colors.white}
          />
        </TouchableOpacity>
        <View style={styles.videoContainer}>
          {mode === IVideoMode.VIDEO && (
            <Text style={styles.timer}>{timer}</Text>
          )}
          <TouchableOpacity
            onPress={() =>
              mode === IVideoMode.PHOTO ? takePicture() : takeVideo()
            }
            activeOpacity={0.8}
            style={[styles.search]}>
            <View
              style={[
                styles.searchInner,
                IVideoMode.VIDEO === mode && styles.video,
              ]}
            />
          </TouchableOpacity>
        </View>
        <View style={[{flex: 1 / 10}, styles.mb20]}>
          <MaterialCommunityIcons
            onPress={() =>
              setMode(
                mode === IVideoMode.PHOTO ? IVideoMode.VIDEO : IVideoMode.PHOTO,
              )
            }
            name={mode !== IVideoMode.VIDEO ? 'video' : 'camera'}
            size={scale(32)}
            color={colors.white}
          />
        </View>
      </View>
    </View>
  );
};
