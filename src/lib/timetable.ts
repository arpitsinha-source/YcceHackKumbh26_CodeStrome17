import type {
  AiProposal,
  CampusFacultyDirectoryItem,
  LeaveRequest,
  SubstituteCandidate,
  TimetableEntry,
} from '@/types/database';
import { safeId } from './utils';

export interface TimetableConflict {
  type: 'faculty' | 'room' | 'batch' | 'lunch_break' | 'outside_hours';
  message: string;
  entryAId: string;
  entryBId?: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

/**
 * Validates timetable entries against:
 * - Operating hours 09:00–17:00
 * - Default lunch break 13:00–14:00
 * - Faculty double-booking
 * - Classroom/lab double-booking
 * - Division/batch double-booking
 */
export function detectTimetableConflicts(entries: TimetableEntry[]): TimetableConflict[] {
  const conflicts: TimetableConflict[] = [];
  const active = entries.filter((e) => e.status !== 'cancelled');

  for (const e of active) {
    if (toMinutes(e.start_time) < toMinutes('09:00') || toMinutes(e.end_time) > toMinutes('17:00')) {
      conflicts.push({
        type: 'outside_hours',
        message: `${e.subject_code} (${e.start_time}–${e.end_time}) is outside 09:00–17:00 operating hours.`,
        entryAId: e.id,
      });
    }
    if (rangesOverlap(e.start_time, e.end_time, '13:00', '14:00')) {
      conflicts.push({
        type: 'lunch_break',
        message: `${e.subject_code} (${e.start_time}–${e.end_time}) overlaps the default 13:00–14:00 lunch break.`,
        entryAId: e.id,
      });
    }
  }

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (a.day_of_week !== b.day_of_week) continue;
      if (!rangesOverlap(a.start_time, a.end_time, b.start_time, b.end_time)) continue;

      const aFaculty = a.substitute_faculty_id || a.faculty_id;
      const bFaculty = b.substitute_faculty_id || b.faculty_id;
      if (aFaculty === bFaculty) {
        conflicts.push({
          type: 'faculty',
          message: `Faculty conflict: ${a.substitute_faculty_name || a.faculty_name} is double-booked (${a.subject_code} & ${b.subject_code}).`,
          entryAId: a.id,
          entryBId: b.id,
        });
      }
      if (a.room_code === b.room_code) {
        conflicts.push({
          type: 'room',
          message: `Room conflict: ${a.room_code} assigned to both ${a.subject_code} and ${b.subject_code}.`,
          entryAId: a.id,
          entryBId: b.id,
        });
      }
      const sameCohort =
        a.branch_code === b.branch_code &&
        a.year_of_study === b.year_of_study &&
        a.division === b.division &&
        (a.batch_code === 'ALL' || b.batch_code === 'ALL' || a.batch_code === b.batch_code);
      if (sameCohort) {
        conflicts.push({
          type: 'batch',
          message: `Batch conflict: ${a.branch_code} Yr ${a.year_of_study} Div ${a.division} has overlapping ${a.subject_code} & ${b.subject_code}.`,
          entryAId: a.id,
          entryBId: b.id,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Ranks substitute faculty using weighted multi-factor scoring:
 * - Subject expertise (35 pts)
 * - Qualification match (15 pts)
 * - Slot availability / zero conflicts (25 pts)
 * - Weekly workload balance (15 pts)
 * - Room / lab suitability / same dept (10 pts)
 */
export function rankSubstituteFaculty(
  targetSlot: TimetableEntry,
  allEntries: TimetableEntry[],
  facultyPool: CampusFacultyDirectoryItem[],
  excludeFacultyId: string
): SubstituteCandidate[] {
  const subjectWords = targetSlot.subject_name.toLowerCase().split(/\s+/).filter((w) => w.length > 3);

  return facultyPool
    .filter((f) => f.id !== excludeFacultyId)
    .map((f) => {
      const assigned = allEntries.filter(
        (e) => e.status !== 'cancelled' && (e.substitute_faculty_id || e.faculty_id) === f.id
      );
      const slotConflicts = assigned
        .filter(
          (e) =>
            e.day_of_week === targetSlot.day_of_week &&
            rangesOverlap(e.start_time, e.end_time, targetSlot.start_time, targetSlot.end_time)
        )
        .map((e) => `Busy with ${e.subject_code} (${e.room_code}) at ${e.start_time}–${e.end_time}`);

      const specText = f.specializations.join(' ').toLowerCase();
      const matchedKeywords = subjectWords.filter((w) => specText.includes(w)).length;
      const expertise = Math.min(35, 14 + matchedKeywords * 9 + (f.department_code === targetSlot.branch_code ? 6 : 0));

      const qualification = f.qualifications.some((q) => /ph\.?d/i.test(q)) ? 15 : 11;
      const availability = slotConflicts.length === 0 ? 25 : 0;

      const weeklyHours = assigned.length;
      const utilization = weeklyHours / Math.max(1, f.max_weekly_hours);
      const workloadBalance = Math.max(2, Math.round((1 - Math.min(1, utilization)) * 15));

      const roomSuitability =
        targetSlot.lecture_type === 'lab'
          ? f.department_code === targetSlot.branch_code
            ? 10
            : 5
          : 9;

      const total = expertise + qualification + availability + workloadBalance + roomSuitability;

      return {
        faculty_id: f.id,
        faculty_name: f.name,
        department_code: f.department_code,
        score: total,
        breakdown: { expertise, qualification, availability, workloadBalance, roomSuitability },
        conflicts: slotConflicts,
      };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Generates an auditable AI-assisted timetable proposal for long leave (>7 days)
 * or substitute recommendation plan for short leave (<=7 days).
 * Output ALWAYS starts with status='pending' and requires explicit HOD approval.
 */
export function buildLeaveSchedulingProposal(
  leave: LeaveRequest,
  allEntries: TimetableEntry[],
  facultyPool: CampusFacultyDirectoryItem[]
): AiProposal {
  const affectedSlots = allEntries.filter(
    (e) => e.faculty_id === leave.faculty_id && e.status !== 'cancelled'
  );
  const isLongLeave = leave.total_days > 7;
  const conflicts: string[] = [];

  const proposedChanges = affectedSlots.map((slot) => {
    const candidates = rankSubstituteFaculty(slot, allEntries, facultyPool, leave.faculty_id);
    const best = candidates[0];
    if (!best) {
      conflicts.push(`No candidate faculty available for ${slot.subject_code} on day ${slot.day_of_week}.`);
    } else if (best.conflicts.length > 0) {
      conflicts.push(`Top candidate ${best.faculty_name} has a clash on ${slot.subject_code}: ${best.conflicts[0]}`);
    }
    return {
      timetable_entry_id: slot.id,
      day_of_week: slot.day_of_week,
      time: `${slot.start_time}–${slot.end_time}`,
      subject_code: slot.subject_code,
      current_faculty: slot.faculty_name,
      recommended_faculty: best?.faculty_name ?? 'Manual assignment needed',
      recommended_faculty_id: best?.faculty_id ?? '',
      room_code: slot.room_code,
      match_score: best?.score ?? 0,
    };
  });

  return {
    id: safeId('prop'),
    leave_request_id: leave.id,
    department_code: leave.department_code,
    title: isLongLeave
      ? `Long-Leave AI Timetable Proposal (${leave.total_days} days)`
      : `Short-Leave Substitute Plan (${leave.total_days} days)`,
    summary: isLongLeave
      ? `Leave exceeds 7 days (${leave.start_date} to ${leave.end_date}). Prepared full reassignment plan across ${affectedSlots.length} recurring slot(s) balancing expertise, qualifications, room suitability, and workload. Requires explicit HOD approval before commit.`
      : `Short leave (${leave.total_days} days). Ranked best-fit substitutes for ${affectedSlots.length} affected lecture/lab slot(s). Assignment activates only after HOD approval.`,
    proposed_changes: proposedChanges,
    conflicts,
    status: 'pending',
    generated_by_model: 'campusflow-scheduler-v1',
    created_at: new Date().toISOString(),
  };
}
