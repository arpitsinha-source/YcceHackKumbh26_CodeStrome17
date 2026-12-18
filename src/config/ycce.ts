export const YCCE_INFO = {
  shortName: 'YCCE',
  fullName: 'Yeshwantrao Chavan College of Engineering',
  trust: 'Nagar Yuwak Shikshan Sanstha (NYSS)',
  city: 'Nagpur',
  state: 'Maharashtra, India',
  address: 'Hingna Road, Wanadongri, Nagpur – 441110, Maharashtra, India',
  established: 1984,
  affiliation: 'Autonomous Institution affiliated to Rashtrasant Tukadoji Maharaj Nagpur University (RTMNU)',
  website: 'https://www.ycce.edu',
  phones: ['+91-7104-295083', '+91-7104-295085'],
  admissionHelpline: '+91-9225023456',
  emails: {
    principal: 'principal@ycce.edu',
    registrar: 'registrar@ycce.edu',
    tpo: 'tpo@ycce.edu',
  },
  campusVideoUrl: 'https://youtu.be/dWSctQQX-fA',
  campusVideoId: 'dWSctQQX-fA',
  operatingHours: {
    start: '09:00',
    end: '17:00',
    lunchStart: '13:00',
    lunchEnd: '14:00',
    slotMinutes: 60,
  },
} as const;

export interface YcceBranchInfo {
  code: string;
  name: string;
  departmentCode: string;
  programLevel: 'B.Tech' | 'M.Tech' | 'MBA';
  durationYears: number;
  summary: string;
  buildingId: string;
  accent: string;
}

export const YCCE_BRANCHES: YcceBranchInfo[] = [
  {
    code: 'CT',
    name: 'Computer Technology',
    departmentCode: 'CT',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Core computing, operating systems, computer architecture, software systems and applied engineering.',
    buildingId: 'ct-it-block',
    accent: '#2563EB',
  },
  {
    code: 'CSE',
    name: 'Computer Science & Engineering',
    departmentCode: 'CSE',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Algorithms, distributed systems, cloud engineering, databases and intelligent software.',
    buildingId: 'computing-block',
    accent: '#1D4ED8',
  },
  {
    code: 'IT',
    name: 'Information Technology',
    departmentCode: 'IT',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Web & mobile systems, information security, networking, enterprise software and data management.',
    buildingId: 'ct-it-block',
    accent: '#0284C7',
  },
  {
    code: 'AIDS',
    name: 'Artificial Intelligence & Data Science',
    departmentCode: 'AIDS',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Statistical learning, deep neural networks, data pipelines, visualization and applied AI systems.',
    buildingId: 'computing-block',
    accent: '#0EA5E9',
  },
  {
    code: 'CSE-AIML',
    name: 'Computer Science & Engineering (AI & ML)',
    departmentCode: 'CSE',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Specialized CSE track focused on machine learning models, reasoning systems and MLOps.',
    buildingId: 'computing-block',
    accent: '#4F46E5',
  },
  {
    code: 'CSE-IOT',
    name: 'Computer Science & Engineering (IoT)',
    departmentCode: 'CSE',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Embedded computing, sensor networks, edge telemetry and connected cyber-physical platforms.',
    buildingId: 'computing-block',
    accent: '#0891B2',
  },
  {
    code: 'CSD',
    name: 'Computer Science & Design',
    departmentCode: 'CSE',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Human-computer interaction, interactive media, product design and modern frontend engineering.',
    buildingId: 'computing-block',
    accent: '#7C3AED',
  },
  {
    code: 'ETC',
    name: 'Electronics & Telecommunication Engineering',
    departmentCode: 'ETC',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Signal processing, wireless communications, RF systems and embedded electronics.',
    buildingId: 'electronics-block',
    accent: '#059669',
  },
  {
    code: 'EE-EL',
    name: 'Electronics Engineering',
    departmentCode: 'EE-EL',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Analog & digital circuit design, instrumentation, microcontrollers and control electronics.',
    buildingId: 'electronics-block',
    accent: '#0D9488',
  },
  {
    code: 'VLSI',
    name: 'Electronics Engineering (VLSI Design & Technology)',
    departmentCode: 'EE-EL',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Integrated circuit design, HDL verification, semiconductor devices and chip architecture.',
    buildingId: 'electronics-block',
    accent: '#10B981',
  },
  {
    code: 'EL',
    name: 'Electrical Engineering (Electronics & Power)',
    departmentCode: 'EL',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Power systems, electrical machines, smart grids, power electronics and renewable energy.',
    buildingId: 'electrical-block',
    accent: '#D97706',
  },
  {
    code: 'ME',
    name: 'Mechanical Engineering',
    departmentCode: 'ME',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Thermodynamics, CAD/CAM, robotics, materials engineering and manufacturing processes.',
    buildingId: 'mechanical-block',
    accent: '#EA580C',
  },
  {
    code: 'CE',
    name: 'Civil Engineering',
    departmentCode: 'CE',
    programLevel: 'B.Tech',
    durationYears: 4,
    summary: 'Structural engineering, surveying, geotechnical analysis, transportation and sustainability.',
    buildingId: 'civil-block',
    accent: '#B45309',
  },
  {
    code: 'MBA',
    name: 'Master of Business Administration',
    departmentCode: 'MBA',
    programLevel: 'MBA',
    durationYears: 2,
    summary: 'Postgraduate management education covering analytics, finance, operations and leadership.',
    buildingId: 'admin-block',
    accent: '#334155',
  },
];

