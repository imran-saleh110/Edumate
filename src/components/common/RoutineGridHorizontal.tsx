import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { RoutineEntryWithCourse } from '@/db/repositories/routine';
import { formatClockTime12 } from '@/lib/dates';
import { DAY_NAMES_SHORT, entriesOverlap, type RoutineSlot } from '@/lib/routine';
import { cn } from '@/lib/utils';

const TIME_COL_WIDTH = 66;
const DAY_COL_WIDTH = 104;
const HEADER_HEIGHT = 44;
const SLOT_ROW_HEIGHT = 72;

interface RoutineGridHorizontalProps {
  slots: RoutineSlot[];
  activeDays: number[];
  entries: RoutineEntryWithCourse[];
  readOnly?: boolean;
  showCourseTitle?: boolean;
  onPressEmptyCell?: (dayOfWeek: number, slotIndex: number) => void;
  onPressEntry?: (entry: RoutineEntryWithCourse) => void;
  onPressStackedCell?: (entries: RoutineEntryWithCourse[]) => void;
}

/** Transposed timetable grid with fixed time column on the left and day columns scrolling horizontally. */
export function RoutineGridHorizontal({
  slots,
  activeDays,
  entries,
  readOnly = false,
  showCourseTitle = false,
  onPressEmptyCell,
  onPressEntry,
  onPressStackedCell,
}: RoutineGridHorizontalProps) {
  const totalWidth = activeDays.length * DAY_COL_WIDTH;
  const totalHeight = slots.length * SLOT_ROW_HEIGHT;

  return (
    <View className="overflow-hidden rounded-xl border border-border bg-card">
      <View className="flex-row">
        {/* Fixed left time column */}
        <View style={{ width: TIME_COL_WIDTH }} className="border-r border-border bg-muted/40">
          <View
            style={{ height: HEADER_HEIGHT }}
            className="items-center justify-center border-b border-border">
            <Text className="font-medium text-[11px] text-muted-foreground">Time</Text>
          </View>
          {slots.map((slot) => (
            <View
              key={slot.index}
              style={{ height: SLOT_ROW_HEIGHT }}
              className="items-center justify-center border-b border-border px-1 last:border-b-0">
              <Text className="font-semibold text-[11px] text-foreground">
                {formatClockTime12(slot.startTime)}
              </Text>
              <Text className="text-[10px] text-muted-foreground">
                {formatClockTime12(slot.endTime)}
              </Text>
            </View>
          ))}
        </View>

        {/* Horizontal-scrolling day columns */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ width: totalWidth }}>
            {/* Fixed top day header */}
            <View
              style={{ height: HEADER_HEIGHT }}
              className="flex-row border-b border-border bg-muted/40">
              {activeDays.map((day) => (
                <View
                  key={day}
                  style={{ width: DAY_COL_WIDTH }}
                  className="items-center justify-center border-r border-border last:border-r-0">
                  <Text className="font-semibold text-xs text-foreground">
                    {DAY_NAMES_SHORT[day]}
                  </Text>
                </View>
              ))}
            </View>

            {/* Day columns */}
            <View style={{ height: totalHeight }} className="flex-row">
              {activeDays.map((day) => {
                const dayEntries = entries.filter((entry) => entry.dayOfWeek === day);
                return (
                  <View
                    key={day}
                    style={{ width: DAY_COL_WIDTH, height: totalHeight }}
                    className="relative border-r border-border last:border-r-0">
                    {slots.map((slot) => (
                      <Pressable
                        key={slot.index}
                        disabled={readOnly}
                        onPress={() => onPressEmptyCell?.(day, slot.index)}
                        accessibilityRole={readOnly ? undefined : 'button'}
                        accessibilityLabel={`${DAY_NAMES_SHORT[day]} ${formatClockTime12(slot.startTime)}`}
                        style={{ width: DAY_COL_WIDTH, height: SLOT_ROW_HEIGHT }}
                        className={cn(
                          'border-b border-border last:border-b-0',
                          !readOnly && 'active:bg-accent/40'
                        )}
                      />
                    ))}

                    {dayEntries.map((entry) => {
                      const overlapping = dayEntries.filter((other) => entriesOverlap(entry, other));
                      const isStacked = overlapping.length > 1;
                      const isLab = entry.courseType === 'lab';
                      const top = entry.startSlot * SLOT_ROW_HEIGHT + 3;
                      const height = entry.spanSlots * SLOT_ROW_HEIGHT - 6;
                      const left = isStacked ? (entry.stackOrder === 1 ? DAY_COL_WIDTH / 2 + 1 : 2) : 3;
                      const width = isStacked ? DAY_COL_WIDTH / 2 - 3 : DAY_COL_WIDTH - 6;
                      const primaryLabel = showCourseTitle
                        ? entry.courseName
                        : entry.courseCode?.trim() || entry.courseName;
                      const secondaryLabel = showCourseTitle
                        ? entry.room
                        : entry.room || (entry.courseCode?.trim() ? entry.courseName : '');

                      return (
                        <Pressable
                          key={entry.id}
                          disabled={readOnly}
                          onPress={() => {
                            if (isStacked && onPressStackedCell) {
                              onPressStackedCell(overlapping);
                              return;
                            }
                            onPressEntry?.(entry);
                          }}
                          accessibilityRole={readOnly ? undefined : 'button'}
                          accessibilityLabel={`${primaryLabel} ${entry.room}`}
                          style={{ position: 'absolute', top, left, width, height }}
                          className={cn(
                            'justify-center rounded-lg px-2',
                            isLab
                              ? 'border border-dashed border-foreground/40 border-l-2 border-l-muted-foreground bg-background'
                              : 'border border-border border-l-4 border-l-foreground bg-secondary',
                            !readOnly && 'active:opacity-80'
                          )}>
                          <Text
                            className="font-semibold text-[11px] text-foreground"
                            numberOfLines={isStacked ? 2 : 1}>
                            {primaryLabel}
                          </Text>
                          {secondaryLabel ? (
                            <Text
                              className="text-[10px] text-muted-foreground"
                              numberOfLines={1}>
                              {secondaryLabel}
                            </Text>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
