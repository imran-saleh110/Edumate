import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import type { RoutineEntryWithCourse } from '@/db/repositories/routine';
import { formatClockTime12 } from '@/lib/dates';
import {
  DAY_NAMES_SHORT,
  entriesOverlap,
  formatCourseTitleInitials,
  type RoutineSlot,
} from '@/lib/routine';
import { cn } from '@/lib/utils';

const DAY_COL_WIDTH = 52;
const SLOT_WIDTH = 94;
const HEADER_HEIGHT = 44;
const ROW_HEIGHT = 76;
const STACKED_ROW_HEIGHT = 96;

function dayHasStackedEntries(dayEntries: RoutineEntryWithCourse[]): boolean {
  return dayEntries.some((entry) =>
    dayEntries.some((other) => other.id !== entry.id && entriesOverlap(entry, other))
  );
}

export type RoutineViewMode = 'vertical' | 'horizontal';

interface RoutineGridProps {
  slots: RoutineSlot[];
  activeDays: number[];
  entries: RoutineEntryWithCourse[];
  readOnly?: boolean;
  showCourseTitle?: boolean;
  fitSize?: { width: number; height: number };
  onPressEmptyCell?: (dayOfWeek: number, slotIndex: number) => void;
  onPressEntry?: (entry: RoutineEntryWithCourse) => void;
  onPressStackedCell?: (entries: RoutineEntryWithCourse[]) => void;
}

/** Timetable grid with fixed day column and time header (scrollable or fit-to-screen). */
export function RoutineGrid({
  slots,
  activeDays,
  entries,
  readOnly = false,
  showCourseTitle = false,
  fitSize,
  onPressEmptyCell,
  onPressEntry,
  onPressStackedCell,
}: RoutineGridProps) {
  const isFit = fitSize !== undefined;
  const dayColWidth = isFit ? 44 : DAY_COL_WIDTH;
  const headerHeight = isFit ? 36 : HEADER_HEIGHT;
  const slotWidth = isFit
    ? Math.max(1, (fitSize.width - dayColWidth - 2) / Math.max(1, slots.length))
    : SLOT_WIDTH;
  const fitRowHeight = isFit
    ? Math.max(1, (fitSize.height - headerHeight - 2) / Math.max(1, activeDays.length))
    : null;
  const totalWidth = slots.length * slotWidth;

  const gridBody = (
    <View style={{ width: totalWidth }}>
      {/* Fixed top time header */}
      <View
        style={{ height: headerHeight }}
        className="flex-row border-b border-border bg-muted/40">
        {slots.map((slot) => (
          <View
            key={slot.index}
            style={{ width: slotWidth }}
            className="items-center justify-center border-r border-border px-0.5 last:border-r-0">
            <Text
              className={cn('font-semibold text-foreground', isFit ? 'text-[10px]' : 'text-xs')}
              numberOfLines={1}>
              {formatClockTime12(slot.startTime)}
            </Text>
            <Text
              className={cn('text-muted-foreground', isFit ? 'text-[9px]' : 'text-[10px]')}
              numberOfLines={1}>
              {formatClockTime12(slot.endTime)}
            </Text>
          </View>
        ))}
      </View>

      {/* Day rows */}
      {activeDays.map((day) => {
        const dayEntries = entries.filter((entry) => entry.dayOfWeek === day);
        const rowHeight =
          fitRowHeight ?? (dayHasStackedEntries(dayEntries) ? STACKED_ROW_HEIGHT : ROW_HEIGHT);
        return (
          <View
            key={day}
            style={{ height: rowHeight }}
            className="relative flex-row border-b border-border last:border-b-0">
            {slots.map((slot) => (
              <Pressable
                key={slot.index}
                disabled={readOnly}
                onPress={() => onPressEmptyCell?.(day, slot.index)}
                accessibilityRole={readOnly ? undefined : 'button'}
                accessibilityLabel={`${DAY_NAMES_SHORT[day]} ${formatClockTime12(slot.startTime)}`}
                style={{ width: slotWidth, height: rowHeight }}
                className={cn(
                  'border-r border-border last:border-r-0',
                  !readOnly && 'active:bg-accent/40'
                )}
              />
            ))}

            {dayEntries.map((entry) => {
              const overlapping = dayEntries.filter((other) => entriesOverlap(entry, other));
              const isStacked = overlapping.length > 1;
              const isLab = entry.courseType === 'lab';
              const top = isStacked ? (entry.stackOrder === 1 ? rowHeight / 2 + 1 : 2) : 3;
              const height = isStacked ? rowHeight / 2 - 3 : rowHeight - 6;
              const left = entry.startSlot * slotWidth + 3;
              const width = entry.spanSlots * slotWidth - 6;
              const primaryLabel = showCourseTitle
                ? formatCourseTitleInitials(entry.courseName)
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
                    'justify-center rounded-lg',
                    isFit ? 'px-1' : 'px-2',
                    isLab
                      ? 'border border-dashed border-foreground/40 border-l-2 border-l-muted-foreground bg-background'
                      : 'border border-border border-l-4 border-l-foreground bg-secondary',
                    !readOnly && 'active:opacity-80'
                  )}>
                  <Text
                    className={cn('font-semibold text-foreground', isFit ? 'text-[10px]' : 'text-[11px]')}
                    numberOfLines={1}>
                    {primaryLabel}
                  </Text>
                  {secondaryLabel ? (
                    <Text
                      className={cn('text-muted-foreground', isFit ? 'text-[9px]' : 'text-[10px]')}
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
  );

  return (
    <View
      style={isFit ? { width: fitSize.width, height: fitSize.height } : undefined}
      className="overflow-hidden rounded-xl border border-border bg-card">
      <View className="flex-row">
        {/* Fixed left day column */}
        <View style={{ width: dayColWidth }} className="border-r border-border bg-muted/40">
          <View
            style={{ height: headerHeight }}
            className="items-center justify-center border-b border-border">
            <Text className="font-medium text-[11px] text-muted-foreground">Day</Text>
          </View>
          {activeDays.map((day) => {
            const dayEntries = entries.filter((entry) => entry.dayOfWeek === day);
            const rowHeight =
              fitRowHeight ?? (dayHasStackedEntries(dayEntries) ? STACKED_ROW_HEIGHT : ROW_HEIGHT);
            return (
              <View
                key={day}
                style={{ height: rowHeight }}
                className="items-center justify-center border-b border-border last:border-b-0">
                <Text className="font-semibold text-xs text-foreground">
                  {DAY_NAMES_SHORT[day]}
                </Text>
              </View>
            );
          })}
        </View>

        {isFit ? (
          gridBody
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {gridBody}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