export type CampusLocationCategory =
  | 'admin'
  | 'academic'
  | 'lab'
  | 'library'
  | 'canteen'
  | 'auditorium'
  | 'parking'
  | 'sports';

export interface CampusBuilding3D {
  id: string;
  name: string;
  shortLabel: string;
  category: CampusLocationCategory;
  description: string;
  rooms: string[];
  position: [number, number, number]; // x, y (base=0), z
  size: [number, number, number]; // w, h, d
  color: string;
  accentColor: string;
  floors: number;
  isIllustrative: true;
}

/**
 * NOTE: These 3D coordinates and massing dimensions are ILLUSTRATIVE schematic
 * representations built for interactive campus navigation and room location.
 * They are NOT surveyed architectural BIM models of YCCE Nagpur.
 */
export const CAMPUS_BUILDINGS_3D: CampusBuilding3D[] = [
  {
    id: 'admin-block',
    name: 'Main Administrative Block',
    shortLabel: 'Admin & MBA',
    category: 'admin',
    description: 'Principal office, Registrar, Examination Cell, Admissions counter and MBA classrooms (illustrative layout).',
    rooms: ['ADMIN-01', 'REG-102', 'EXAM-CELL', 'MBA-201'],
    position: [0, 0, -20],
    size: [20, 7.5, 8],
    color: '#F1F5F9',
    accentColor: '#0F2942',
    floors: 3,
    isIllustrative: true,
  },
  {
    id: 'library',
    name: 'Central Library & Digital Resource Centre',
    shortLabel: 'Library',
    category: 'library',
    description: 'Quiet study halls, reference stacks, digital journal terminals and reading zones (illustrative layout).',
    rooms: ['LIB-MAIN', 'LIB-REF', 'DIG-ZONE-1'],
    position: [0, 0, 0],
    size: [14, 6.2, 10],
    color: '#EFF6FF',
    accentColor: '#2563EB',
    floors: 2,
    isIllustrative: true,
  },
  {
    id: 'ct-it-block',
    name: 'CT & IT Academic Block',
    shortLabel: 'CT & IT Block',
    category: 'academic',
    description: 'Lecture halls and software engineering laboratories for Computer Technology and Information Technology.',
    rooms: ['CT-201', 'CT-202', 'CT-LAB-1', 'IT-301', 'IT-LAB-2'],
    position: [-20, 0, -6],
    size: [11, 9.5, 13],
    color: '#E0F2FE',
    accentColor: '#1D4ED8',
    floors: 4,
    isIllustrative: true,
  },
  {
    id: 'computing-block',
    name: 'Computing & AI Block',
    shortLabel: 'CSE & AI Block',
    category: 'lab',
    description: 'Spaces for CSE, AI & Data Science, AI & ML, IoT and Computer Science & Design labs.',
    rooms: ['CSE-301', 'AI-LAB-2', 'IOT-LAB-1', 'CSD-STUDIO'],
    position: [-19, 0, 13],
    size: [12, 8.8, 12],
    color: '#EEF2FF',
    accentColor: '#4F46E5',
    floors: 4,
    isIllustrative: true,
  },
  {
    id: 'electronics-block',
    name: 'Electronics & Telecom Block',
    shortLabel: 'ETC & VLSI',
    category: 'academic',
    description: 'Electronics Engineering, ETC and VLSI Design laboratories and seminar halls.',
    rooms: ['ETC-104', 'ETC-LAB-2', 'VLSI-LAB-1', 'EE-203'],
    position: [20, 0, -6],
    size: [11, 8.5, 12],
    color: '#ECFDF5',
    accentColor: '#059669',
    floors: 3,
    isIllustrative: true,
  },
  {
    id: 'electrical-block',
    name: 'Electrical Engineering Wing',
    shortLabel: 'Electrical',
    category: 'lab',
    description: 'Machines lab, power systems, smart grid testbeds and lecture rooms.',
    rooms: ['EL-101', 'EL-MACH-LAB', 'EL-PWR-LAB'],
    position: [20, 0, 10],
    size: [11, 6.8, 9],
    color: '#FFFBEB',
    accentColor: '#D97706',
    floors: 2,
    isIllustrative: true,
  },
  {
    id: 'mechanical-block',
    name: 'Mechanical Engineering & Workshop',
    shortLabel: 'Mechanical',
    category: 'lab',
    description: 'CAD/CAM centre, thermal engineering lab, foundry and central manufacturing workshop.',
    rooms: ['ME-WS-1', 'ME-CAD-LAB', 'ME-201'],
    position: [20, 0, 24],
    size: [13, 6, 10],
    color: '#FFF7ED',
    accentColor: '#EA580C',
    floors: 2,
    isIllustrative: true,
  },
  {
    id: 'civil-block',
    name: 'Civil Engineering Block',
    shortLabel: 'Civil Engg.',
    category: 'academic',
    description: 'Structural testing, surveying equipment room, geotechnical and environmental labs.',
    rooms: ['CE-LAB-1', 'CE-STR-LAB', 'CE-204'],
    position: [-2, 0, 26],
    size: [13, 6.4, 8],
    color: '#FEF3C7',
    accentColor: '#B45309',
    floors: 2,
    isIllustrative: true,
  },
  {
    id: 'auditorium',
    name: 'Campus Auditorium',
    shortLabel: 'Auditorium',
    category: 'auditorium',
    description: 'Main venue for convocations, technical symposiums, hackathons and cultural programs.',
    rooms: ['AUD-MAIN', 'AUD-STAGE', 'SEMINAR-A'],
    position: [0, 0, 14],
    size: [13, 7, 10],
    color: '#F8FAFC',
    accentColor: '#0EA5E9',
    floors: 2,
    isIllustrative: true,
  },
  {
    id: 'canteen',
    name: 'Student Canteen & Food Court',
    shortLabel: 'Canteen',
    category: 'canteen',
    description: 'Campus dining hall, refreshment kiosks and shaded outdoor seating courtyard.',
    rooms: ['CANT-01', 'CAFE-TERRACE'],
    position: [-18, 0, 28],
    size: [9, 3.6, 8],
    color: '#FFF1F2',
    accentColor: '#E11D48',
    floors: 1,
    isIllustrative: true,
  },
  {
    id: 'parking',
    name: 'Main Student & Visitor Parking',
    shortLabel: 'Parking',
    category: 'parking',
    description: 'Dedicated two-wheeler and four-wheeler parking near the campus entrance gate.',
    rooms: ['PARK-N', 'PARK-EV'],
    position: [16, 0, -24],
    size: [16, 0.5, 9],
    color: '#E2E8F0',
    accentColor: '#475569',
    floors: 1,
    isIllustrative: true,
  },
];

