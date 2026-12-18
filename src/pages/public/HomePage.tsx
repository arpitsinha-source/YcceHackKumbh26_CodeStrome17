import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  ShieldCheck,
  CalendarClock,
  Fingerprint,
  GraduationCap,
  MapPin,
  Sparkles,
  Bell,
  Building2,
  BookOpen,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import { YCCE_BRANCHES, YCCE_INFO } from '@/config/ycce';
import { VideoEmbed } from '@/components/common/VideoEmbed';
import { CampusScene3D } from '@/components/campus3d/CampusScene3D';
import { useCampusData } from '@/context/CampusDataContext';
import { formatDate } from '@/lib/utils';

export function HomePage() {
  const { notices } = useCampusData();
  const publicNotices = notices.filter((n) => n.is_public).slice(0, 3);
  const featuredBranches = YCCE_BRANCHES.slice(0, 6);

  return (
    <div className="overflow-x-hidden">
      {/* HERO */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-ycce-royal shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Est. {YCCE_INFO.established} • Autonomous under RTMNU, Nagpur
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ycce-navy sm:text-5xl lg:text-[54px]">
              CampusFlow for{' '}
              <span className="bg-gradient-to-r from-ycce-blue via-ycce-royal to-sky-500 bg-clip-text text-transparent">
                YCCE Nagpur
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              A modern smart-campus portal and full-stack college ERP uniting public campus discovery,
              an interactive 3D campus explorer, live timetables, Face + GPS smart attendance, AI-assisted
              scheduling, and role-based portals for {YCCE_INFO.fullName}.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/login" className="btn-primary px-6 py-3 text-sm">
                Launch Smart ERP <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/campus-tour" className="btn-secondary px-6 py-3 text-sm">
                <Compass className="h-4 w-4 text-ycce-royal" /> Explore 3D Campus
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-ycce-royal" /> Hingna Road, Wanadongri, Nagpur
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Supabase RLS + Firebase Auth Ready
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative">
              <div className="glass-card p-3 sm:p-4">
                <CampusScene3D compact />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
                  <p className="text-xs font-semibold text-ycce-navy">
                    Drag to rotate • Scroll to zoom • Click any building marker
                  </p>
                  <Link
                    to="/campus-tour"
                    className="inline-flex items-center gap-1 text-xs font-bold text-ycce-royal hover:underline"
                  >
                    Full Campus Locator <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Core Platform Capabilities Strip */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Fingerprint,
              title: 'Face + GPS Attendance',
              desc: 'Consent-first verification, QR fallback, private selfie evidence, and 75% shortage tracker.',
            },
            {
              icon: CalendarClock,
              title: 'Live Timetable & AI Leave',
              desc: '09:00–17:00 engine with 13:00–14:00 lunch, conflict checks, and HOD-approved AI proposals.',
            },
            {
              icon: GraduationCap,
              title: '6 Role-Based Portals',
              desc: 'Dedicated dashboards for Students, Parents, Faculty, HOD, Dept Admin & Super Admin.',
            },
            {
              icon: ShieldCheck,
              title: 'Auditable & Secure',
              desc: 'Single canonical identity, strict PostgreSQL RLS, private Storage buckets & audit logs.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="glass-panel p-5 transition hover:-translate-y-0.5 hover:shadow-glass">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-ycce-royal">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-ycce-navy">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CAMPUS VIDEO & INTRO */}
      <section className="border-y border-slate-200/70 bg-white/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-ycce-royal">About YCCE Nagpur</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ycce-navy">
                Engineering Excellence Since {YCCE_INFO.established}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Operated by <strong>{YCCE_INFO.trust}</strong>, {YCCE_INFO.fullName} is an{' '}
                {YCCE_INFO.affiliation.toLowerCase()} located at {YCCE_INFO.address}.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Full-time 4-year B.Tech programs across traditional & emerging engineering branches.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Postgraduate M.Tech, MBA, and Ph.D. research programs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>CAP admissions conducted via MHT-CET and JEE Main (State CET Cell, Maharashtra).</span>
                </li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/about" className="btn-secondary">About YCCE</Link>
                <Link to="/admissions" className="btn-primary">Admissions Guide</Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <VideoEmbed title="Yeshwantrao Chavan College of Engineering (YCCE) Campus Video" />
            </div>
          </div>
        </div>
      </section>

      {/* DEPARTMENTS HIGHLIGHT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-ycce-royal">Academic Programs</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-ycce-navy">Departments & Branches</h2>
            <p className="mt-1 text-sm text-slate-600">
              Authentic UG & PG programs offered at YCCE Nagpur — all integrated into the live timetable & ERP.
            </p>
          </div>
          <Link to="/departments" className="btn-secondary shrink-0">
            View All {YCCE_BRANCHES.length} Programs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredBranches.map((br) => (
            <div key={br.code} className="glass-panel flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-glass">
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: br.accent }}
                >
                  {br.code}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {br.programLevel} • {br.durationYears} yrs
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-ycce-navy">{br.name}</h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{br.summary}</p>
              <Link
                to="/campus-tour"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-ycce-royal hover:underline"
              >
                <Building2 className="h-3.5 w-3.5" /> Locate Block in 3D Map
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* PLACEMENTS & NOTICES SPLIT */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-panel flex flex-col justify-between bg-gradient-to-br from-ycce-navy to-ycce-blue p-8 text-white lg:col-span-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-sky-100">
                <Briefcase className="h-3.5 w-3.5" /> Training & Placement Cell
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                Career Portal & Campus Drives
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Students can build resumes, track drive eligibility, apply to openings, and prepare with mock
                interview guidance. Official annual placement statistics are published strictly by the TPO Office
                — CampusFlow never displays fabricated placement percentages.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/placements" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-ycce-navy transition hover:bg-sky-50">
                Open Placements Info <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={`mailto:${YCCE_INFO.emails.tpo}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {YCCE_INFO.emails.tpo}
              </a>
            </div>
          </div>

          <div className="glass-panel p-6 sm:p-8 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ycce-navy">
                <Bell className="h-5 w-5 text-ycce-royal" /> Latest Announcements
              </h2>
              <Link to="/notices" className="text-xs font-semibold text-ycce-royal hover:underline">
                View All
              </Link>
            </div>
            <div className="mt-5 space-y-3">
              {publicNotices.map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold uppercase text-ycce-royal">
                      {n.category.replace(/_/g, ' ')}
                    </span>
                    <span>{formatDate(n.created_at)}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-ycce-navy">{n.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="glass-card flex flex-col items-start justify-between gap-6 border-blue-100 bg-gradient-to-r from-blue-50 via-white to-sky-50 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-ycce-navy">
              Ready to explore the CampusFlow ERP?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Sign in with Supabase Auth / Firebase Auth or preview all six role dashboards in the Local Sandbox.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="btn-secondary">
              <BookOpen className="h-4 w-4" /> Register
            </Link>
            <Link to="/login" className="btn-primary">
              Go to Login <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
