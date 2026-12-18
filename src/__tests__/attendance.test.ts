import { describe, expect, it } from 'vitest';
import {
  computeAttendanceStats,
  createRotatingQrPayload,
  haversineDistanceMeters,
  verifyCampusGeofence,
} from '@/lib/attendance';

describe('75% Attendance Warning Engine & Geofencing', () => {
  it('computes shortage and exact classes needed to reach 75%', () => {
    // 6 attended out of 10 = 60% -> need (0.75*10 - 6)/(0.25) = 6 consecutive classes => 12/16 = 75%
    const records = [
      ...Array.from({ length: 6 }, () => ({ status: 'present' as const })),
      ...Array.from({ length: 4 }, () => ({ status: 'absent' as const })),
    ];
    const stats = computeAttendanceStats(records, 75);
    expect(stats.percentage).toBe(60);
    expect(stats.status).toBe('shortage');
    expect(stats.classesNeededToReachThreshold).toBe(6);
  });

  it('handles warning band (75%–79.9%) and safe band (>=80%)', () => {
    const warning = computeAttendanceStats(
      [
        ...Array.from({ length: 15 }, () => ({ status: 'present' as const })),
        ...Array.from({ length: 5 }, () => ({ status: 'absent' as const })),
      ],
      75
    );
    expect(warning.percentage).toBe(75);
    expect(warning.status).toBe('warning');
    expect(warning.classesNeededToReachThreshold).toBe(0);

    const safe = computeAttendanceStats(
      [
        ...Array.from({ length: 9 }, () => ({ status: 'present' as const })),
        { status: 'late' as const },
      ],
      75
    );
    expect(safe.percentage).toBe(100);
    expect(safe.status).toBe('safe');
    expect(safe.canMissClasses).toBe(3);
  });

  it('ignores rejected entries in total valid class count', () => {
    const stats = computeAttendanceStats([
      { status: 'present' },
      { status: 'rejected' },
    ]);
    expect(stats.total).toBe(1);
    expect(stats.rejected).toBe(1);
  });

  it('computes accurate Haversine geofence distance around YCCE Wanadongri', () => {
    const zero = haversineDistanceMeters(21.0954, 78.9786, 21.0954, 78.9786);
    expect(zero).toBe(0);

    const inside = verifyCampusGeofence(21.096, 78.979, 21.0954, 78.9786, 450);
    expect(inside.withinCampus).toBe(true);

    const outside = verifyCampusGeofence(21.145, 79.088, 21.0954, 78.9786, 450);
    expect(outside.withinCampus).toBe(false);
    expect(outside.distanceMeters).toBeGreaterThan(10000);
  });

  it('creates rotating expiring QR payloads', () => {
    const payload = JSON.parse(createRotatingQrPayload('sess-123'));
    expect(payload.sid).toBe('sess-123');
    expect(payload.exp).toBeGreaterThan(Date.now());
  });
});
