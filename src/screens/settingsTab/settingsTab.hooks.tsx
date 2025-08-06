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
import {useEffect} from 'react';
import {ISettingsTabProps} from './settingsTab.props';

export function useSettingsTab(): ISettingsTabProps {
  useEffect(() => {}, []);

  return {
    isLoading: false,
  };
}
