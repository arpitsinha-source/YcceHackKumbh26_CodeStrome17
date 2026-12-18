import bcrypt from 'bcryptjs';
import { RiskLevel, RoleType } from '@prisma/client';
import { DEFAULT_RISK_THRESHOLDS, ROLE_PERMISSIONS } from '@ycce/shared';
import { prisma } from '../src/lib/prisma';
import { runAutoMentorAllocation } from '../src/engines/mentorAllocation';
import { recalculateAllRisks } from '../src/engines/riskDetection';
import { generateTimetableForCohort } from '../src/engines/timetableScheduler';

async function main() {
  console.log('Seeding YCCE Smart Campus ERP database...');

  // Clear existing data in dependency-safe order for idempotent seeding
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.announcement.deleteMany(),
    prisma.leaveRequest.deleteMany(),
    prisma.grievance.deleteMany(),
    prisma.achievement.deleteMany(),
    prisma.growthPlan.deleteMany(),
    prisma.clubActivity.deleteMany(),
    prisma.hackathon.deleteMany(),
    prisma.project.deleteMany(),
    prisma.certification.deleteMany(),
    prisma.skill.deleteMany(),
    prisma.disruption.deleteMany(),
    prisma.timetableHistory.deleteMany(),
    prisma.assessmentSlot.deleteMany(),
    prisma.timetableSlot.deleteMany(),
    prisma.classroom.deleteMany(),
    prisma.riskAlert.deleteMany(),
    prisma.riskAssessment.deleteMany(),
    prisma.actionPlan.deleteMany(),
    prisma.mentorMeeting.deleteMany(),
    prisma.mentorAllocationHistory.deleteMany(),
    prisma.mentorAssignment.deleteMany(),
    prisma.mentor.deleteMany(),
    prisma.academicRecord.deleteMany(),
    prisma.marks.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.subject.deleteMany(),
    prisma.student.deleteMany(),
    prisma.faculty.deleteMany(),
    prisma.semester.deleteMany(),
    prisma.department.deleteMany(),
    prisma.session.deleteMany(),
    prisma.user.deleteMany(),
    prisma.role.deleteMany(),
    prisma.systemConfig.deleteMany(),
  ]);

  await prisma.systemConfig.create({
    data: {
      id: 'GLOBAL',
      maxMentorCapacity: 18,
      riskThresholds: DEFAULT_RISK_THRESHOLDS as unknown as object,
      updatedBy: 'SEED',
    },
  });

  // 1. Roles
  const roleMap = new Map<RoleType, string>();
  const roleDescriptions: Record<RoleType, string> = {
    STUDENT: 'YCCE Student with self-service academic, development, and governance access',
    FACULTY: 'YCCE Faculty & Mentor managing mentees, meetings, interventions, and risk alerts',
    HOD: 'Head of Department overseeing analytics, escalations, grievances, and reports',
    ADMIN: 'System Administrator with full institutional ERP control',
  };

  for (const r of ['STUDENT', 'FACULTY', 'HOD', 'ADMIN'] as RoleType[]) {
    const created = await prisma.role.create({
      data: {
        name: r,
        description: roleDescriptions[r],
        permissions: ROLE_PERMISSIONS[r],
      },
    });
    roleMap.set(r, created.id);
  }

  // 2. Departments
  const cse = await prisma.department.create({
    data: { code: 'CSE', name: 'Computer Science and Engineering' },
  });
  const it = await prisma.department.create({
    data: { code: 'IT', name: 'Information Technology' },
  });
  const ece = await prisma.department.create({
    data: { code: 'ECE', name: 'Electronics and Telecommunication Engineering' },
  });

  // 3. Semesters
  const prevSem = await prisma.semester.create({
    data: {
      name: '2025-26 EVEN',
      academicYear: '2025-26',
      termType: 'EVEN',
      isActive: false,
      startDate: new Date('2026-01-05'),
      endDate: new Date('2026-05-15'),
    },
  });
  const activeSem = await prisma.semester.create({
    data: {
      name: '2026-27 ODD',
      academicYear: '2026-27',
      termType: 'ODD',
      isActive: true,
      startDate: new Date('2026-07-15'),
      endDate: new Date('2026-11-30'),
    },
  });

  // 4. Classrooms
  const rooms = await Promise.all([
    prisma.classroom.create({
      data: { roomNumber: 'CSE-101', building: 'CSE Block', floor: 1, capacity: 75, roomType: 'LECTURE', departmentId: cse.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'CSE-102', building: 'CSE Block', floor: 1, capacity: 75, roomType: 'LECTURE', departmentId: cse.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'CSE-103', building: 'CSE Block', floor: 2, capacity: 75, roomType: 'SEMINAR', departmentId: cse.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'CSE-LAB1', building: 'CSE Block', floor: 2, capacity: 70, roomType: 'LAB', departmentId: cse.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'IT-201', building: 'IT Wing', floor: 2, capacity: 75, roomType: 'LECTURE', departmentId: it.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'IT-202', building: 'IT Wing', floor: 2, capacity: 75, roomType: 'LECTURE', departmentId: it.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'IT-LAB1', building: 'IT Wing', floor: 3, capacity: 70, roomType: 'LAB', departmentId: it.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'ECE-301', building: 'ECE Block', floor: 3, capacity: 75, roomType: 'LECTURE', departmentId: ece.id },
    }),
    prisma.classroom.create({
      data: { roomNumber: 'ECE-LAB1', building: 'ECE Block', floor: 3, capacity: 70, roomType: 'LAB', departmentId: ece.id },
    }),
  ]);

  // 5. Users: Admin, HODs, Faculty/Mentors
  const hashAdmin = await bcrypt.hash('Admin@123', 10);
  const hashHod = await bcrypt.hash('Hod@123', 10);
  const hashFaculty = await bcrypt.hash('Faculty@123', 10);
  const hashStudent = await bcrypt.hash('Student@123', 10);

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@ycce.edu.in',
      passwordHash: hashAdmin,
      fullName: 'Dr. Arvind Deshmukh (ERP Admin)',
      roleType: 'ADMIN',
      roleId: roleMap.get('ADMIN')!,
    },
  });

  const hodCseUser = await prisma.user.create({
    data: {
      email: 'hod.cse@ycce.edu.in',
      passwordHash: hashHod,
      fullName: 'Dr. Sunita Kulkarni',
      roleType: 'HOD',
      roleId: roleMap.get('HOD')!,
    },
  });
  const hodCseFaculty = await prisma.faculty.create({
    data: {
      userId: hodCseUser.id,
      employeeCode: 'YCCE-CSE-001',
      departmentId: cse.id,
      designation: 'Professor & HOD',
      specialization: 'Distributed Systems & AI',
      maxWeeklyHours: 10,
    },
  });
  await prisma.department.update({
    where: { id: cse.id },
    data: { hodFacultyId: hodCseFaculty.id },
  });

  const hodItUser = await prisma.user.create({
    data: {
      email: 'hod.it@ycce.edu.in',
      passwordHash: hashHod,
      fullName: 'Dr. Rajeshwari Joshi',
      roleType: 'HOD',
      roleId: roleMap.get('HOD')!,
    },
  });
  const hodItFaculty = await prisma.faculty.create({
    data: {
      userId: hodItUser.id,
      employeeCode: 'YCCE-IT-001',
      departmentId: it.id,
      designation: 'Professor & HOD',
      specialization: 'Cloud Architecture & Cybersecurity',
      maxWeeklyHours: 10,
    },
  });
  await prisma.department.update({
    where: { id: it.id },
    data: { hodFacultyId: hodItFaculty.id },
  });

  const facultySeeds = [
    { email: 'mentor.cse1@ycce.edu.in', name: 'Prof. Vikramaditya Patil', code: 'YCCE-CSE-101', deptId: cse.id, desig: 'Associate Professor', spec: 'Algorithms & DBMS', isMentor: true, cap: 18 },
    { email: 'mentor.cse2@ycce.edu.in', name: 'Prof. Sneha Gokhale', code: 'YCCE-CSE-102', deptId: cse.id, desig: 'Assistant Professor', spec: 'Operating Systems & Networks', isMentor: true, cap: 18 },
    { email: 'faculty.cse3@ycce.edu.in', name: 'Prof. Rohan Choudhary', code: 'YCCE-CSE-103', deptId: cse.id, desig: 'Assistant Professor', spec: 'Software Engineering & ML', isMentor: false, cap: 18 },
    { email: 'mentor.it1@ycce.edu.in', name: 'Prof. Meera Deshpande', code: 'YCCE-IT-101', deptId: it.id, desig: 'Associate Professor', spec: 'Web Technologies & Security', isMentor: true, cap: 18 },
    { email: 'faculty.it2@ycce.edu.in', name: 'Prof. Nikhil Sawant', code: 'YCCE-IT-102', deptId: it.id, desig: 'Assistant Professor', spec: 'Data Mining & Cloud', isMentor: false, cap: 18 },
    { email: 'mentor.ece1@ycce.edu.in', name: 'Prof. Anjali Tiwari', code: 'YCCE-ECE-101', deptId: ece.id, desig: 'Associate Professor', spec: 'VLSI & Embedded Systems', isMentor: true, cap: 18 },
    { email: 'faculty.ece2@ycce.edu.in', name: 'Prof. Karan Malhotra', code: 'YCCE-ECE-102', deptId: ece.id, desig: 'Assistant Professor', spec: 'Signal Processing & IoT', isMentor: false, cap: 18 },
  ];

  const createdFaculty: Array<Awaited<ReturnType<typeof prisma.faculty.create>> & { isMentor: boolean }> = [];
  for (const f of facultySeeds) {
    const u = await prisma.user.create({
      data: {
        email: f.email,
        passwordHash: hashFaculty,
        fullName: f.name,
        roleType: 'FACULTY',
        roleId: roleMap.get('FACULTY')!,
      },
    });
    const fac = await prisma.faculty.create({
      data: {
        userId: u.id,
        employeeCode: f.code,
        departmentId: f.deptId,
        designation: f.desig,
        specialization: f.spec,
        maxWeeklyHours: 18,
      },
    });
    if (f.isMentor) {
      await prisma.mentor.create({
        data: {
          facultyId: fac.id,
          isAccepting: true,
          maxCapacity: f.cap,
        },
      });
    }
    createdFaculty.push({ ...fac, isMentor: f.isMentor });
  }

  // 6. Subjects
  const cseSubjects = await Promise.all([
    prisma.subject.create({
      data: {
        code: 'CS2301',
        name: 'Design & Analysis of Algorithms',
        departmentId: cse.id,
        semesterNumber: 5,
        credits: 4,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[0].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'CS2302',
        name: 'Operating Systems',
        departmentId: cse.id,
        semesterNumber: 5,
        credits: 4,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[1].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'CS2303',
        name: 'Database Management Systems',
        departmentId: cse.id,
        semesterNumber: 5,
        credits: 3,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[2].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'CS2304L',
        name: 'Algorithms & DBMS Lab',
        departmentId: cse.id,
        semesterNumber: 5,
        credits: 2,
        hoursPerWeek: 2,
        isLab: true,
        faculty: { connect: [{ id: createdFaculty[0].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'CS2399R',
        name: 'Data Structures Backlog Remedial',
        departmentId: cse.id,
        semesterNumber: 5,
        credits: 1,
        hoursPerWeek: 1,
        isLab: false,
        isBacklogRemedial: true,
        faculty: { connect: [{ id: createdFaculty[2].id }] },
      },
    }),
  ]);

  const itSubjects = await Promise.all([
    prisma.subject.create({
      data: {
        code: 'IT2301',
        name: 'Full-Stack Web Engineering',
        departmentId: it.id,
        semesterNumber: 5,
        credits: 4,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[3].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'IT2302',
        name: 'Cloud & DevOps Systems',
        departmentId: it.id,
        semesterNumber: 5,
        credits: 3,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[4].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'IT2303L',
        name: 'Cloud & Web Lab',
        departmentId: it.id,
        semesterNumber: 5,
        credits: 2,
        hoursPerWeek: 2,
        isLab: true,
        faculty: { connect: [{ id: createdFaculty[3].id }] },
      },
    }),
  ]);

  const eceSubjects = await Promise.all([
    prisma.subject.create({
      data: {
        code: 'EC2201',
        name: 'Microcontrollers & Embedded Systems',
        departmentId: ece.id,
        semesterNumber: 3,
        credits: 4,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[5].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'EC2202',
        name: 'Digital Signal Processing',
        departmentId: ece.id,
        semesterNumber: 3,
        credits: 3,
        hoursPerWeek: 3,
        isLab: false,
        faculty: { connect: [{ id: createdFaculty[6].id }] },
      },
    }),
    prisma.subject.create({
      data: {
        code: 'EC2203L',
        name: 'Embedded IoT Lab',
        departmentId: ece.id,
        semesterNumber: 3,
        credits: 2,
        hoursPerWeek: 2,
        isLab: true,
        faculty: { connect: [{ id: createdFaculty[5].id }] },
      },
    }),
  ]);

  // 7. Synthetic Students with deterministic ground-truth risk profiles
  interface StudentSeed {
    email: string;
    name: string;
    roll: string;
    deptId: string;
    sem: number;
    attPct: number;
    internalOutOf40: number;
    prevSgpa: number;
    currSgpa: number;
    cgpa: number;
    backlogs: number;
    truth: RiskLevel;
    internReady: number;
    placeReady: number;
    coCredits: number;
  }

  const studentSeeds: StudentSeed[] = [
    // CSE Students (12)
    { email: 'student@ycce.edu.in', name: 'Aarav Kulkarni', roll: '24070101', deptId: cse.id, sem: 5, attPct: 91, internalOutOf40: 34, prevSgpa: 8.6, currSgpa: 8.9, cgpa: 8.75, backlogs: 0, truth: 'LOW', internReady: 88, placeReady: 84, coCredits: 12 },
    { email: 'student2@ycce.edu.in', name: 'Priya Sharma', roll: '24070102', deptId: cse.id, sem: 5, attPct: 86, internalOutOf40: 31, prevSgpa: 8.1, currSgpa: 8.3, cgpa: 8.2, backlogs: 0, truth: 'LOW', internReady: 82, placeReady: 79, coCredits: 10 },
    { email: 'student3@ycce.edu.in', name: 'Omkar Joshi', roll: '24070103', deptId: cse.id, sem: 5, attPct: 62, internalOutOf40: 13, prevSgpa: 6.4, currSgpa: 5.5, cgpa: 5.7, backlogs: 3, truth: 'HIGH', internReady: 35, placeReady: 30, coCredits: 2 },
    { email: 'student4@ycce.edu.in', name: 'Neha Verma', roll: '24070104', deptId: cse.id, sem: 5, attPct: 78, internalOutOf40: 20, prevSgpa: 7.2, currSgpa: 6.5, cgpa: 6.6, backlogs: 1, truth: 'MEDIUM', internReady: 58, placeReady: 52, coCredits: 6 },
    { email: 'student5@ycce.edu.in', name: 'Riya Deshmukh', roll: '24070105', deptId: cse.id, sem: 5, attPct: 94, internalOutOf40: 36, prevSgpa: 9.1, currSgpa: 9.3, cgpa: 9.2, backlogs: 0, truth: 'LOW', internReady: 93, placeReady: 90, coCredits: 15 },
    { email: 'student6@ycce.edu.in', name: 'Siddharth Nair', roll: '24070106', deptId: cse.id, sem: 5, attPct: 66, internalOutOf40: 15, prevSgpa: 6.8, currSgpa: 5.7, cgpa: 5.9, backlogs: 2, truth: 'HIGH', internReady: 40, placeReady: 34, coCredits: 3 },
    { email: 'student7@ycce.edu.in', name: 'Tanvi Bhosale', roll: '24070107', deptId: cse.id, sem: 5, attPct: 79, internalOutOf40: 19, prevSgpa: 7.1, currSgpa: 6.6, cgpa: 6.7, backlogs: 1, truth: 'MEDIUM', internReady: 60, placeReady: 55, coCredits: 5 },
    { email: 'student8@ycce.edu.in', name: 'Kunal Agrawal', roll: '24070108', deptId: cse.id, sem: 5, attPct: 89, internalOutOf40: 32, prevSgpa: 8.2, currSgpa: 8.4, cgpa: 8.3, backlogs: 0, truth: 'LOW', internReady: 80, placeReady: 76, coCredits: 9 },
    { email: 'student9@ycce.edu.in', name: 'Ananya Mishra', roll: '24070109', deptId: cse.id, sem: 5, attPct: 69, internalOutOf40: 14, prevSgpa: 6.3, currSgpa: 5.6, cgpa: 5.8, backlogs: 2, truth: 'HIGH', internReady: 38, placeReady: 32, coCredits: 3 },
    { email: 'student10@ycce.edu.in', name: 'Yashwant Rao', roll: '24070110', deptId: cse.id, sem: 5, attPct: 85, internalOutOf40: 30, prevSgpa: 7.8, currSgpa: 8.0, cgpa: 7.9, backlogs: 0, truth: 'LOW', internReady: 75, placeReady: 72, coCredits: 8 },
    { email: 'student11@ycce.edu.in', name: 'Ishita Pawar', roll: '24070111', deptId: cse.id, sem: 5, attPct: 77, internalOutOf40: 20, prevSgpa: 7.0, currSgpa: 6.4, cgpa: 6.5, backlogs: 1, truth: 'MEDIUM', internReady: 54, placeReady: 49, coCredits: 6 },
    { email: 'student12@ycce.edu.in', name: 'Harshvardhan Kale', roll: '24070112', deptId: cse.id, sem: 5, attPct: 92, internalOutOf40: 35, prevSgpa: 8.7, currSgpa: 8.9, cgpa: 8.8, backlogs: 0, truth: 'LOW', internReady: 86, placeReady: 82, coCredits: 11 },

    // IT Students (6)
    { email: 'student13@ycce.edu.in', name: 'Devika Chavan', roll: '24080101', deptId: it.id, sem: 5, attPct: 90, internalOutOf40: 33, prevSgpa: 8.4, currSgpa: 8.6, cgpa: 8.5, backlogs: 0, truth: 'LOW', internReady: 85, placeReady: 80, coCredits: 11 },
    { email: 'student14@ycce.edu.in', name: 'Pranav More', roll: '24080102', deptId: it.id, sem: 5, attPct: 64, internalOutOf40: 14, prevSgpa: 6.5, currSgpa: 5.6, cgpa: 5.75, backlogs: 2, truth: 'HIGH', internReady: 36, placeReady: 31, coCredits: 2 },
    { email: 'student15@ycce.edu.in', name: 'Sakshi Wagh', roll: '24080103', deptId: it.id, sem: 5, attPct: 78, internalOutOf40: 21, prevSgpa: 7.1, currSgpa: 6.6, cgpa: 6.65, backlogs: 1, truth: 'MEDIUM', internReady: 61, placeReady: 56, coCredits: 6 },
    { email: 'student16@ycce.edu.in', name: 'Aditya Shinde', roll: '24080104', deptId: it.id, sem: 5, attPct: 87, internalOutOf40: 31, prevSgpa: 8.0, currSgpa: 8.2, cgpa: 8.1, backlogs: 0, truth: 'LOW', internReady: 79, placeReady: 74, coCredits: 9 },
    { email: 'student17@ycce.edu.in', name: 'Mrunal Bansod', roll: '24080105', deptId: it.id, sem: 5, attPct: 61, internalOutOf40: 12, prevSgpa: 6.2, currSgpa: 5.4, cgpa: 5.5, backlogs: 3, truth: 'HIGH', internReady: 33, placeReady: 28, coCredits: 1 },
    { email: 'student18@ycce.edu.in', name: 'Varun Iyer', roll: '24080106', deptId: it.id, sem: 5, attPct: 88, internalOutOf40: 32, prevSgpa: 8.3, currSgpa: 8.5, cgpa: 8.4, backlogs: 0, truth: 'LOW', internReady: 84, placeReady: 81, coCredits: 10 },

    // ECE Students (6)
    { email: 'student19@ycce.edu.in', name: 'Shreya Naik', roll: '24090101', deptId: ece.id, sem: 3, attPct: 91, internalOutOf40: 34, prevSgpa: 8.5, currSgpa: 8.7, cgpa: 8.6, backlogs: 0, truth: 'LOW', internReady: 76, placeReady: 72, coCredits: 9 },
    { email: 'student20@ycce.edu.in', name: 'Tejas Gawande', roll: '24090102', deptId: ece.id, sem: 3, attPct: 65, internalOutOf40: 15, prevSgpa: 6.6, currSgpa: 5.8, cgpa: 5.9, backlogs: 2, truth: 'HIGH', internReady: 37, placeReady: 32, coCredits: 2 },
    { email: 'student21@ycce.edu.in', name: 'Gauri Phadke', roll: '24090103', deptId: ece.id, sem: 3, attPct: 79, internalOutOf40: 20, prevSgpa: 7.2, currSgpa: 6.6, cgpa: 6.7, backlogs: 1, truth: 'MEDIUM', internReady: 57, placeReady: 52, coCredits: 5 },
    { email: 'student22@ycce.edu.in', name: 'Nikhil Bodkhe', roll: '24090104', deptId: ece.id, sem: 3, attPct: 86, internalOutOf40: 30, prevSgpa: 7.9, currSgpa: 8.1, cgpa: 8.0, backlogs: 0, truth: 'LOW', internReady: 74, placeReady: 70, coCredits: 8 },
    { email: 'student23@ycce.edu.in', name: 'Pooja Ingole', roll: '24090105', deptId: ece.id, sem: 3, attPct: 88, internalOutOf40: 31, prevSgpa: 8.1, currSgpa: 8.3, cgpa: 8.2, backlogs: 0, truth: 'LOW', internReady: 78, placeReady: 75, coCredits: 9 },
    { email: 'student24@ycce.edu.in', name: 'Atharva Raut', roll: '24090106', deptId: ece.id, sem: 3, attPct: 68, internalOutOf40: 14, prevSgpa: 6.4, currSgpa: 5.7, cgpa: 5.85, backlogs: 2, truth: 'HIGH', internReady: 35, placeReady: 30, coCredits: 2 },
  ];

  const createdStudents: Awaited<ReturnType<typeof prisma.student.create>>[] = [];

  for (let i = 0; i < studentSeeds.length; i++) {
    const s = studentSeeds[i];
    const u = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: hashStudent,
        fullName: s.name,
        roleType: 'STUDENT',
        roleId: roleMap.get('STUDENT')!,
      },
    });

    const student = await prisma.student.create({
      data: {
        userId: u.id,
        rollNumber: s.roll,
        prn: `YCCE2024${s.roll}`,
        departmentId: s.deptId,
        currentSemester: s.sem,
        section: 'A',
        batchYear: s.sem === 5 ? 2024 : 2025,
        cgpa: s.cgpa,
        attendancePct: s.attPct,
        activeBacklogs: s.backlogs,
        coCurricularCredits: s.coCredits,
        internshipReadyPct: s.internReady,
        placementReadyPct: s.placeReady,
        seededRiskGroundTruth: s.truth,
        phone: `98000${String(10000 + i)}`,
        guardianPhone: `97000${String(10000 + i)}`,
      },
    });
    createdStudents.push(student);

    // Academic records (2 semesters for CGPA delta computation)
    await prisma.academicRecord.createMany({
      data: [
        {
          studentId: student.id,
          semesterId: prevSem.id,
          semesterNumber: s.sem - 1,
          sgpa: s.prevSgpa,
          cgpa: Number(((s.prevSgpa + s.cgpa) / 2).toFixed(2)),
          creditsEarned: 22,
          backlogsCount: s.backlogs > 0 ? s.backlogs - 1 : 0,
        },
        {
          studentId: student.id,
          semesterId: activeSem.id,
          semesterNumber: s.sem,
          sgpa: s.currSgpa,
          cgpa: s.cgpa,
          creditsEarned: 24 - s.backlogs * 3,
          backlogsCount: s.backlogs,
        },
      ],
    });

    const deptSubjects =
      s.deptId === cse.id
        ? cseSubjects.slice(0, 4)
        : s.deptId === it.id
          ? itSubjects
          : eceSubjects;

    for (const subj of deptSubjects) {
      const classesHeld = 40;
      const classesAttended = Math.round((s.attPct / 100) * classesHeld);
      await prisma.attendance.create({
        data: {
          studentId: student.id,
          subjectId: subj.id,
          semesterId: activeSem.id,
          classesHeld,
          classesAttended,
          percentage: Number(((classesAttended / classesHeld) * 100).toFixed(2)),
        },
      });

      const mse1 = Math.round((s.internalOutOf40 / 40) * 15);
      const mse2 = Math.round((s.internalOutOf40 / 40) * 15);
      const ta = Math.max(0, s.internalOutOf40 - mse1 - mse2);
      const internalTotal = mse1 + mse2 + ta;
      await prisma.marks.create({
        data: {
          studentId: student.id,
          subjectId: subj.id,
          semesterId: activeSem.id,
          mse1,
          mse2,
          teacherAssess: ta,
          internalTotal,
          endSemMarks: Math.round((s.internalOutOf40 / 40) * 55),
          totalMarks: internalTotal + Math.round((s.internalOutOf40 / 40) * 55),
          isBacklog: s.backlogs > 0 && internalTotal < 16,
        },
      });
    }
  }

  // 8. Run Deterministic Engines: Mentor Allocation, Risk Detection, Timetable Generation
  const allocResult = await runAutoMentorAllocation({ performedBy: adminUser.id });
  console.log(`Mentor allocation completed: ${allocResult.allocatedCount} assigned`);

  const riskResults = await recalculateAllRisks();
  console.log(`Risk detection evaluated ${riskResults.length} students`);

  // Seed one MSE-1 assessment slot for CSE Sem 5 on SAT slot 1 so scheduler avoids it cleanly
  await prisma.assessmentSlot.create({
    data: {
      semesterId: activeSem.id,
      departmentId: cse.id,
      semesterNumber: 5,
      section: 'A',
      subjectId: cseSubjects[0].id,
      facultyId: createdFaculty[0].id,
      classroomId: rooms[2].id,
      title: 'MSE-1 Practice Assessment',
      dayOfWeek: 'SAT',
      slotNumber: 1,
    },
  });

  const ttCse = await generateTimetableForCohort({
    semesterId: activeSem.id,
    departmentId: cse.id,
    semesterNumber: 5,
    section: 'A',
    cohortSize: 60,
    performedBy: adminUser.id,
  });
  const ttIt = await generateTimetableForCohort({
    semesterId: activeSem.id,
    departmentId: it.id,
    semesterNumber: 5,
    section: 'A',
    cohortSize: 60,
    performedBy: adminUser.id,
  });
  const ttEce = await generateTimetableForCohort({
    semesterId: activeSem.id,
    departmentId: ece.id,
    semesterNumber: 3,
    section: 'A',
    cohortSize: 60,
    performedBy: adminUser.id,
  });
  console.log(
    `Timetables generated -> CSE: ${ttCse.slots.length}, IT: ${ttIt.slots.length}, ECE: ${ttEce.slots.length}`
  );

  // 9. Rich Student Development & Governance data for primary demo student & peers
  const primaryStudent = createdStudents[0];
  const highRiskStudent = createdStudents[2]; // Omkar Joshi

  await prisma.skill.createMany({
    data: [
      { studentId: primaryStudent.id, name: 'TypeScript & Next.js', category: 'PROGRAMMING', proficiency: 88, verified: true },
      { studentId: primaryStudent.id, name: 'PostgreSQL & Prisma', category: 'PROGRAMMING', proficiency: 84, verified: true },
      { studentId: primaryStudent.id, name: 'AWS Cloud Foundations', category: 'CLOUD', proficiency: 76, verified: true },
      { studentId: primaryStudent.id, name: 'System Design', category: 'CORE', proficiency: 72, verified: false },
    ],
  });

  await prisma.certification.createMany({
    data: [
      { studentId: primaryStudent.id, title: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services', issueDate: new Date('2026-03-14'), credentialId: 'AWS-CCP-99210', credits: 3 },
      { studentId: primaryStudent.id, title: 'NPTEL Design & Analysis of Algorithms (Elite Gold)', issuer: 'IIT Madras / NPTEL', issueDate: new Date('2026-04-20'), credentialId: 'NPTEL-26-4410', credits: 2 },
    ],
  });

  await prisma.project.createMany({
    data: [
      {
        studentId: primaryStudent.id,
        title: 'YCCE Smart Campus ERP & Disruption Engine',
        description: 'Constraint-based campus timetable recovery & student mentorship platform.',
        techStack: ['Next.js', 'Express', 'PostgreSQL', 'Prisma', 'Socket.IO'],
        repoUrl: 'https://github.com/ycce-demo/smart-campus-erp',
        status: 'COMPLETED',
      },
      {
        studentId: primaryStudent.id,
        title: 'Edge IoT Campus Energy Monitor',
        description: 'Real-time classroom power telemetry dashboard with anomaly alerts.',
        techStack: ['Python', 'MQTT', 'React', 'TimescaleDB'],
        status: 'IN_PROGRESS',
      },
    ],
  });

  await prisma.hackathon.createMany({
    data: [
      {
        studentId: primaryStudent.id,
        eventName: 'YCCE Hackumbh 2026 National Hackathon',
        organizer: 'YCCE Nagpur',
        role: 'Team Lead & Full-Stack Architect',
        achievement: 'FINALIST',
        eventDate: new Date('2026-12-18'),
        projectName: 'YCCE Smart Campus ERP',
      },
      {
        studentId: createdStudents[4].id,
        eventName: 'Smart India Hackathon 2026',
        organizer: 'Ministry of Education',
        role: 'Backend & ML Engineer',
        achievement: 'WINNER',
        eventDate: new Date('2026-09-12'),
        projectName: 'AgriSense Satellite Advisory',
      },
    ],
  });

  await prisma.clubActivity.createMany({
    data: [
      { studentId: primaryStudent.id, clubName: 'ACM YCCE Student Chapter', role: 'Technical Secretary', hoursSpent: 48, credits: 3, activityDate: new Date('2026-08-10') },
      { studentId: primaryStudent.id, clubName: 'NSS YCCE Unit', role: 'Volunteer', hoursSpent: 30, credits: 2, activityDate: new Date('2026-09-22') },
    ],
  });

  await prisma.growthPlan.create({
    data: {
      studentId: primaryStudent.id,
      semesterId: activeSem.id,
      targetCgpa: 9.0,
      targetSkills: ['Distributed Systems', 'Kubernetes', 'DSA 300+ Problems'],
      internshipGoal: 'Summer 2027 SDE Intern at Product MNC',
      progressPct: 78,
      notes: 'Completed 220 LeetCode problems and AWS certification.',
    },
  });

  await prisma.achievement.create({
    data: {
      studentId: primaryStudent.id,
      title: 'Dean’s Merit List 2025-26',
      category: 'ACADEMIC',
      description: 'Top 5% academic standing in CSE department',
      awardedDate: new Date('2026-06-15'),
    },
  });

  // Mentor Meetings & Action Plans
  const primaryAssignment = await prisma.mentorAssignment.findFirst({
    where: { studentId: primaryStudent.id, isActive: true },
  });
  const highRiskAssignment = await prisma.mentorAssignment.findFirst({
    where: { studentId: highRiskStudent.id, isActive: true },
  });

  if (primaryAssignment) {
    await prisma.mentorMeeting.create({
      data: {
        mentorId: primaryAssignment.mentorId,
        studentId: primaryStudent.id,
        scheduledAt: new Date('2026-10-10T11:00:00Z'),
        status: 'COMPLETED',
        mode: 'IN_PERSON',
        agenda: 'Mid-semester placement readiness & internship roadmap',
        discussionLog: 'Reviewed AWS certification and hackathon architecture.',
        outcomeSummary: 'Target product-based internship interviews in Jan 2027.',
      },
    });
    await prisma.actionPlan.create({
      data: {
        mentorId: primaryAssignment.mentorId,
        studentId: primaryStudent.id,
        title: 'Complete System Design Mock Interviews',
        description: 'Attend 2 peer mock interviews and submit architecture notes.',
        category: 'PLACEMENT',
        dueDate: new Date('2026-12-30'),
        status: 'IN_PROGRESS',
        followUpNotes: '1 of 2 mocks completed.',
      },
    });
  }

  if (highRiskAssignment) {
    await prisma.mentorMeeting.create({
      data: {
        mentorId: highRiskAssignment.mentorId,
        studentId: highRiskStudent.id,
        scheduledAt: new Date('2026-12-20T10:30:00Z'),
        status: 'SCHEDULED',
        mode: 'IN_PERSON',
        agenda: 'Critical attendance recovery & backlog remedial plan',
        escalatedToHod: true,
      },
    });
    await prisma.actionPlan.create({
      data: {
        mentorId: highRiskAssignment.mentorId,
        studentId: highRiskStudent.id,
        title: 'Mandatory Remedial Attendance & Weekly Check-in',
        description: 'Attend CS2399R remedial classes and achieve >85% attendance over next 4 weeks.',
        category: 'ATTENDANCE',
        dueDate: new Date('2027-01-10'),
        status: 'ESCALATED',
        escalatedToHod: true,
        escalationNote: '3 active backlogs and 62% attendance — escalated for HOD parent-counselling.',
      },
    });

    await prisma.riskAlert.updateMany({
      where: { studentId: highRiskStudent.id },
      data: {
        status: 'ESCALATED_HOD',
        escalatedToHod: true,
        interventionNote: 'Counseling scheduled; escalated to HOD CSE for academic probation plan.',
      },
    });
  }

  // Campus Services & Governance
  await prisma.leaveRequest.createMany({
    data: [
      {
        requestCode: 'REQ-2026-1001',
        studentId: primaryStudent.id,
        type: 'BONAFIDE',
        title: 'Bonafide Certificate for Hackathon Travel Grant',
        reason: 'Required for YCCE Hackumbh 2026 institutional reimbursement.',
        status: 'APPROVED',
        reviewerNote: 'Verified active enrollment in Sem 5 CSE.',
        reviewedBy: adminUser.id,
      },
      {
        requestCode: 'REQ-2026-1002',
        studentId: primaryStudent.id,
        type: 'NOC',
        title: 'Internship NOC — Persistent Systems Winter Externship',
        reason: 'Need NOC for 6-week winter industry externship.',
        fromDate: new Date('2026-12-22'),
        toDate: new Date('2027-01-31'),
        status: 'IN_REVIEW',
      },
      {
        requestCode: 'REQ-2026-1003',
        studentId: highRiskStudent.id,
        type: 'MEDICAL_LEAVE',
        title: 'Medical Leave for Viral Fever Recovery',
        reason: 'Hospitalized for 4 days; medical certificate attached.',
        fromDate: new Date('2026-11-12'),
        toDate: new Date('2026-11-16'),
        documentRef: 'MED-CERT-NGP-4412.pdf',
        status: 'PENDING',
      },
    ],
  });

  await prisma.grievance.createMany({
    data: [
      {
        ticketNumber: 'GRV-2026-001',
        studentId: primaryStudent.id,
        category: 'INFRASTRUCTURE',
        subject: 'CSE-LAB1 Projector Calibration Needed',
        description: 'Projector display in CSE-LAB1 flickers during afternoon practicals.',
        priority: 'MEDIUM',
        status: 'ASSIGNED',
        assignedToId: createdFaculty[0].id,
        slaDeadline: new Date(Date.now() + 48 * 3600 * 1000),
      },
      {
        ticketNumber: 'GRV-2026-002',
        studentId: createdStudents[3].id,
        category: 'EXAM',
        subject: 'MSE-1 Re-evaluation Request for CS2302',
        description: 'Question 3b marks totaling discrepancy in Operating Systems MSE-1.',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        assignedToId: hodCseFaculty.id,
        slaDeadline: new Date(Date.now() + 24 * 3600 * 1000),
      },
    ],
  });

  await prisma.announcement.createMany({
    data: [
      {
        title: 'YCCE Hackumbh 2026 Innovation Showcase & Academic Credits',
        content: 'Finalist teams receive 3 co-curricular credits under Autonomous NEP 2020 policy.',
        authorId: adminUser.id,
        isPinned: true,
      },
      {
        title: 'CSE Semester 5 Mentor-Mentee Review Window Open',
        content: 'All mentors must complete MSE-2 post-result review logs by Friday.',
        targetRole: 'FACULTY',
        departmentId: cse.id,
        authorId: hodCseUser.id,
        isPinned: false,
      },
    ],
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
