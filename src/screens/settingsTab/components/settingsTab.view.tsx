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
import React from 'react';
import {Screen, Text } from '../../../components';
import {ISettingsTabProps} from '../settingsTab.props';

function SettingsTabView(props: ISettingsTabProps) {
  const {isLoading} = props;
  return (
    <Screen isLoading={isLoading}>
      <Text style={{marginTop: 100, fontSize: 20}}>SettingsTab</Text>
    </Screen>
  );
}
export default SettingsTabView;
