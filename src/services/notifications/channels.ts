import {
  AndroidImportance,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

export type NotificationChannelId =
  | 'classes'
  | 'deadlines'
  | 'habits'
  | 'daily_summary';

/** Maps a logical notification channel ID to its Android channel ID. */
export function getAndroidChannelId(id: NotificationChannelId): string {
  return id;
}

interface ChannelConfig {
  id: NotificationChannelId;
  name: string;
  importance: AndroidImportance;
  enableVibrate: boolean;
}

const CHANNELS: ChannelConfig[] = [
  {
    id: 'classes',
    name: 'Upcoming Classes',
    importance: AndroidImportance.HIGH,
    enableVibrate: true,
  },
  {
    id: 'deadlines',
    name: 'Exams & Assignments',
    importance: AndroidImportance.DEFAULT,
    enableVibrate: true,
  },
  {
    id: 'habits',
    name: 'Habit Reminders',
    importance: AndroidImportance.DEFAULT,
    enableVibrate: true,
  },
  {
    id: 'daily_summary',
    name: 'Daily Task Summary',
    importance: AndroidImportance.LOW,
    enableVibrate: false,
  },
];

let handlerConfigured = false;

/** Configures foreground notification display behavior once. */
export function configureForegroundNotificationHandler(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Registers Android 8.0+ (API 26+) notification channels; no-op on iOS/Web. */
export async function registerNotificationChannels(): Promise<void> {
  configureForegroundNotificationHandler();
  if (Platform.OS !== 'android') return;

  for (const channel of CHANNELS) {
    await setNotificationChannelAsync(getAndroidChannelId(channel.id), {
      name: channel.name,
      importance: channel.importance,
      enableVibrate: channel.enableVibrate,
      ...(channel.enableVibrate ? { vibrationPattern: [0, 200, 150, 200] } : {}),
    });
  }
}
