/**
 * Copyright (c) Volofleet LLC, VoloX LLC
 *
 * All Rights Reserved. No unauthorised usewithout prior permission.
 *
 * long description for the file
 *
 * @summary short description for the file
 * @author Mahesh Mori
 *
 * Created at     : 2024-10-03 11:19:20
 * Last modified  : 2024-10-03 11:27:58
 */
import {StyleSheet} from 'react-native';
import {colors} from '../../theme/colors';
import {scale} from '../../theme/scale';

const createStyles = () => {
  return StyleSheet.create({
    container: {
      justifyContent: 'center',
      backgroundColor: colors.black,
      flex: 1,
    },
    main: {
      flex: 1,
      textAlign: 'center',
      justifyContent: 'flex-end',
      alignItems: 'center',
    },
    text: {
      color: colors.white,
      fontSize: scale(12),
      marginBottom: scale(18),
    },
  });
};
export default createStyles;
