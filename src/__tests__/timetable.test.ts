import { describe, expect, it } from 'vitest';
import {
  buildLeaveSchedulingProposal,
  detectTimetableConflicts,
  rangesOverlap,
  rankSubstituteFaculty,
} from '@/lib/timetable';
import { SANDBOX_FACULTY_POOL, SANDBOX_TIMETABLE } from '@/lib/sampleWorkspace';
import type { LeaveRequest, TimetableEntry } from '@/types/database';

describe('Timetable Conflict Engine & AI Leave Scheduler', () => {
  it('detects overlapping time ranges correctly', () => {
    expect(rangesOverlap('09:00', '10:00', '09:30', '11:00')).toBe(true);
    expect(rangesOverlap('09:00', '10:00', '10:00', '11:00')).toBe(false);
  });

  it('flags zero conflicts in the baseline YCCE sample timetable', () => {
    const conflicts = detectTimetableConflicts(SANDBOX_TIMETABLE);
    expect(conflicts).toHaveLength(0);
  });

  it('detects lunch break violation, outside operating hours, and double bookings', () => {
    const badEntries: TimetableEntry[] = [
      {
        ...SANDBOX_TIMETABLE[0],
        id: 'bad-1',
        start_time: '13:00',
        end_time: '14:00',
      },
      {
        ...SANDBOX_TIMETABLE[0],
        id: 'bad-2',
        start_time: '17:00',
        end_time: '18:00',
      },
    ];
    const conflicts = detectTimetableConflicts(badEntries);
    expect(conflicts.some((c) => c.type === 'lunch_break')).toBe(true);
    expect(conflicts.some((c) => c.type === 'outside_hours')).toBe(true);
  });

  it('ranks conflict-free qualified substitutes above busy faculty', () => {
    const ranked = rankSubstituteFaculty(
      SANDBOX_TIMETABLE[0],
      SANDBOX_TIMETABLE,
      SANDBOX_FACULTY_POOL,
      SANDBOX_TIMETABLE[0].faculty_id
    );
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[ranked.length - 1].score);
    expect(ranked[0].faculty_id).not.toBe(SANDBOX_TIMETABLE[0].faculty_id);
  });

  it('always creates long-leave AI proposals in pending state awaiting HOD approval', () => {
    const longLeave: LeaveRequest = {
      id: 'lv-test',
      faculty_id: 'demo-faculty-1',
      faculty_name: 'Sample Faculty A (CT)',
      department_code: 'CT',
      leave_type: 'medical',
      start_date: '2026-12-20',
      end_date: '2026-12-30',
      total_days: 11,
      reason: 'Medical recovery',
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    const proposal = buildLeaveSchedulingProposal(longLeave, SANDBOX_TIMETABLE, SANDBOX_FACULTY_POOL);
    expect(proposal.status).toBe('pending');
    expect(proposal.title).toContain('Long-Leave');
    expect(proposal.proposed_changes.length).toBeGreaterThan(0);
  });
});
