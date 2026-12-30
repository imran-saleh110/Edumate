import { parseBackup } from '../backup';
import { BACKUP_TABLE_ORDER, BACKUP_TABLES, type BackupData, type BackupRow } from '../backupSchema';

function singletonSettings(): BackupRow {
  const row: BackupRow = {};
  for (const [key, type] of Object.entries(BACKUP_TABLES.settings)) {
    row[key] = type.endsWith('?') ? null : type === 's' ? '' : 1;
  }
  row.theme = 'system';
  row.daily_summary_time = row.exam_alert_time = row.assignment_alert_time = '08:00';
  return row;
}

function validFile() {
  const data = Object.fromEntries(BACKUP_TABLE_ORDER.map((table) => [table, []])) as unknown as BackupData;
  data.settings = [singletonSettings()];
  return { formatVersion: 1, schemaVersion: 1, appVersion: '1.0.0', exportedAt: 123, data };
}

test('accepts a complete versioned SQLite snapshot', () => {
  const file = validFile();
  expect(parseBackup(JSON.stringify(file))).toEqual(file);
});

test('rejects invalid JSON, unsupported versions, and missing tables', () => {
  expect(() => parseBackup('{')).toThrow('valid JSON');
  expect(() => parseBackup(JSON.stringify({ ...validFile(), schemaVersion: 2 }))).toThrow('Update Edumate');
  expect(() => parseBackup(JSON.stringify({ ...validFile(), schemaVersion: 0 }))).toThrow('Unsupported older');
  expect(() => parseBackup(JSON.stringify({ ...validFile(), formatVersion: 2 }))).toThrow('format');
  const file = validFile();
  delete (file.data as Partial<BackupData>).tasks;
  expect(() => parseBackup(JSON.stringify(file))).toThrow('tables');
});

test('rejects missing, invalid, duplicate, or malformed row data', () => {
  const file = validFile();
  file.data.tasks = [{ id: 1, name: 'Task', priority: 'P1', description: null, due_date: '2026-12-01', completed_at: null, hidden_at: null, created_at: 10 }];
  expect(() => parseBackup(JSON.stringify(file))).not.toThrow();
  file.data.tasks.push({ ...file.data.tasks[0] });
  expect(() => parseBackup(JSON.stringify(file))).toThrow('Duplicate');
  file.data.tasks = [{ ...file.data.tasks[0], due_date: '2026-02-30' }];
  expect(() => parseBackup(JSON.stringify(file))).toThrow();
  file.data.settings[0]!.theme = 'invalid';
  expect(() => parseBackup(JSON.stringify(file))).toThrow();
});
