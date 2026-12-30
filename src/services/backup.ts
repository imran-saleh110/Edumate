import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import Constants from 'expo-constants';

import { db, expoDb } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { BACKUP_FORMAT_VERSION, BACKUP_SCHEMA_VERSION, parseBackup, type BackupFile } from '@/lib/backup';
import { readBackupData, recordManualExport, replaceBackupData, type BackupProgress } from '@/services/backupData';
import { saveSafetyCopy, shareBackupFile } from '@/services/backupFiles';
import { cancelAllLocalNotifications, reconcileNotifications } from '@/services/notifications';

function envelope(data: BackupFile['data']): BackupFile {
  return { formatVersion: BACKUP_FORMAT_VERSION, schemaVersion: BACKUP_SCHEMA_VERSION, appVersion: Constants.expoConfig?.version ?? 'unknown', exportedAt: Date.now(), data };
}

export async function exportBackup(): Promise<void> {
  let backup: BackupFile | null = null;
  await expoDb.withExclusiveTransactionAsync(async (tx) => { backup = envelope(await readBackupData(tx)); });
  if (!backup) throw new Error('Could not create backup.');
  await shareBackupFile(backup);
  await recordManualExport(expoDb, Date.now());
}

async function restoreNotifications(): Promise<void> {
  await cancelAllLocalNotifications();
  await reconcileNotifications();
}

/** Takes a verified safety copy and replaces data in one isolated transaction. */
export async function restoreBackup(backup: BackupFile, onProgress: BackupProgress): Promise<string | null> {
  onProgress('Saving safety copy', 5);
  await expoDb.withExclusiveTransactionAsync(async (tx) => {
    const safety = parseBackup(JSON.stringify(envelope(await readBackupData(tx))));
    await saveSafetyCopy(safety);
    onProgress('Safety copy saved', 20);
    await replaceBackupData(tx, backup.data, onProgress);
  });
  onProgress('Updating reminders', 90);
  try {
    await migrate(db, migrations);
    await restoreNotifications();
  } catch {
    return 'Backup restored, but reminders could not be refreshed. Reopen the app to retry.';
  }
  onProgress('Complete', 100);
  return null;
}
