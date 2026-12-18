Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <jwt_token>`

---

## 1. Authentication (`/api/auth`)
- `POST /auth/login` — Authenticate with `{ email, password }`; returns JWT token, user profile, and permissions.
- `POST /auth/logout` — Revokes active database `Session` token.
- `GET /auth/me` — Returns authenticated user profile & role metadata.

## 2. Notifications & Announcements (`/api/notifications`)
- `GET /notifications` — Fetches user notifications & unread count.
- `PATCH /notifications/:id/read` — Marks single notification read.
- `PATCH /notifications/read-all` — Marks all user notifications read.
- `GET /notifications/announcements` — Fetches role-filtered institutional announcements.

## 3. Student Workspace (`/api/student`, Role: `STUDENT`)
- `GET /student/dashboard` — Full profile, attendance, marks, SGPA/CGPA history, assigned mentor, meetings, action plans, latest risk, holistic records, grievances, leave requests, and cohort timetable.
- `POST /student/skills` — Add skill (`name`, `category`, `proficiency`).
- `POST /student/certifications` — Add certification & increment co-curricular credits.
- `POST /student/projects` — Add portfolio project.
- `POST /student/hackathons` — Record hackathon participation.
- `POST /student/clubs` — Log club activity & credits.
- `PUT /student/growth-plan` — Upsert semester growth plan.
- `POST /student/grievances` — Open SLA-tracked grievance ticket.
- `POST /student/leave-requests` — Submit `LEAVE`, `MEDICAL_LEAVE`, `BONAFIDE`, or `NOC` workflow request.

## 4. Faculty / Mentor Workspace (`/api/faculty`, Roles: `FACULTY`, `HOD`, `ADMIN`)
- `GET /faculty/dashboard` — Assigned mentees, mentor capacity meter, meetings, action plans, risk alerts, and teaching timetable.
- `POST /faculty/meetings` — Schedule/log mentor meeting & notify student.
- `PATCH /faculty/meetings/:id` — Update meeting discussion/outcome or escalate to HOD.
- `POST /faculty/action-plans` — Create student action plan.
- `PATCH /faculty/action-plans/:id` — Update follow-up status or escalate to HOD.
- `POST /faculty/risk-alerts/:id/intervene` — Log mentor intervention or escalate alert to HOD.
- `GET /faculty/reports/mentees.csv` — Export mentee progress CSV.
- `GET /faculty/reports/mentees.pdf` — Export mentee progress PDF.

## 5. HOD Workspace (`/api/hod`, Roles: `HOD`, `ADMIN`)
- `GET /hod/dashboard` — Department summary, risk breakdown, mentor load, faculty workload, escalated cases, grievances, leave requests, and department timetable.
- `PATCH /hod/escalations/:id/resolve` — Resolve escalated risk case with HOD action note.
- `PATCH /hod/grievances/:id` — Assign, update, or resolve grievance ticket.
- `PATCH /hod/leave-requests/:id` — Approve/reject/review leave, bonafide, or NOC requests.
- `GET /hod/reports/department.csv` — Export department analytics CSV.
- `GET /hod/reports/department.pdf` — Export department analytics PDF.

## 6. Admin & Core Engines (`/api/admin`, Role: `ADMIN`; Verifier also allows `HOD`)
- `GET /admin/overview` — Institutional datasets, configuration, history ledgers, RBAC roles, audit logs.
- `POST /admin/departments` — Create department.
- `POST /admin/semesters` — Create/activate semester.
- `POST /admin/classrooms` — Create classroom/lab.
- `POST /admin/subjects` — Create subject.
- `POST /admin/students` — Create student & compute initial risk.
- `POST /admin/faculty` — Create faculty & optional mentor profile.
- `POST /admin/attendance` — Update subject attendance & recalculate risk.
- `POST /admin/marks` — Update internal/end-sem marks & recalculate risk.
- `POST /admin/mentors/auto-allocate` — Run deterministic load-balanced mentor allocation.
- `POST /admin/mentors/reassign` — Manually reassign mentor (strictly enforces capacity).
- `PUT /admin/config` — Update `maxMentorCapacity` and `riskThresholds`, then recalculate all risks.
- `POST /admin/risk/recalculate` — Re-run deterministic risk engine across all students.
- `POST /admin/timetable/generate` — Run CSP backtracking scheduler for cohort.
- `PATCH /admin/timetable/:id` — Validate hard constraints & update slot atomically.
- `POST /admin/disruptions/recover` — Execute live disruption recovery with zero-conflict verification & Socket.IO alerts.
- `POST /admin/announcements` — Broadcast institutional announcement.
- `PATCH /admin/users/:id/permissions` — Update user active status or custom permissions.
- `POST /admin/verifier/run` — Execute 8-point deterministic verifier.
- `GET /admin/reports/institutional.csv` — Export institutional CSV.
- `GET /admin/reports/institutional.pdf` — Export institutional PDF.

## 7. Real-Time Socket.IO Events
- `notification` — Targeted user notifications (meetings, escalations, mentor updates).
- `risk_alert` — Real-time high/medium risk alert pushed to mentor.
- `timetable_disruption` — Pushed to impacted students & faculty after recovery.
- `disruption_recovered` — Broadcast recovery completion summary.
- `announcement` — Broadcast new institutional announcement.