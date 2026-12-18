import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  Building2,
  GraduationCap,
  BookOpen,
  Calendar,
  Image,
  CheckCircle2,
  Briefcase,
  Search,
  Bell,
  Users,
  Sparkles,
  ArrowRight,
  Cpu,
  FlaskConical,
  Library,
  UtensilsCrossed,
} from 'lucide-react';
import { CAMPUS_BUILDINGS_3D, YCCE_BRANCHES, YCCE_INFO } from '@/config/ycce';
import { AlertBanner, GlassCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { CampusScene3D } from '@/components/campus3d/CampusScene3D';
import { VideoEmbed } from '@/components/common/VideoEmbed';
import { useCampusData } from '@/context/CampusDataContext';
import { getSupabaseClient } from '@/lib/supabase';
import { formatDate } from '@/lib/utils';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Institution Overview"
        title={`About ${YCCE_INFO.fullName}`}
        description={`Established in ${YCCE_INFO.established} under ${YCCE_INFO.trust}, Nagpur.`}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            <strong>{YCCE_INFO.fullName} ({YCCE_INFO.shortName})</strong> is an{' '}
            {YCCE_INFO.affiliation.toLowerCase()}. Situated along Hingna Road in Wanadongri, Nagpur, the
            institute offers full-time undergraduate B.Tech degrees across core and emerging computing,
            electronics, electrical, mechanical, and civil engineering disciplines, alongside postgraduate
            M.Tech, MBA, and Ph.D. research programs.
          </p>
          <p>
            <strong>CampusFlow</strong> is the unified digital campus platform crafted to modernize
            academic operations—combining an accessible bright-theme public portal, an illustrative 3D
            interactive campus navigator, real-time timetables, consent-based smart attendance, fee and
            certificate governance, placement workflows, and role-scoped AI assistance.
          </p>
          <AlertBanner tone="info" title="Authentic Data Policy">
            CampusFlow strictly avoids inventing official rankings, accreditation grades, placement
            percentages, or real faculty biographies. Administrators publish verified official data inside
            the ERP portal.
          </AlertBanner>
        </GlassCard>
        <GlassCard className="space-y-4">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Quick Facts</h2>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs uppercase text-slate-400">Established</dt>
              <dd className="font-semibold text-ycce-navy">{YCCE_INFO.established}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-400">Managing Trust</dt>
              <dd className="font-semibold text-ycce-navy">{YCCE_INFO.trust}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-400">Affiliation</dt>
              <dd className="font-semibold text-ycce-navy">RTMNU, Nagpur (Autonomous)</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-400">Campus Location</dt>
              <dd className="font-semibold text-ycce-navy">{YCCE_INFO.address}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-slate-400">Official Website</dt>
              <dd>
                <a href={YCCE_INFO.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-ycce-royal hover:underline">
                  www.ycce.edu <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </dd>
            </div>
          </dl>
        </GlassCard>
      </div>
    </div>
  );
}

