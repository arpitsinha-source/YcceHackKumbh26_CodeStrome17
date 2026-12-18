import type { AttendanceRecord } from '@/types/database';

export interface AttendanceStats {
  total: number;
  attended: number; // present + late + excused
  present: number;
  late: number;
  absent: number;
  rejected: number;
  percentage: number;
  threshold: number;
  status: 'safe' | 'warning' | 'shortage' | 'no_data';
  classesNeededToReachThreshold: number;
  canMissClasses: number;
}

export interface SubjectAttendanceSummary extends AttendanceStats {
  subject_code: string;
  subject_name: string;
}

/**
 * Computes attendance percentage and exact number of consecutive future classes
 * required to meet the configurable threshold (default 75%).
 * Formula: (attended + k) / (total + k) >= t  =>  k >= (t * total - attended) / (1 - t)
 */
export function computeAttendanceStats(
  records: Array<Pick<AttendanceRecord, 'status'>>,
  thresholdPercent = 75
): AttendanceStats {
  const clampedThreshold = Math.min(99, Math.max(1, thresholdPercent));
  const t = clampedThreshold / 100;

  let present = 0;
  let late = 0;
  let excused = 0;
  let absent = 0;
  let rejected = 0;

  for (const r of records) {
    if (r.status === 'present') present++;
    else if (r.status === 'late') late++;
    else if (r.status === 'excused') excused++;
    else if (r.status === 'absent') absent++;
    else if (r.status === 'rejected') rejected++;
  }

  const total = present + late + excused + absent;
  const attended = present + late + excused;

  if (total === 0) {
    return {
      total: 0,
      attended: 0,
      present,
      late,
      absent,
      rejected,
      percentage: 0,
      threshold: clampedThreshold,
      status: 'no_data',
      classesNeededToReachThreshold: 0,
      canMissClasses: 0,
    };
  }

  const percentage = Math.round((attended / total) * 1000) / 10;

  let classesNeeded = 0;
  let canMiss = 0;
  if (attended / total < t) {
    classesNeeded = Math.max(0, Math.ceil((t * total - attended) / (1 - t)));
  } else {
    canMiss = Math.max(0, Math.floor(attended / t - total));
  }

  let status: AttendanceStats['status'] = 'safe';
  if (percentage < clampedThreshold) status = 'shortage';
  else if (percentage < clampedThreshold + 5) status = 'warning';

  return {
    total,
    attended,
    present,
    late,
    absent,
    rejected,
    percentage,
    threshold: clampedThreshold,
    status,
    classesNeededToReachThreshold: classesNeeded,
    canMissClasses: canMiss,
  };
}

export function groupAttendanceBySubject(
  records: AttendanceRecord[],
  thresholdPercent = 75
): SubjectAttendanceSummary[] {
  const map = new Map<string, { name: string; items: AttendanceRecord[] }>();
  for (const r of records) {
    const entry = map.get(r.subject_code) ?? { name: r.subject_name, items: [] };
    entry.items.push(r);
    map.set(r.subject_code, entry);
  }
  return Array.from(map.entries())
    .map(([code, val]) => ({
      subject_code: code,
      subject_name: val.name,
      ...computeAttendanceStats(val.items, thresholdPercent),
    }))
    .sort((a, b) => a.percentage - b.percentage);
}

/** Haversine distance in meters between two WGS84 coordinates */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function verifyCampusGeofence(
  userLat: number,
  userLng: number,
  campusLat: number,
  campusLng: number,
  radiusMeters: number
): { withinCampus: boolean; distanceMeters: number } {
  const distanceMeters = haversineDistanceMeters(userLat, userLng, campusLat, campusLng);
  return { withinCampus: distanceMeters <= radiusMeters, distanceMeters };
}

export function createRotatingQrPayload(sessionId: string): string {
  const expiresAt = Date.now() + 2 * 60 * 1000; // 2-minute rotating code
  const nonce = Math.random().toString(36).slice(2, 10).toUpperCase();
  return JSON.stringify({ v: 1, sid: sessionId, exp: expiresAt, nonce });
}
