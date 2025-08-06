import {StyleSheet} from 'react-native';
import {colors} from '../../theme/colors';
import {scale} from '../../theme/scale';
import {typography} from '../../theme/typography';
import {FontSize} from '../../theme/font-size';

const createStyles = () => {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.black,
      position: 'relative',
    },
    frame: {
      position: 'absolute',
      top: '30%',
      left: '10%',
      width: '80%',
      height: '40%',
      borderWidth: 2,
      borderColor: colors.white,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    frameText: {
      color: 'white',
      fontSize: 16,
      marginTop: 10,
    },
    title: {
      fontSize: scale(16),
      color: colors.white,
      fontFamily: typography.medium,
    },
    iconsContainer: {
      position: 'absolute',
      bottom: 30,
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'flex-end',
    },
    iconsHeader: {
      position: 'absolute',
      top: 40,
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: scale(12),
      alignItems: 'center',
      paddingRight: scale(16),
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      columnGap: scale(16),
    },
    search: {
      padding: scale(2),
      borderWidth: 2,
      borderColor: colors.white,
      borderRadius: 100,
    },
    searchInner: {
      backgroundColor: colors.white,
      borderRadius: 100,
      margin: scale(2),
      padding: scale(26),
    },
    video: {
      backgroundColor: colors.red,
    },
    timer: {
      color: colors.red,
      fontSize: FontSize.FONT_18Px,
      fontWeight: '600',
    },
    videoContainer: {
      flexDirection: 'column',
      alignItems: 'center',
      columnGap: scale(12),
      rowGap: scale(20),
    },
    mb20: {
      marginBottom: scale(16),
    },
    camera: {flex: 1},
    faceBox: {
      position: 'absolute',
      borderWidth: 2,
      borderColor: colors.red,
      borderRadius: 5,
    },
    slider: {
      width: '100%',
      height: scale(50),
      zIndex: 999,
      position: 'absolute',
      left: scale(150),
      bottom: scale(300),
      transform: [
        {
          rotate: '270deg',
        },
      ],
      backgroundColor: 'rgba(0,0,0,0.15)',
      borderRadius: scale(10),
    },
  });
};
export default createStyles;