export function DepartmentsPage() {
  const [filter, setFilter] = useState<'ALL' | 'B.Tech' | 'MBA'>('ALL');
  const items = YCCE_BRANCHES.filter((b) => filter === 'ALL' || b.programLevel === filter);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Academic Units"
        title="Departments & Branches"
        description="Authentic YCCE Nagpur programs available in the CampusFlow timetable, attendance, and ERP engines."
        actions={
          <div className="flex gap-2">
            {(['ALL', 'B.Tech', 'MBA'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={filter === tab ? 'btn-primary py-1.5 text-xs' : 'btn-secondary py-1.5 text-xs'}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((br) => (
          <GlassCard key={br.code} className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="rounded-lg px-2.5 py-1 text-xs font-bold text-white" style={{ backgroundColor: br.accent }}>
                {br.code}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {br.programLevel} • {br.durationYears} Years
              </span>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ycce-navy">{br.name}</h3>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">{br.summary}</p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">Years 1–{br.durationYears}</span>
              <Link to="/campus-tour" className="font-semibold text-ycce-royal hover:underline">
                View in 3D Map →
              </Link>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function CoursesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Curriculum"
        title="Courses & Programs"
        description="Undergraduate B.Tech, Postgraduate M.Tech, MBA, and Ph.D. research pathways at YCCE Nagpur."
      />
      <div className="grid gap-6 md:grid-cols-3">
        {[
          {
            title: 'B.Tech Undergraduate Programs',
            duration: '4 Years • 8 Semesters',
            icon: GraduationCap,
            details: `${YCCE_BRANCHES.filter((b) => b.programLevel === 'B.Tech').length} verified B.Tech branches covering computing, electronics, electrical, mechanical, and civil engineering.`,
          },
          {
            title: 'M.Tech & MBA Postgraduate',
            duration: '2 Years • 4 Semesters',
            icon: BookOpen,
            details: 'Postgraduate engineering specializations and Master of Business Administration (MBA) programs. Confirm active intake on official ycce.edu.',
          },
          {
            title: 'Ph.D. Research Programs',
            duration: 'Doctoral Research',
            icon: FlaskConical,
            details: 'Research centers affiliated with Rashtrasant Tukadoji Maharaj Nagpur University (RTMNU).',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <GlassCard key={card.title}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-ycce-royal">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-ycce-navy">{card.title}</h3>
              <p className="mt-1 text-xs font-semibold text-ycce-royal">{card.duration}</p>
              <p className="mt-3 text-sm text-slate-600">{card.details}</p>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}

export function FacultyDirectoryPage() {
  const { facultyPool } = useCampusData();
  const [q, setQ] = useState('');
  const filtered = facultyPool.filter(
    (f) =>
      f.name.toLowerCase().includes(q.toLowerCase()) ||
      f.department_code.toLowerCase().includes(q.toLowerCase()) ||
      f.specializations.some((s) => s.toLowerCase().includes(q.toLowerCase()))
  );
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Academic Team"
        title="Faculty Directory"
        description="Administrators populate verified faculty records inside the ERP Admin module."
      />
      <AlertBanner tone="warning" title="Illustrative Placeholder Entries" className="mb-6">
        To avoid inventing real faculty identities, the entries below are synthetic placeholder profiles used to
        demonstrate search, specialization filtering, and AI substitute ranking. Official faculty directories
        are available at{' '}
        <a href={YCCE_INFO.website} target="_blank" rel="noreferrer" className="underline">
          ycce.edu
        </a>
        .
      </AlertBanner>
      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by department or specialization..."
          className="input-field pl-9"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((f) => (
          <GlassCard key={f.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ycce-navy text-xs font-bold text-white">
                <Users className="h-5 w-5" />
              </div>
              <StatusBadge status={f.department_code} />
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-ycce-navy">{f.name}</h3>
            <p className="text-xs text-slate-500">{f.designation}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {f.specializations.map((s) => (
                <span key={s} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-ycce-royal">
                  {s}
                </span>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function AdmissionsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Admissions"
        title="Admissions Process (CAP)"
        description="Official B.Tech admissions follow MHT-CET / JEE Main scores via the State CET Cell, Maharashtra."
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2 space-y-5">
          {[
            { step: '01', title: 'Qualify Entrance Examination', desc: 'Appear for MHT-CET or JEE Main (for B.Tech) or relevant state/national entrance tests for PG programs.' },
            { step: '02', title: 'Centralized Admission Process (CAP)', desc: 'Register with the State CET Cell, Maharashtra, upload documents, and fill branch preference choices.' },
            { step: '03', title: 'Seat Allotment & Verification', desc: 'Report to YCCE Wanadongri campus with original academic documents and allotment letters.' },
            { step: '04', title: 'CampusFlow Student Onboarding', desc: 'Once enrolled, register your canonical CampusFlow account to access timetable, attendance, fees, and notices.' },
          ].map((s) => (
            <div key={s.step} className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ycce-navy to-ycce-royal text-xs font-extrabold text-white">
                {s.step}
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-ycce-navy">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
              </div>
            </div>
          ))}
        </GlassCard>
        <GlassCard className="space-y-4">
          <h3 className="font-display text-lg font-bold text-ycce-navy">Admission Helpline</h3>
          <p className="flex items-center gap-2 text-sm font-semibold text-ycce-royal">
            <Phone className="h-4 w-4" /> {YCCE_INFO.admissionHelpline}
          </p>
          <p className="text-xs text-slate-600">
            Office lines: {YCCE_INFO.phones.join(', ')}. Verify current cutoffs, fee schedules, and seat
            matrices on the official portal.
          </p>
          <a href={YCCE_INFO.website} target="_blank" rel="noreferrer" className="btn-primary w-full">
            Visit Official ycce.edu <ExternalLink className="h-4 w-4" />
          </a>
        </GlassCard>
      </div>
    </div>
  );
}

export function CampusLifePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Student Experience"
        title="Campus Life at YCCE"
        description="Technical communities, hackathons, cultural festivals, library culture, and vibrant campus spaces."
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { icon: Cpu, title: 'Technical Clubs & Hackathons', desc: 'Coding chapters, robotics teams, electronics societies, and annual innovation hackathons.' },
          { icon: Library, title: 'Central Library & Study Zones', desc: 'Quiet reading halls, digital journals, and collaborative academic study spaces.' },
          { icon: UtensilsCrossed, title: 'Canteen & Student Courtyard', desc: 'Food court and outdoor gathering spaces between 09:00–17:00 academic sessions.' },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <GlassCard key={c.title}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-ycce-royal">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-ycce-navy">{c.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{c.desc}</p>
            </GlassCard>
          );
        })}
      </div>
      <div className="mt-8">
        <VideoEmbed title="Explore YCCE Nagpur Campus Life Video" />
      </div>
    </div>
  );
}

export function InfrastructurePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Facilities"
        title="Campus Infrastructure"
        description="Buildings, laboratories, library, auditorium, canteen, and parking zones linked to the 3D locator."
        actions={<Link to="/campus-tour" className="btn-primary">Open 3D Explorer <ArrowRight className="h-4 w-4" /></Link>}
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CAMPUS_BUILDINGS_3D.map((b) => (
          <GlassCard key={b.id}>
            <div className="flex items-center justify-between">
              <Building2 className="h-5 w-5 text-ycce-royal" />
              <span className="badge border border-slate-200 bg-slate-50 text-slate-600 capitalize">{b.category}</span>
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-ycce-navy">{b.name}</h3>
            <p className="mt-1.5 text-xs text-slate-600">{b.description}</p>
            <p className="mt-3 text-[11px] font-medium text-slate-500">Key rooms: {b.rooms.join(', ')}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function PlacementsPublicPage() {
  const { drives } = useCampusData();
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Training & Placement"
        title="Placements & Career Portal"
        description="Centralized campus drive tracking, eligibility checks, resume guidance, and interview preparation."
        actions={<Link to="/login" className="btn-primary">Student Placement Login</Link>}
      />
      <AlertBanner tone="info" title="Transparency Notice — Official Placement Statistics" className="mb-6">
        No official placement percentages or package averages have been imported into this environment yet.
        For official placement brochures, contact <strong>{YCCE_INFO.emails.tpo}</strong> or visit{' '}
        <a href={YCCE_INFO.website} target="_blank" rel="noreferrer" className="underline">ycce.edu</a>.
        Drives listed below are sample workflow demonstrations.
      </AlertBanner>
      <div className="grid gap-5 md:grid-cols-2">
        {drives.map((d) => (
          <GlassCard key={d.id}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-ycce-royal" />
                <span className="text-xs font-bold uppercase text-amber-700">
                  {d.is_sample ? 'Sample Drive' : 'Verified Drive'}
                </span>
              </div>
              <StatusBadge status={d.status} />
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-ycce-navy">{d.role_title}</h3>
            <p className="text-sm font-medium text-slate-600">{d.company_name}</p>
            <p className="mt-2 text-xs text-slate-500">{d.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {d.eligibility_branches.map((b) => (
                <span key={b} className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-ycce-royal">
                  {b}
                </span>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function EventsPage() {
  const { notices } = useCampusData();
  const events = notices.filter((n) => n.category === 'event' || n.is_public);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Campus Activities"
        title="Events & Activities"
        description="Workshops, hackathons, symposiums, and college-wide events published through CampusFlow."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {events.map((ev) => (
          <GlassCard key={ev.id}>
            <div className="flex items-center gap-2 text-xs text-ycce-royal font-semibold">
              <Calendar className="h-4 w-4" /> {formatDate(ev.created_at)}
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-ycce-navy">{ev.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{ev.body}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function NoticesPublicPage() {
  const { notices } = useCampusData();
  const pub = notices.filter((n) => n.is_public);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Circulars"
        title="News & Notices"
        description="Public announcements from YCCE Nagpur. Sign in to view role-, department-, and division-targeted notices."
      />
      <div className="space-y-4">
        {pub.map((n) => (
          <GlassCard key={n.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-ycce-royal">
                <Bell className="h-3.5 w-3.5" /> {n.category.replace(/_/g, ' ')}
              </span>
              <span className="text-xs text-slate-500">{formatDate(n.created_at)}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-ycce-navy">{n.title}</h3>
            <p className="mt-1.5 text-sm text-slate-600">{n.body}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export function GalleryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Visual Highlights"
        title="Campus Gallery"
        description="Watch the campus video or interact with the 3D campus explorer. Upload verified campus photos via Storage."
      />
      <VideoEmbed title="YCCE Nagpur Official Campus Video" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Main Administrative Block', color: 'from-ycce-navy to-ycce-blue' },
          { label: 'Central Library Courtyard', color: 'from-sky-600 to-cyan-500' },
          { label: 'CT / IT / CSE Computing Wings', color: 'from-indigo-600 to-blue-500' },
          { label: 'Campus Auditorium & Canteen', color: 'from-emerald-600 to-teal-500' },
        ].map((g) => (
          <Link
            key={g.label}
            to="/campus-tour"
            className={`group flex h-44 flex-col justify-between rounded-2xl bg-gradient-to-br ${g.color} p-5 text-white shadow-glass transition hover:-translate-y-1`}
          >
            <Image className="h-6 w-6 opacity-80" />
            <div>
              <p className="text-xs font-semibold opacity-80">Illustrative 3D View</p>
              <p className="font-display text-sm font-bold">{g.label}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const sb = getSupabaseClient();
      if (sb) {
        const { error } = await sb.from('contact_inquiries').insert({
          full_name: name,
          email,
          subject,
          message,
        });
        if (error) throw error;
        setSubmitted('Your inquiry has been securely saved to the Supabase database.');
      } else {
        setSubmitted('Validated inquiry (Local Preview): Connect VITE_SUPABASE_PUBLISHABLE_KEY to persist inquiries to contact_inquiries.');
      }
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setSubmitted(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Get in Touch"
        title="Contact YCCE Nagpur"
        description="Reach the college administration, registrar, admissions helpline, or placement cell."
      />
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <GlassCard className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-ycce-royal" />
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Address</p>
                <p className="text-sm font-semibold text-ycce-navy">{YCCE_INFO.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-ycce-royal" />
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Phone</p>
                <p className="text-sm font-semibold text-ycce-navy">{YCCE_INFO.phones.join(', ')}</p>
                <p className="text-xs text-slate-500">Admission Helpline: {YCCE_INFO.admissionHelpline}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-ycce-royal" />
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Email</p>
                <p className="text-sm text-ycce-navy">Principal: {YCCE_INFO.emails.principal}</p>
                <p className="text-sm text-ycce-navy">Registrar: {YCCE_INFO.emails.registrar}</p>
                <p className="text-sm text-ycce-navy">TPO: {YCCE_INFO.emails.tpo}</p>
              </div>
            </div>
          </GlassCard>
        </div>
        <GlassCard className="lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Send an Inquiry</h2>
          {submitted && (
            <AlertBanner tone="success" className="mt-3">
              <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> {submitted}
            </AlertBanner>
          )}
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="input-field" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="input-field" />
            </div>
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="input-field" />
            <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="input-field" />
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Sending...' : 'Submit Inquiry'}
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}

export function CampusTourPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Interactive 3D Experience"
        title="YCCE Interactive 3D Campus Tour & Locator"
        description="Rotate, zoom, click buildings, and search classrooms, labs, library, canteen, auditorium, and parking."
      />
      <AlertBanner tone="warning" title="Illustrative Geometry Disclosure" className="mb-6">
        <Sparkles className="mr-1 inline h-3.5 w-3.5" />
        This Three.js scene uses <strong>illustrative schematic building massing</strong> for interactive
        navigation and room lookup. It is <strong>not</strong> a surveyed architectural or CAD model of the
        physical YCCE Wanadongri campus.
      </AlertBanner>
      <CampusScene3D />
      <div className="mt-10">
        <h2 className="mb-4 font-display text-2xl font-bold text-ycce-navy">Campus Video Tour</h2>
        <VideoEmbed title="YCCE Nagpur Campus Video Tour" />
      </div>
    </div>
  );
}
