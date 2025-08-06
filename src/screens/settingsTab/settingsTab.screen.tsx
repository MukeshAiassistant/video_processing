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
import React, {FC} from 'react';
import {Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {version} from '../../../package.json';
import {useSettingsTab} from './settingsTab.hooks';
import createStyles from './settingsTab.styles';

export const SettingsTabScreen: FC = () => {
  const props = useSettingsTab();
  const {isLoading} = props;

  const styles = createStyles(); // Create styles using the current theme
  return (
    <SafeAreaView edges={['top']} style={[styles.container]}>
      <View style={styles.main}>
        <Text style={styles.text}>Version :- {version}</Text>
      </View>
    </SafeAreaView>
  );
};
