import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Download, Upload } from 'lucide-react-native';
import * as React from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ROUTINE_AI_PROMPT } from '@/lib/routineFormat';
import { triggerLightHaptic } from '@/services/haptics';

interface RoutineImportExportProps {
  onImport?: () => void;
  onExport?: () => void;
  importError?: string | null;
}

/** Routine import/export actions and AI prompt copy button inside Routine Settings. */
export function RoutineImportExport({
  onImport,
  onExport,
  importError,
}: RoutineImportExportProps) {
  const [promptCopied, setPromptCopied] = React.useState(false);

  return (
    <View className="gap-2">
      <View className="flex-row gap-2">
        <Button variant="outline" size="sm" className="flex-1" onPress={onImport ?? (() => {})}>
          <Icon as={Upload} size={14} className="text-foreground" />
          <Text>Import Routine</Text>
        </Button>
        <Button variant="outline" size="sm" className="flex-1" onPress={onExport ?? (() => {})}>
          <Icon as={Download} size={14} className="text-foreground" />
          <Text>Export Routine</Text>
        </Button>
      </View>
      <Button
        variant="outline"
        size="sm"
        onPress={() => {
          void Clipboard.setStringAsync(ROUTINE_AI_PROMPT).then(() => {
            void triggerLightHaptic();
            setPromptCopied(true);
            setTimeout(() => setPromptCopied(false), 2000);
          });
        }}>
        <Icon as={promptCopied ? Check : Copy} size={14} className="text-foreground" />
        <Text>{promptCopied ? 'Prompt Copied' : 'Copy AI Prompt'}</Text>
      </Button>
      <Text variant="muted" className="text-xs">
        Paste this prompt with a photo of your routine into an AI chat to generate a .routine file
        you can import here.
      </Text>
      {importError ? <Text className="text-xs text-destructive">{importError}</Text> : null}
    </View>
  );
}
