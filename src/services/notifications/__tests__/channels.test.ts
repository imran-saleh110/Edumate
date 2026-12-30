import { setNotificationChannelAsync } from 'expo-notifications';
import { Platform } from 'react-native';

import { registerNotificationChannels } from '../channels';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  setNotificationChannelAsync: jest.fn().mockResolvedValue(undefined),
  setNotificationHandler: jest.fn(),
}));

test('registers notification channels and omits vibrationPattern when disabled', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await registerNotificationChannels();
    const calls = jest.mocked(setNotificationChannelAsync).mock.calls;
    expect(calls).toHaveLength(4);
    for (const [id, options] of calls) {
      expect(options).not.toHaveProperty('sound');
      expect(options).not.toHaveProperty('audioAttributes');
      if (id === 'daily_summary') {
        expect(options).not.toHaveProperty('vibrationPattern');
      }
    }
  } finally {
    jest.restoreAllMocks();
  }
});
