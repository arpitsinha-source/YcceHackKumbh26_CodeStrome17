import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { evaluateStudentRisk } from '../src/engines/riskDetection';
import { checkHardConstraints } from '../src/engines/timetableScheduler';
import { runDeterministicVerifier } from '../src/engines/verifier';

const app = createApp();

let studentToken = '';
let facultyToken = '';
let hodToken = '';
let adminToken = '';

describe('YCCE Smart Campus ERP — Full-Stack & Engine Integration Suite', () => {
  before(async () => {
    await prisma.$connect();

    const [sRes, fRes, hRes, aRes] = await Promise.all([
      request(app).post('/api/auth/login').send({ email: 'student@ycce.edu.in', password: 'Student@123' }),
      request(app).post('/api/auth/login').send({ email: 'mentor.cse1@ycce.edu.in', password: 'Faculty@123' }),
      request(app).post('/api/auth/login').send({ email: 'hod.cse@ycce.edu.in', password: 'Hod@123' }),
      request(app).post('/api/auth/login').send({ email: 'admin@ycce.edu.in', password: 'Admin@123' }),
    ]);

    studentToken = sRes.body.token;
    facultyToken = fRes.body.token;
    hodToken = hRes.body.token;
    adminToken = aRes.body.token;
  });

  after(async () => {
    await prisma.$disconnect();
  });

  describe('1. Authentication & Session Security', () => {
    it('rejects invalid credentials with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'student@ycce.edu.in', password: 'WrongPassword!' });
      assert.equal(res.status, 401);
    });

    it('validates login input with Zod (400)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'not-an-email', password: '12' });
      assert.equal(res.status, 400);
    });

    it('issues valid JWT and revokes session on logout', async () => {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'student2@ycce.edu.in', password: 'Student@123' });
      assert.equal(loginRes.status, 200);
      const tempToken = loginRes.body.token;

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tempToken}`);
      assert.equal(meRes.status, 200);

      const outRes = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${tempToken}`);
      assert.equal(outRes.status, 200);

      const afterOut = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tempToken}`);
      assert.equal(afterOut.status, 401);
    });
  });

  describe('2. Role-Based Access Control (RBAC)', () => {
    it('blocks unauthenticated requests (401)', async () => {
      const res = await request(app).get('/api/student/dashboard');
      assert.equal(res.status, 401);
    });

    it('blocks STUDENT from accessing FACULTY, HOD, and ADMIN endpoints (403)', async () => {
      const [r1, r2, r3] = await Promise.all([
        request(app).get('/api/faculty/dashboard').set('Authorization', `Bearer ${studentToken}`),
        request(app).get('/api/hod/dashboard').set('Authorization', `Bearer ${studentToken}`),
        request(app).get('/api/admin/overview').set('Authorization', `Bearer ${studentToken}`),
      ]);
      assert.equal(r1.status, 403);
      assert.equal(r2.status, 403);
      assert.equal(r3.status, 403);
    });

    it('blocks FACULTY from accessing HOD and ADMIN endpoints (403)', async () => {
      const [r1, r2] = await Promise.all([
        request(app).get('/api/hod/dashboard').set('Authorization', `Bearer ${facultyToken}`),
        request(app).get('/api/admin/overview').set('Authorization', `Bearer ${facultyToken}`),
      ]);
      assert.equal(r1.status, 403);
      assert.equal(r2.status, 403);
    });

    it('allows HOD to access HOD dashboard & Verifier, but blocks ADMIN-only endpoints', async () => {
      const hodDash = await request(app).get('/api/hod/dashboard').set('Authorization', `Bearer ${hodToken}`);
      assert.equal(hodDash.status, 200);

      const adminOnly = await request(app).get('/api/admin/overview').set('Authorization', `Bearer ${hodToken}`);
      assert.equal(adminOnly.status, 403);
    });
  });

  describe('3. Early-Warning Deterministic Risk Detection Engine', () => {
    it('categorizes LOW, MEDIUM, and HIGH risk reproducibly with explainable reasons', () => {
      const low = evaluateStudentRisk({
        attendancePct: 92,
        subjectCriticalDrops: 0,
        avgInternalPct: 85,
        failedInternalsCount: 0,
        cgpa: 8.9,
        cgpaDelta: 0.2,
        activeBacklogs: 0,
      });
      assert.equal(low.level, 'LOW');
      assert.ok(low.score < 35);

      const med = evaluateStudentRisk({
        attendancePct: 78,
        subjectCriticalDrops: 0,
        avgInternalPct: 50,
        failedInternalsCount: 0,
        cgpa: 6.5,
        cgpaDelta: -0.5,
        activeBacklogs: 1,
      });
      assert.equal(med.level, 'MEDIUM');
      assert.ok(med.reasons.length >= 3);

      const high = evaluateStudentRisk({
        attendancePct: 60,
        subjectCriticalDrops: 3,
        avgInternalPct: 32,
        failedInternalsCount: 2,
        cgpa: 5.5,
        cgpaDelta: -0.8,
        activeBacklogs: 3,
      });
      assert.equal(high.level, 'HIGH');
      assert.ok(high.score >= 65);
      assert.ok(high.reasons.some((r) => r.includes('attendance')));
      assert.ok(high.reasons.some((r) => r.includes('backlog')));
    });
  });

  describe('4. Mentor Allocation Engine & Capacity Limits', () => {
    it('prevents duplicate allocations and enforces faculty load limit on reassignment', async () => {
      const overview = await request(app)
        .get('/api/admin/overview')
        .set('Authorization', `Bearer ${adminToken}`);
      assert.equal(overview.status, 200);

      const autoRes = await request(app)
        .post('/api/admin/mentors/auto-allocate')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ onlyUnassigned: true });
      assert.equal(autoRes.status, 200);
      assert.equal(autoRes.body.allocatedCount, 0);

      const mentors = overview.body.mentors as Array<{
        id: string;
        faculty: { id: string; department: { code: string } };
        assignments: unknown[];
      }>;
      const cseMentor = mentors.find((m) => m.faculty.department.code === 'CSE')!;
      const otherStudent = overview.body.students.find(
        (s: { department: { code: string }; mentorAssignments: Array<{ mentor: { faculty: { id: string } } }> }) =>
          s.department.code === 'CSE' && s.mentorAssignments[0]?.mentor.faculty.id !== cseMentor.faculty.id
      );

      if (otherStudent) {
        await prisma.mentor.update({
          where: { id: cseMentor.id },
          data: { maxCapacity: cseMentor.assignments.length },
        });

        const failReassign = await request(app)
          .post('/api/admin/mentors/reassign')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            studentId: otherStudent.id,
            newFacultyId: cseMentor.faculty.id,
            reason: 'Capacity boundary test',
          });
        assert.equal(failReassign.status, 409);

        await prisma.mentor.update({
          where: { id: cseMentor.id },
          data: { maxCapacity: 18 },
        });
      }
    });
  });

  describe('5. Deterministic Timetable Hard-Constraint Checker & Live Disruption Recovery', () => {
    it('detects faculty double booking, classroom double booking, and cohort double booking', async () => {
      const [slots, assessments, faculty, classrooms, subjects] = await Promise.all([
        prisma.timetableSlot.findMany({ where: { isActive: true } }),
        prisma.assessmentSlot.findMany(),
        prisma.faculty.findMany(),
        prisma.classroom.findMany(),
        prisma.subject.findMany(),
      ]);

      const facultyMap = new Map(faculty.map((f) => [f.id, f]));
      const classroomMap = new Map(classrooms.map((c) => [c.id, c]));
      const subjectMap = new Map(subjects.map((s) => [s.id, s]));

      const sample = slots[0];
      const checkSame = checkHardConstraints(
        {
          semesterId: sample.semesterId,
          departmentId: sample.departmentId,
          semesterNumber: sample.semesterNumber,
          section: sample.section,
          cohortSize: sample.cohortSize,
          subjectId: sample.subjectId,
          facultyId: sample.facultyId,
          classroomId: sample.classroomId,
          dayOfWeek: sample.dayOfWeek,
          slotNumber: sample.slotNumber,
          isRemedial: sample.isRemedial,
        },
        slots,
        assessments,
        facultyMap,
        classroomMap,
        subjectMap
      );
      assert.equal(checkSame.valid, false);
      assert.ok(checkSame.conflicts.some((c) => c.type === 'FACULTY_DOUBLE_BOOKING'));
      assert.ok(checkSame.conflicts.some((c) => c.type === 'CLASSROOM_DOUBLE_BOOKING'));
      assert.ok(checkSame.conflicts.some((c) => c.type === 'COHORT_DOUBLE_BOOKING'));
    });

    it('recovers from an unseen live classroom disruption via API with 0 hard conflicts', async () => {
      const slot = await prisma.timetableSlot.findFirst({
        where: { isActive: true },
        include: { classroom: true },
      });
      assert.ok(slot);

      const res = await request(app)
        .post('/api/admin/disruptions/recover')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          type: 'CLASSROOM_UNAVAILABLE',
          classroomId: slot!.classroomId,
          dayOfWeek: slot!.dayOfWeek,
          slotNumbers: [slot!.slotNumber],
          reason: 'Automated test live room outage recovery',
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.status, 'RECOVERED');
      assert.equal(res.body.recoveredCount, res.body.affectedCount);
      assert.equal(res.body.unresolvedCount, 0);
    });
  });

  describe('6. Student Development, Campus Services & Deterministic Verifier', () => {
    it('allows student to submit skill and grievance, and runs 8-point verifier with 100% pass', async () => {
      const skillRes = await request(app)
        .post('/api/student/skills')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ name: 'Docker & Kubernetes', category: 'CLOUD', proficiency: 82 });
      assert.equal(skillRes.status, 201);

      const grvRes = await request(app)
        .post('/api/student/grievances')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          category: 'ACADEMIC',
          subject: 'Syllabus reference copy request',
          description: 'Requesting updated lab manual PDF for CS2304L.',
          priority: 'LOW',
        });
      assert.equal(grvRes.status, 201);

      const report = await runDeterministicVerifier();
      assert.equal(report.overallPassed, true);
      assert.equal(report.passedChecks, 8);
    });
  });
});
describe('6. Student Development, Campus Services & Deterministic Verifier', () => {
    it('allows student to submit skill and grievance, and runs 8-point verifier with 100% pass', async () => {
      const skillRes = await request(app)
        .post('/api/student/skills')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ name: 'Docker & Kubernetes', category: 'CLOUD', proficiency: 82 });
      assert.equal(skillRes.status, 201);

      const grvRes = await request(app)
        .post('/api/student/grievances')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          category: 'ACADEMIC',
          subject: 'Syllabus reference copy request',
          description: 'Requesting updated lab manual PDF for CS2304L.',
          priority: 'LOW',
        });
      assert.equal(grvRes.status, 201);

      const report = await runDeterministicVerifier();
      assert.equal(report.overallPassed, true);
      assert.equal(report.passedChecks, 8);
    });
  });
});
