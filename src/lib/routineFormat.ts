import {
  checkEntryPlacement,
  computeFixedWindowSlotCount,
  DAY_NAMES_SHORT,
  DEFAULT_ACTIVE_DAYS,
  DEFAULT_LAB_SPAN_SLOTS,
  ROUTINE_START_TIME,
} from '@/lib/routine';

export interface ParsedRoutineEntry {
  dayOfWeek: number;
  startSlot: number;
  spanSlots: number;
  stackOrder: 0 | 1;
  courseCode: string;
  courseName: string;
  courseType: 'theory' | 'lab';
  room: string;
}

export interface ParsedRoutine {
  slotCount: number;
  slotDurationMin: number;
  labSpanSlots: number;
  startTime: string;
  activeDays: number[];
  viewMode: 'vertical' | 'horizontal';
  showCourseTitle: boolean;
  entries: ParsedRoutineEntry[];
}

/** Parses a plain-text .routine file into validated routine settings and entries. */
export function parseRoutineFile(raw: string): ParsedRoutine {
  let slotDurationMin = 50;
  let labSpanSlots = DEFAULT_LAB_SPAN_SLOTS;
  let activeDays = [...DEFAULT_ACTIVE_DAYS];
  let viewMode: 'vertical' | 'horizontal' = 'vertical';
  let showCourseTitle = false;
  const rawEntries: string[][] = [];

  for (const line of raw.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#') || clean.startsWith('```')) continue;

    if (clean.includes('|')) {
      rawEntries.push(clean.split('|').map((part) => part.trim()));
      continue;
    }

    const colonIndex = clean.indexOf(':');
    if (colonIndex === -1) continue;
    const key = clean.slice(0, colonIndex).trim().toLowerCase();
    const val = clean.slice(colonIndex + 1).trim().toLowerCase();

    if (key === 'duration') {
      const parsed = Number.parseInt(val, 10);
      if (!Number.isInteger(parsed) || parsed < 30 || parsed > 240) {
        throw new Error('Slot duration must be between 30 and 240 minutes.');
      }
      slotDurationMin = parsed;
    } else if (key === 'lab_slots') {
      const parsed = Number.parseInt(val, 10);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 6) {
        throw new Error('Lab slots must be between 1 and 6.');
      }
      labSpanSlots = parsed;
    } else if (key === 'days') {
      const parsedDays = val
        .split(',')
        .map((day) => DAY_NAMES_SHORT.findIndex((n) => n.toLowerCase() === day.trim()))
        .filter((day) => day >= 0);
      const uniqueDays = Array.from(new Set(parsedDays)).sort((a, b) => a - b);
      if (uniqueDays.length === 0) throw new Error('At least one valid active day is required.');
      activeDays = uniqueDays;
    } else if (key === 'view' && (val === 'vertical' || val === 'horizontal')) {
      viewMode = val;
    } else if (key === 'show_title') {
      showCourseTitle = val === 'true';
    }
  }

  const slotCount = computeFixedWindowSlotCount(slotDurationMin);
  const entries: ParsedRoutineEntry[] = [];

  for (const parts of rawEntries) {
    const [dayStr = '', slotStr = '', code = '', name = '', typeStr = 'theory', room = ''] = parts;
    const dayOfWeek = DAY_NAMES_SHORT.findIndex((n) => n.toLowerCase() === dayStr.toLowerCase());
    if (dayOfWeek < 0) throw new Error(`Invalid day "${dayStr}".`);

    const [startRaw = '', spanRaw = '1'] = slotStr.split('+');
    const startSlot = Number.parseInt(startRaw.trim(), 10);
    const spanSlots = Number.parseInt(spanRaw.trim(), 10);
    if (!Number.isInteger(startSlot) || !Number.isInteger(spanSlots)) {
      throw new Error(`Invalid slot "${slotStr}" on ${dayStr}.`);
    }

    const courseCode = code.trim();
    const courseName = name.trim() || courseCode;
    if (!courseName) throw new Error(`Missing course code or title on ${dayStr} slot ${startSlot}.`);

    const courseType: 'theory' | 'lab' =
      typeStr.trim().toLowerCase() === 'lab' ? 'lab' : 'theory';

    const check = checkEntryPlacement(
      { dayOfWeek, startSlot, spanSlots },
      entries,
      slotCount,
      activeDays
    );
    if (!check.ok) throw new Error(`${dayStr} slot ${startSlot}: ${check.reason}`);

    entries.push({
      dayOfWeek,
      startSlot,
      spanSlots,
      stackOrder: check.stackOrder,
      courseCode,
      courseName,
      courseType,
      room: room.trim(),
    });
  }

  if (entries.length === 0) {
    throw new Error('No valid routine entries found in the file.');
  }

  return {
    slotCount,
    slotDurationMin,
    labSpanSlots,
    startTime: ROUTINE_START_TIME,
    activeDays,
    viewMode,
    showCourseTitle,
    entries,
  };
}

/** Prompt copied by the user to ask an AI to convert a routine image into a .routine file. */
export const ROUTINE_AI_PROMPT = `You are converting a university class routine image into a .routine file for the Edumate app.

Before generating the file:
1. Inspect the routine image and list all individual lab groups you find in the schedule or course table (e.g., A1, A2, B1, B2, etc. — do NOT assume B1/B2 if the image shows different groups).
2. Present those detected lab group options to me and ask which lab group I belong to.

Once I reply with my lab group:
- Include all regular theory classes.
- For group-specific labs, ONLY include labs for my selected group and combined labs that include my group (for example, if two groups share a slot like "G1/G2"). Exclude labs belonging only to other groups.
- Strip the group tag (such as "(B1)" or "(B1/B2)") from the course code in the output.

Use this exact .routine format:

# Settings
duration: <minutes per slot, e.g. 50>
lab_slots: <default lab span in slots, e.g. 3>
days: <comma-separated active days from Sun, Mon, Tue, Wed, Thu, Fri, Sat>
view: vertical
show_title: false

# Entries: Day | StartSlot[+Span] | Code | Title | Type | Room
# - StartSlot is 0-based from the first column (08:00 AM = 0, next column = 1, etc.)
# - Add +Span when a class spans multiple columns (e.g. 1+3 for a 3-slot lab starting at slot 1)
# - Type must be "theory" or "lab" (use "lab" for lab courses or multi-slot lab sessions)
# - Leave Room blank after the last | if unknown or TBA

Example:
duration: 50
lab_slots: 3
days: Sun, Mon, Tue, Wed, Thu
view: vertical
show_title: false

Sun | 0 | CSE 3101 | Mathematical Analysis for Computer Science | theory | 7A06
Mon | 3+3 | CSE 3118 | Microprocessors and Microcontrollers Lab | lab | 7B07

Use the course list/table in the image (if present) for the full Course Title.
Return ONLY the .routine content inside a single code block once I answer my lab group.`;