export const DAYS_OF_WEEK = [
  { id: 1, short: 'Mon', label: 'Monday' },
  { id: 2, short: 'Tue', label: 'Tuesday' },
  { id: 3, short: 'Wed', label: 'Wednesday' },
  { id: 4, short: 'Thu', label: 'Thursday' },
  { id: 5, short: 'Fri', label: 'Friday' },
  { id: 6, short: 'Sat', label: 'Saturday' },
] as const;

export const TIMETABLE_SLOTS = [
  { start: '09:00', end: '10:00', label: '09:00 – 10:00', isLunch: false },
  { start: '10:00', end: '11:00', label: '10:00 – 11:00', isLunch: false },
  { start: '11:00', end: '12:00', label: '11:00 – 12:00', isLunch: false },
  { start: '12:00', end: '13:00', label: '12:00 – 13:00', isLunch: false },
  { start: '13:00', end: '14:00', label: '13:00 – 14:00 (Lunch Break)', isLunch: true },
  { start: '14:00', end: '15:00', label: '14:00 – 15:00', isLunch: false },
  { start: '15:00', end: '16:00', label: '15:00 – 16:00', isLunch: false },
  { start: '16:00', end: '17:00', label: '16:00 – 17:00', isLunch: false },
] as const;

export const ROLE_LABELS: Record<string, string> = {
  student: 'Student',
  parent: 'Parent / Guardian',
  faculty: 'Faculty',
  hod: 'Head of Department',
  department_admin: 'Department Admin',
  super_admin: 'Super Admin',
};
