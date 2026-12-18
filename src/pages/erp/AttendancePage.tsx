import { useState, useRef, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Camera,
  MapPin,
  QrCode,
  AlertTriangle,
  ShieldCheck,
  Printer,
  CheckCircle2,
  XCircle,
  Send,
  Sliders,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import {
  computeAttendanceStats,
  createRotatingQrPayload,
  groupAttendanceBySubject,
  verifyCampusGeofence,
} from '@/lib/attendance';
import { openPrintableReport } from '@/lib/exports';
import { APP_ENV } from '@/config/env';
import { AlertBanner, GlassCard, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatDate } from '@/lib/utils';
import type { AttendanceStatus } from '@/types/database';

const SUBJECT_OPTIONS = [
  { code: 'CT301', name: 'Design & Analysis of Algorithms' },
  { code: 'CT302', name: 'Database Management Systems' },
  { code: 'CT303', name: 'Operating Systems' },
  { code: 'CT304', name: 'Computer Networks' },
  { code: 'CT305', name: 'Machine Learning Fundamentals' },
];

export function AttendancePage() {
  const { user, updateProfile } = useAuth();
  const {
    attendance,
    attendanceThreshold,
    setAttendanceThreshold,
    corrections,
    recordAttendance,
    submitCorrectionRequest,
    reviewCorrectionRequest,
  } = useCampusData();

  const [tab, setTab] = useState<'overview' | 'mark' | 'history' | 'corrections'>('overview');
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_OPTIONS[0]);
  const [gpsState, setGpsState] = useState<{
    lat: number;
    lng: number;
    distance: number;
    within: boolean;
  } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [selfieDataUrl, setSelfieDataUrl] = useState<string | null>(null);
  const [qrPayload, setQrPayload] = useState(() => createRotatingQrPayload('session-ct301-live'));
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [corrTargetId, setCorrTargetId] = useState<string | null>(null);
  const [corrReason, setCorrReason] = useState('');
  const [corrStatus, setCorrStatus] = useState<AttendanceStatus>('present');

  if (!user) return null;

  const isStaff = ['faculty', 'hod', 'department_admin', 'super_admin'].includes(user.role);
  const isAdminOrHod = ['hod', 'department_admin', 'super_admin'].includes(user.role);
  const overall = computeAttendanceStats(attendance, attendanceThreshold);
  const subjects = groupAttendanceBySubject(attendance, attendanceThreshold);
  const shortageList = subjects.filter((s) => s.status === 'shortage');

  const requestConsent = async () => {
    await updateProfile({
      consent_face_biometric: true,
      consent_gps_location: true,
    });
  };

  const checkLocation = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser. Use QR fallback or manual faculty check-in.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const res = verifyCampusGeofence(
          pos.coords.latitude,
          pos.coords.longitude,
          APP_ENV.campusLat,
          APP_ENV.campusLng,
          APP_ENV.campusGeofenceRadiusM
        );
        setGpsState({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          distance: res.distanceMeters,
          within: res.withinCampus,
        });
      },
      (err) => {
        setGpsError(`Location access denied or unavailable (${err.message}). GPS alone cannot confirm attendance.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setGpsError('Camera unavailable or permission denied. You can still use QR fallback or request manual verification.');
    }
  };

  const captureSelfie = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      setSelfieDataUrl(canvas.toDataURL('image/jpeg', 0.8));
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setCameraActive(false);
  };

  const submitSmartCheckIn = (method: 'face_gps' | 'qr_gps' | 'manual_faculty') => {
    const within = gpsState?.within ?? false;
    const status: AttendanceStatus =
      method === 'manual_faculty'
        ? 'present'
        : within
        ? 'pending_verification'
        : 'rejected';

    recordAttendance(
      {
        student_id: user.id,
        student_name: user.full_name,
        enrollment_no: user.enrollment_no ?? 'YCCE-CT-SAMPLE-001',
        subject_code: selectedSubject.code,
        subject_name: selectedSubject.name,
        attendance_date: new Date().toISOString().slice(0, 10),
        status,
        verification_method: method,
        gps_lat: gpsState?.lat ?? null,
        gps_lng: gpsState?.lng ?? null,
        gps_distance_m: gpsState?.distance ?? null,
        gps_verified: within,
        face_verified: false, // Honest: no external biometric liveness SDK connected
        face_liveness_status:
          method === 'face_gps' && selfieDataUrl
            ? 'pending_provider_config'
            : 'not_performed',
        rejection_reason:
          status === 'rejected'
            ? gpsState
              ? `Outside campus geofence (${gpsState.distance}m > ${APP_ENV.campusGeofenceRadiusM}m). Submit a correction request if attending on campus.`
              : 'Location not verified yet. GPS cannot be bypassed for self-check-in.'
            : null,
        is_late: false,
      },
      selfieDataUrl
        ? {
            student_id: user.id,
            student_name: user.full_name,
            enrollment_no: user.enrollment_no ?? 'YCCE-CT-SAMPLE-001',
            subject_code: selectedSubject.code,
            storage_path: `attendance-evidence/${user.id}/${Date.now()}.jpg`,
            preview_data_url: selfieDataUrl,
            verification_status: 'pending',
            reviewer_notes: 'Selfie evidence awaiting authorized faculty review (private bucket only).',
          }
        : undefined
    );
    setSelfieDataUrl(null);
  };

  const printShortageReport = () => {
    openPrintableReport({
      title: `Attendance Shortage Report (Threshold: ${attendanceThreshold}%)`,
      subtitle: 'Yeshwantrao Chavan College of Engineering, Nagpur',
      meta: [
        { label: 'Student / Scope', value: user.full_name },
        { label: 'Overall Attendance', value: `${overall.percentage}% (${overall.attended}/${overall.total})` },
        { label: 'Shortage Subjects', value: String(shortageList.length) },
      ],
      headers: ['Subject Code', 'Subject Name', 'Attended', 'Total', 'Percentage', 'Status', 'Classes Needed'],
      rows: subjects.map((s) => [
        s.subject_code,
        s.subject_name,
        s.attended,
        s.total,
        `${s.percentage}%`,
        s.status.toUpperCase(),
        s.classesNeededToReachThreshold,
      ]),
    });
  };

  const handleSubmitCorrection = (e: FormEvent) => {
    e.preventDefault();
    if (!corrTargetId) return;
    submitCorrectionRequest(corrTargetId, corrStatus, corrReason);
    setCorrTargetId(null);
    setCorrReason('');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Smart Attendance & 75% Warning Engine"
        title="Attendance Management"
        description="Consent-first Face + GPS check-in, rotating QR fallback, private selfie evidence, shortage calculator, and correction workflows."
        actions={
          <button type="button" onClick={printShortageReport} className="btn-secondary text-xs">
            <Printer className="h-3.5 w-3.5" /> Printable Shortage Report
          </button>
        }
      />

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'overview', label: `75% Tracker (${shortageList.length} Alert)` },
          { id: 'mark', label: isStaff ? 'Live QR / Manual Marking' : 'Face + GPS / QR Check-In' },
          { id: 'history', label: `History (${attendance.length})` },
          { id: 'corrections', label: `Corrections (${corrections.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={tab === t.id ? 'btn-primary py-2 text-xs' : 'btn-secondary py-2 text-xs'}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {isAdminOrHod && (
            <GlassCard className="flex flex-wrap items-center justify-between gap-4 border-blue-100 bg-blue-50/50">
              <div className="flex items-center gap-2 text-sm font-semibold text-ycce-navy">
                <Sliders className="h-4 w-4 text-ycce-royal" />
                Configurable Minimum Attendance Threshold:
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={60}
                  max={90}
                  value={attendanceThreshold}
                  onChange={(e) => setAttendanceThreshold(Number(e.target.value))}
                  className="w-40 accent-ycce-royal"
                />
                <span className="rounded-lg bg-ycce-navy px-2.5 py-1 text-xs font-bold text-white">
                  {attendanceThreshold}%
                </span>
              </div>
            </GlassCard>
          )}

          {shortageList.length > 0 && (
            <AlertBanner tone="danger" title={`Action Required: ${shortageList.length} Subject(s) Below ${attendanceThreshold}%`}>
              Attending consecutive upcoming lectures without missing any will restore compliance. No attendance
              record is ever auto-modified or fabricated.
            </AlertBanner>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {subjects.map((s) => (
              <GlassCard key={s.subject_code} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-ycce-royal">{s.subject_code}</span>
                    <h3 className="font-display text-base font-bold text-ycce-navy">{s.subject_name}</h3>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <div className="flex items-end justify-between">
                  <p className="font-display text-3xl font-extrabold text-ycce-navy">{s.percentage}%</p>
                  <p className="text-xs text-slate-500">
                    {s.attended} attended / {s.total} total ({s.late} late)
                  </p>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      s.status === 'shortage'
                        ? 'bg-rose-500'
                        : s.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, s.percentage)}%` }}
                  />
                </div>
                <div className="text-xs text-slate-600">
                  {s.status === 'shortage' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> Attend next{' '}
                      {s.classesNeededToReachThreshold} consecutive class(es) to reach {attendanceThreshold}%.
                    </span>
                  ) : (
                    <span className="text-emerald-700">
                      Safe buffer: can miss up to {s.canMissClasses} class(es) and stay ≥ {attendanceThreshold}%.
                    </span>
                  )}
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {tab === 'mark' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassCard className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ycce-navy">
                Face + GPS Verification Workflow
              </h2>
              <span className="badge border border-blue-200 bg-blue-50 text-ycce-royal">
                <ShieldCheck className="h-3.5 w-3.5" /> Consent Required
              </span>
            </div>

            <AlertBanner tone="warning" title="Biometric Liveness & Privacy Safeguard">
              A selfie upload alone is <strong>never</strong> treated as verified facial recognition. When
              no liveness SDK is configured, captures are stored privately as <code>pending_verification</code>{' '}
              for authorized faculty review. GPS alone is never sole proof of attendance.
            </AlertBanner>

            {(!user.consent_face_biometric || !user.consent_gps_location) && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                <p className="text-xs font-semibold text-ycce-navy">
                  Explicit Privacy Consent Needed
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Before capturing a selfie or reading GPS coordinates for campus verification, please grant
                  consent. Evidence is retained strictly in a private bucket for 90 days.
                </p>
                <button type="button" onClick={requestConsent} className="btn-primary mt-3 py-2 text-xs">
                  Grant Face Evidence & GPS Consent
                </button>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Subject Session</label>
              <select
                value={selectedSubject.code}
                onChange={(e) => {
                  const found = SUBJECT_OPTIONS.find((s) => s.code === e.target.value);
                  if (found) setSelectedSubject(found);
                }}
                className="input-field"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={!user.consent_gps_location}
                onClick={checkLocation}
                className="btn-secondary"
              >
                <MapPin className="h-4 w-4 text-ycce-royal" /> Check Campus GPS
              </button>
              <button
                type="button"
                disabled={!user.consent_face_biometric}
                onClick={startCamera}
                className="btn-secondary"
              >
                <Camera className="h-4 w-4 text-ycce-royal" /> Open Camera Capture
              </button>
            </div>

            {gpsError && <AlertBanner tone="danger">{gpsError}</AlertBanner>}
            {gpsState && (
              <AlertBanner tone={gpsState.within ? 'success' : 'danger'}>
                Coordinates: {gpsState.lat}, {gpsState.lng} • Distance from configured YCCE centroid:{' '}
                <strong>{gpsState.distance}m</strong> (limit {APP_ENV.campusGeofenceRadiusM}m) —{' '}
                <strong>{gpsState.within ? 'Inside Geofence' : 'Outside Geofence'}</strong>
              </AlertBanner>
            )}

            {cameraActive && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-900 p-3">
                <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg" />
                <button type="button" onClick={captureSelfie} className="btn-primary w-full py-2 text-xs">
                  Capture Timestamped Selfie Evidence
                </button>
              </div>
            )}

            {selfieDataUrl && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img src={selfieDataUrl} alt="Captured evidence preview" className="h-44 w-full rounded-lg object-cover" />
                <p className="mt-2 text-[11px] text-slate-500">
                  Private local preview • Will be submitted as <code>pending_verification</code> (liveness provider unconfigured).
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={() => submitSmartCheckIn('face_gps')} className="btn-primary text-xs">
                Submit Face + GPS Check-In
              </button>
              <button type="button" onClick={() => submitSmartCheckIn('qr_gps')} className="btn-secondary text-xs">
                Submit via QR Fallback
              </button>
              {isStaff && (
                <button type="button" onClick={() => submitSmartCheckIn('manual_faculty')} className="btn-secondary text-xs">
                  Faculty Manual Present
                </button>
              )}
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col items-center justify-center text-center lg:col-span-5">
            <QrCode className="h-6 w-6 text-ycce-royal" />
            <h3 className="mt-2 font-display text-lg font-bold text-ycce-navy">Rotating Session QR Fallback</h3>
            <p className="mt-1 text-xs text-slate-500">
              Valid for 2 minutes • Session: {selectedSubject.code}
            </p>
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
              <QRCodeSVG value={qrPayload} size={180} fgColor="#0F2942" />
            </div>
            <button
              type="button"
              onClick={() => setQrPayload(createRotatingQrPayload(`session-${selectedSubject.code}-${Date.now()}`))}
              className="btn-secondary mt-5 text-xs"
            >
              Rotate QR Code
            </button>
          </GlassCard>
        </div>
      )}

      {tab === 'history' && (
        <GlassCard className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">GPS</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.slice(0, 40).map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-ycce-navy">{formatDate(a.attendance_date)}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-ycce-navy">{a.subject_code}</span>{' '}
                      <span className="text-slate-500">{a.subject_name}</span>
                    </td>
                    <td className="px-4 py-3 capitalize">{a.verification_method.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3">{a.gps_verified ? `Verified (${a.gps_distance_m ?? 0}m)` : 'Unverified'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                      {a.rejection_reason && (
                        <p className="mt-0.5 text-[10px] text-rose-600">{a.rejection_reason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!isStaff && ['absent', 'rejected'].includes(a.status) && (
                        <button
                          type="button"
                          onClick={() => setCorrTargetId(a.id)}
                          className="font-semibold text-ycce-royal hover:underline"
                        >
                          Request Correction
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {tab === 'corrections' && (
        <div className="space-y-3">
          {corrections.map((c) => (
            <GlassCard key={c.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-ycce-royal">{c.subject_code}</span>
                  <span className="text-xs text-slate-500">{formatDate(c.attendance_date)}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-sm font-semibold text-ycce-navy">{c.student_name} → Requested: {c.requested_status}</p>
                <p className="mt-0.5 text-xs text-slate-600">{c.reason}</p>
              </div>
              {isStaff && c.status === 'pending' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => reviewCorrectionRequest(c.id, 'approved', 'Approved after faculty verification')}
                    className="btn-primary py-1.5 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewCorrectionRequest(c.id, 'rejected', 'Insufficient proof')}
                    className="btn-danger py-1.5 text-xs"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </GlassCard>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(corrTargetId)}
        onClose={() => setCorrTargetId(null)}
        title="Request Attendance Correction"
      >
        <form onSubmit={handleSubmitCorrection} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Requested Status</label>
            <select value={corrStatus} onChange={(e) => setCorrStatus(e.target.value as AttendanceStatus)} className="input-field">
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="excused">Excused (Medical / Duty)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Reason / Explanation</label>
            <textarea required rows={3} value={corrReason} onChange={(e) => setCorrReason(e.target.value)} placeholder="Explain why correction is needed..." className="input-field" />
          </div>
          <button type="submit" className="btn-primary w-full">
            <Send className="h-4 w-4" /> Submit Correction Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
