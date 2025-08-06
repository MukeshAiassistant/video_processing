import React, {useCallback, useEffect, useState} from 'react';
import {Alert, NativeModules, Text, TouchableOpacity, View} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import RNFS from 'react-native-fs';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Video from 'react-native-video';
import {subscribeToBoundingBox} from '../../../videoProcessor';
import {colors} from '../../theme/colors';
import createStyles from './upload.styles';

const UploadScreen = () => {
  const styles = createStyles();
  const [videoUri, setVideoUri] = useState('');
  const {VideoProcessor} = NativeModules;

  // Function to handle video selection
  const pickVideo = async () => {
    try {
      const res = await DocumentPicker.pick({
        type: [DocumentPicker.types.video],
      });

      if (res[0].type !== 'video/mp4') {
        Alert.alert('Invalid Format', 'Please select an MP4 video.');
        return;
      }
      const URL: string = res[0].uri;
      setVideoUri(URL);
      console.log('Video Path:', URL);
      const videoPath = `${RNFS.ExternalStorageDirectoryPath}/Download/sample.mp4`;
      console.log(videoPath);
      processVideo(URL);
      console.log(VideoProcessor);
    } catch (err) {
      if (DocumentPicker.isCancel(err)) {
        console.log('User cancelled the picker');
      } else {
        console.error('Error picking video:', err);
      }
    }
  };

  async function processVideo(videoPath: string) {
    try {
      const results = await VideoProcessor.processVideo({
        width: 300,
        height: 210,
        videoUri: videoPath,
      });
      console.log('Pose bounding boxes:', results);
    } catch (error) {
      console.error('Error processing video:', error);
    }
  }

  const aFaceW = useSharedValue(0);
  const aFaceH = useSharedValue(0);
  const aFaceX = useSharedValue(0);
  const aFaceY = useSharedValue(0);

  useEffect(() => {
    const unsubscribe = subscribeToBoundingBox(data => {
      const bounds = data?.boundingBox;
      if (!bounds) {
        aFaceW.value = 0;
        aFaceH.value = 0;
        aFaceX.value = 0;
        aFaceY.value = 0;
        return;
      }
      const {width, height, x, y} = bounds;
      console.log('bounds:', width, height, x, y);
      aFaceW.value = withTiming(width, {duration: 100});
      aFaceH.value = withTiming(height, {duration: 100});
      aFaceX.value = withTiming(x, {duration: 100});
      aFaceY.value = withTiming(y, {duration: 100});
    });

    return () => {
      unsubscribe();
    }; // Cleanup on unmount
  }, []);

  const noseStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    borderRadius: 4,
    borderWidth: 5,
    borderColor: colors.green,
    width: withTiming(aFaceW.value, {
      duration: 100,
    }),
    height: withTiming(aFaceH.value, {
      duration: 100,
    }),
    left: withTiming(aFaceX.value + 50, {
      duration: 100,
    }),
    top: withTiming(aFaceY.value - 50, {
      duration: 100,
    }),
  }));

  return (
    <View style={styles.container}>
      <Text>Upload a Video</Text>
      <TouchableOpacity style={styles.button} onPress={pickVideo}>
        <Text style={styles.buttonText}>Pick MP4 Video</Text>
      </TouchableOpacity>

      {/* Show the video if selected */}

      <View style={styles.videoPlayer}>
        {videoUri && (
          <Video
            source={{uri: videoUri}}
            style={styles.videoPlayer}
            controls
            resizeMode="contain"
          />
        )}
        <Animated.View style={noseStyle} />
      </View>

      {/* Display extracted frame data */}
      {/* {frame && <Text>Frame Extracted: {JSON.stringify(frame, null, 2)}</Text>} */}
    </View>
  );
};

export default UploadScreen;
