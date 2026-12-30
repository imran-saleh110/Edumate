import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { scheduleLocalNotification, triggerImmediateNotification } from '../scheduler';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, DEFAULT: 3, LOW: 2 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('notification-id'),
}));

afterEach(() => { jest.restoreAllMocks(); jest.clearAllMocks(); });

test('uses the channel ID for scheduled and immediate Android alerts', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const input = { title: 'Task Due', body: 'Soon', channelId: 'deadlines' as const };
  await scheduleLocalNotification({ ...input, fireAtMs: Date.now() + 60_000 });
  await triggerImmediateNotification(input);
  const calls = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls;
  expect(calls).toHaveLength(2);
  expect(calls[0]?.[0].trigger).toMatchObject({
    channelId: 'deadlines',
    delivery: 'alarmClock',
  });
  expect(calls[1]?.[0].trigger).toEqual({ channelId: 'deadlines' });
});

test('uses default sound on iOS notifications', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await triggerImmediateNotification({ title: 'Task Due', body: 'Soon', channelId: 'deadlines' });
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
    expect.objectContaining({
      content: expect.objectContaining({ sound: 'default' }),
      trigger: null,
    })
  );
});
