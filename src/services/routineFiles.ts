import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { parseRoutineFile, type ParsedRoutine } from '@/lib/routineFormat';

/** Prompts the user to select a .routine (or text) file and parses it. */
export async function pickAndParseRoutineFile(): Promise<ParsedRoutine | null> {
  const selection = await DocumentPicker.getDocumentAsync({
    type: ['text/plain', 'application/octet-stream', '*/*'],
    copyToCacheDirectory: true,
  });
  if (selection.canceled) return null;
  const selected = selection.assets[0];
  if (!selected) throw new Error('No routine file was selected.');
  return parseRoutineFile(await new File(selected.uri).text());
}
