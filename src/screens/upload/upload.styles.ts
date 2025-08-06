import {StyleSheet} from 'react-native';
import {colors} from '../../theme/colors';

const createStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    button: {
      backgroundColor: '#007bff',
      padding: 12,
      borderRadius: 8,
      marginTop: 10,
    },
    buttonText: {
      color: '#fff',
      fontSize: 16,
    },
    videoPlayer: {
      width: '100%',
      height: 210,
      backgroundColor: colors.white,
    },
  });

export default createStyles;
