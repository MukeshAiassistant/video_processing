import {NativeEventEmitter, NativeModules} from 'react-native';

const {VideoProcessor} = NativeModules;
const eventEmitter = new NativeEventEmitter(VideoProcessor);

const subscribeToBoundingBox = callback => {
  const subscription = eventEmitter.addListener(
    'onBoundingBoxDetected',
    callback,
  );
  return () => subscription.remove(); // Unsubscribe on unmount
};

export {subscribeToBoundingBox};
