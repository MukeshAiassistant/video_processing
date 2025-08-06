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
import {render} from "@testing-library/react-native";
import {SettingsTabScreen} from '../settingsTab.screen';

describe('SettingsTabScreen', () => {
  test('it should match the snapshot', () => {
    const tree = render(<SettingsTabScreen />);
    expect(tree).toMatchSnapshot();
  });
});

