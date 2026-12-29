import { router } from 'expo-router';
import { SlidersHorizontal } from 'lucide-react-native';
import * as React from 'react';
import { ScrollView, View } from 'react-native';

import { FormDialog } from '@/components/common/FormDialog';
import { PageSkeleton } from '@/components/common/PageSkeleton';
import { RoutineGrid, type RoutineViewMode } from '@/components/common/RoutineGrid';
import { ScreenShell } from '@/components/layout/ScreenShell';
import { TopBar } from '@/components/layout/TopBar';
import { StackedEntriesModal } from '@/components/routine/RoutineEntryHelpers';
import { RoutineEntryModal } from '@/components/routine/RoutineEntryModal';
import { RoutineImportExport } from '@/components/routine/RoutineImportExport';
import { RoutineSetupForm } from '@/components/routine/RoutineSetupForm';
import { RoutineViewSettings } from '@/components/routine/RoutineViewSettings';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { RoutineEntryWithCourse } from '@/db/repositories/routine';
import { useRoutine } from '@/hooks/routine/useRoutine';
import { pickAndParseRoutineFile } from '@/services/routineFiles';

function goBackOrHome() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/');
}

/** Secondary Routine screen: first-visit setup wizard or editable horizontal-scroll grid. */
export function RoutineScreen() {
  const {
    activeSemester,
    error,
    isLoading,
    courses,
    settings,
    activeDays,
    slots,
    entries,
    startSemesterAndSaveSettings,
    saveSettings,
    importRoutine,
    addEntry,
    editEntry,
    removeEntry,
    addQuickCourse,
  } = useRoutine();

  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const viewMode: RoutineViewMode = settings?.viewMode ?? 'vertical';
  const showCourseTitle = settings?.showCourseTitle ?? false;
  const [draftViewMode, setDraftViewMode] = React.useState<RoutineViewMode>('vertical');
  const [draftShowCourseTitle, setDraftShowCourseTitle] = React.useState(false);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [landscapeBounds, setLandscapeBounds] = React.useState<{ width: number; height: number } | null>(
    null
  );
  const setupSubmitRef = React.useRef<(() => void) | null>(null);
  const [entryModal, setEntryModal] = React.useState<{
    open: boolean;
    entry: RoutineEntryWithCourse | null;
    day?: number;
    slot?: number;
  }>({ open: false, entry: null });
  const [stackedEntries, setStackedEntries] = React.useState<RoutineEntryWithCourse[] | null>(null);

  const rightSlot = settings ? (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 px-2"
      onPress={() => {
        setDraftViewMode(viewMode);
        setDraftShowCourseTitle(showCourseTitle);
        setImportError(null);
        setSettingsOpen(true);
      }}>
      <Icon as={SlidersHorizontal} size={14} className="text-foreground" />
      <Text className="text-xs">Settings</Text>
    </Button>
  ) : null;

  return (
    <ScreenShell edges={['top', 'bottom']}>
      <TopBar
        variant="secondary"
        title={activeSemester ? `Routine • ${activeSemester.name}` : 'Routine'}
        onBack={goBackOrHome}
        rightSlot={rightSlot}
      />

      {error ? (
        <Text className="pt-4 text-destructive">Unable to load routine.</Text>
      ) : isLoading && !settings ? (
        <PageSkeleton variant="routine" />
      ) : !settings ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}>
          <Card className="mt-2">
            <CardContent className="gap-3 py-4">
              <Text className="font-semibold text-[17px] text-foreground">
                Set up your weekly routine
              </Text>
              <Text variant="muted" className="text-xs">
                Configure your back-to-back class slots and active days.
              </Text>
              <RoutineSetupForm
                hasSemester={activeSemester !== null}
                onSave={(payload) => {
                  if (!activeSemester && payload.semesterName) {
                    startSemesterAndSaveSettings(payload.semesterName, payload);
                    return;
                  }
                  saveSettings(payload);
                }}
              />
            </CardContent>
          </Card>
        </ScrollView>
      ) : viewMode === 'horizontal' ? (
        <View className="flex-1 py-2">
          <View
            className="flex-1 items-center justify-center overflow-hidden"
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLandscapeBounds((prev) =>
                prev && prev.width === width && prev.height === height ? prev : { width, height }
              );
            }}>
            {landscapeBounds && landscapeBounds.width > 0 && landscapeBounds.height > 0 ? (
              <View
                style={{
                  width: landscapeBounds.height,
                  height: landscapeBounds.width,
                  transform: [{ rotate: '90deg' }],
                }}>
                <RoutineGrid
                  slots={slots}
                  activeDays={activeDays}
                  entries={entries}
                  showCourseTitle={showCourseTitle}
                  fitSize={{ width: landscapeBounds.height, height: landscapeBounds.width }}
                  onPressEmptyCell={(day, slot) =>
                    setEntryModal({ open: true, entry: null, day, slot })
                  }
                  onPressEntry={(entry) => setEntryModal({ open: true, entry })}
                  onPressStackedCell={(list) => setStackedEntries(list)}
                />
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <View className="flex-1">
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 8, paddingBottom: 24 }}>
            <RoutineGrid
              slots={slots}
              activeDays={activeDays}
              entries={entries}
              showCourseTitle={showCourseTitle}
              onPressEmptyCell={(day, slot) =>
                setEntryModal({ open: true, entry: null, day, slot })
              }
              onPressEntry={(entry) => setEntryModal({ open: true, entry })}
              onPressStackedCell={(list) => setStackedEntries(list)}
            />
          </ScrollView>
        </View>
      )}

      <FormDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Settings"
        sections={
          settingsOpen && settings
            ? [
                {
                  key: 'slot-settings',
                  title: 'Slot Settings',
                  content: (
                    <RoutineSetupForm
                      hasSemester
                      initialSettings={settings}
                      existingEntries={entries}
                      hideActions
                      submitRef={setupSubmitRef}
                      onSave={(payload) => {
                        saveSettings({
                          ...payload,
                          viewMode: draftViewMode,
                          showCourseTitle: draftShowCourseTitle,
                        });
                        setSettingsOpen(false);
                      }}
                    />
                  ),
                },
                {
                  key: 'routine-view-settings',
                  title: 'Routine View Settings',
                  content: (
                    <RoutineViewSettings
                      viewMode={draftViewMode}
                      onChangeViewMode={setDraftViewMode}
                      showCourseTitle={draftShowCourseTitle}
                      onToggleShowCourseTitle={setDraftShowCourseTitle}
                    />
                  ),
                },
                {
                  key: 'routine-import-export',
                  title: 'Import & Export',
                  content: (
                    <RoutineImportExport
                      importError={importError}
                      onImport={() => {
                        setImportError(null);
                        void pickAndParseRoutineFile()
                          .then((parsed) => {
                            if (!parsed) return;
                            importRoutine(parsed);
                            setSettingsOpen(false);
                          })
                          .catch((err: unknown) => {
                            setImportError(
                              err instanceof Error ? err.message : 'Unable to import routine file.'
                            );
                          });
                      }}
                    />
                  ),
                },
              ]
            : undefined
        }>
        {settingsOpen && settings ? (
          <View className="flex-row justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onPress={() => setSettingsOpen(false)}>
              <Text>Cancel</Text>
            </Button>
            <Button size="sm" onPress={() => setupSubmitRef.current?.()}>
              <Text>Save settings</Text>
            </Button>
          </View>
        ) : null}
      </FormDialog>

      <RoutineEntryModal
        open={entryModal.open}
        courses={courses}
        slots={slots}
        activeDays={activeDays}
        labSpanSlots={settings?.labSpanSlots}
        existingEntries={entries}
        initialEntry={entryModal.entry}
        initialDay={entryModal.day}
        initialSlot={entryModal.slot}
        onClose={() => setEntryModal({ open: false, entry: null })}
        onSave={(input, editId) => {
          if (editId !== undefined) {
            editEntry(editId, input);
          } else {
            addEntry(input);
          }
        }}
        onDelete={removeEntry}
        onStackNew={(day, slot) => setEntryModal({ open: true, entry: null, day, slot })}
        onQuickCreateCourse={addQuickCourse}
      />

      <StackedEntriesModal
        entries={stackedEntries}
        onClose={() => setStackedEntries(null)}
        onSelectEntry={(entry) => setEntryModal({ open: true, entry })}
      />
    </ScreenShell>
  );
}
