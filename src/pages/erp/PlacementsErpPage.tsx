import { useState } from 'react';
import { Briefcase, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { AlertBanner, GlassCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';

export function PlacementsErpPage() {
  const { user } = useAuth();
  const { drives, applications, applyToDrive } = useCampusData();
  const [skills, setSkills] = useState('React, TypeScript, SQL, Data Structures, Git');
  const [projects, setProjects] = useState('CampusFlow Smart Campus ERP using React, Supabase RLS, Three.js');
  const [resumeName, setResumeName] = useState('student_resume.pdf');
  const [analysis, setAnalysis] = useState<string[] | null>(null);
  const [mockIdx, setMockIdx] = useState(0);

  const MOCK_QUESTIONS = [
    'Walk through how you secured multi-role data access with PostgreSQL Row Level Security.',
    'Compare time and space complexity of Dijkstra vs Bellman-Ford algorithms.',
    'How would you normalize a university timetable schema to avoid update anomalies?',
    'Explain how Firebase ID token verification differs from trusting a client-supplied user ID.',
  ];

  const analyzeResume = () => {
    const tips: string[] = [];
    const lowerSkills = skills.toLowerCase();
    if (lowerSkills.split(',').filter(Boolean).length < 5) {
      tips.push('Consider adding 1–2 more core CS/domain competencies (e.g., REST APIs, Testing, Cloud).');
    } else {
      tips.push('Solid skill breadth listed. Group them into Languages, Frameworks, and Databases.');
    }
    if (projects.length < 40) {
      tips.push('Expand project descriptions with measurable technical outcomes and architecture choices.');
    } else {
      tips.push('Strong project summary detected. Add explicit metrics (latency, test count, user roles supported).');
    }
    if (!/test|ci|docker|linux/i.test(skills + projects)) {
      tips.push('Adding automated testing, CI/CD, or deployment experience strengthens engineering resumes.');
    }
    setAnalysis(tips);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Career & TPO Module"
        title="Placement & Career Portal"
        description="Browse drives, track applications, build a resume, review skill suggestions, and practice mock interview prompts."
      />

      <AlertBanner tone="info" title="Transparency Notice" className="mb-6">
        AI resume suggestions are advisory formatting & skill tips only — never placement guarantees.
        All sample drives below are clearly labeled until the TPO Office publishes live campus drives.
      </AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Drives List */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Available Campus Drives</h2>
          {drives.map((d) => {
            const applied = applications.some((a) => a.drive_id === d.id && a.student_id === user?.id);
            return (
              <GlassCard key={d.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-amber-700">
                      {d.is_sample ? 'Sample Drive' : 'Live Drive'} • Min CGPA {d.min_cgpa}
                    </span>
                    <h3 className="font-display text-lg font-bold text-ycce-navy">{d.role_title}</h3>
                    <p className="text-xs font-semibold text-slate-600">{d.company_name}</p>
                  </div>
                  <StatusBadge status={applied ? 'applied' : d.status} />
                </div>
                <p className="text-xs text-slate-600">{d.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {d.eligibility_branches.map((b) => (
                    <span key={b} className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-ycce-royal">
                      {b}
                    </span>
                  ))}
                </div>
                {user?.role === 'student' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {applied ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Application Submitted
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => applyToDrive(d.id, resumeName)}
                        className="btn-primary py-2 text-xs"
                      >
                        <Briefcase className="h-3.5 w-3.5" /> Apply with Resume
                      </button>
                    )}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>

        {/* Resume Builder & Mock Interview */}
        <div className="space-y-5 lg:col-span-5">
          <GlassCard className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-ycce-navy">
              <FileText className="h-4 w-4 text-ycce-royal" /> Resume Builder & Analyzer
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Upload Resume File</label>
              <input
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => setResumeName(e.target.files?.[0]?.name || 'student_resume.pdf')}
                className="input-field text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Technical Skills</label>
              <textarea rows={2} value={skills} onChange={(e) => setSkills(e.target.value)} className="input-field text-xs" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Key Projects</label>
              <textarea rows={3} value={projects} onChange={(e) => setProjects(e.target.value)} className="input-field text-xs" />
            </div>
            <button type="button" onClick={analyzeResume} className="btn-primary w-full py-2 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Generate Resume Improvement Tips
            </button>
            {analysis && (
              <ul className="space-y-1.5 rounded-xl bg-blue-50/70 p-3 text-xs text-slate-700 list-disc pl-6">
                {analysis.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            )}
          </GlassCard>

          <GlassCard className="space-y-3">
            <h2 className="font-display text-base font-bold text-ycce-navy">Mock Interview Practice</h2>
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm font-medium text-ycce-navy">
              &ldquo;{MOCK_QUESTIONS[mockIdx]}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setMockIdx((i) => (i + 1) % MOCK_QUESTIONS.length)}
              className="btn-secondary w-full py-2 text-xs"
            >
              Next Practice Question →
            </button>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
