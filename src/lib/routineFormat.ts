/** Prompt copied by the user to ask an AI to convert a routine image into a .routine file. */
export const ROUTINE_AI_PROMPT = `You are converting a university class routine image into a .routine file for the Edumate app.

Before generating the file, ALWAYS ask me which lab group I belong to (for example: B1 or B2).
Once I reply with my lab group (e.g., B1):
- Include all regular theory classes.
- For group-specific labs (like "(B1)", "(B2)", or "(B1/B2)"), ONLY include labs for my group (e.g., B1) and combined labs (B1/B2). Exclude other groups (e.g., B2).
- Strip the group tag like "(B1)" or "(B1/B2)" from the course code in the output.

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
