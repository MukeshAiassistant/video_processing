import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {colors} from '../../theme/colors';

export const usePositionStyle = () => {
  const aFaceW = useSharedValue(0);
  const aFaceH = useSharedValue(0);
  const aFaceX = useSharedValue(0);
  const aFaceY = useSharedValue(0);
  const aRot = useSharedValue(0);

  /**
   * Handle camera UI rotation
   *
   * @param {number} rotation Camera rotation
   */
  function handleUiRotation(rotation: number) {
    aRot.value = rotation;
  }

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
    right: withTiming(aFaceX.value, {
      duration: 100,
    }),
    top: withTiming(aFaceY.value, {
      duration: 100,
    }),
  }));

  const positionDetectionCallback = e => {
    const bounds = e?.bounds;
    const {width, height, x, y} = bounds;
    console.log(bounds);
    // console.log('position', e);
    if (!bounds) {
      aFaceW.value = 0;
      aFaceH.value = 0;
      aFaceX.value = 0;
      aFaceY.value = 0;
      return;
    }
    aFaceW.value = withTiming(width - width / 2, {duration: 100});
    aFaceH.value = withTiming(height, {duration: 100});
    aFaceX.value = withTiming(x, {duration: 100});
    aFaceY.value = withTiming(y - y / 2, {duration: 100});
  };

  return {
    handleUiRotation,
    positionDetectionCallback,
    noseStyle,
  };
};
