import { useState, type FormEvent } from 'react';
import { Bot, Send, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { computeAttendanceStats, groupAttendanceBySubject } from '@/lib/attendance';
import { AlertBanner, GlassCard, PageHeader } from '@/components/ui/Primitives';
import { formatCurrencyINR } from '@/lib/utils';
import { DAYS_OF_WEEK } from '@/config/ycce';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'What is my current attendance status?',
  'Show my timetable summary',
  'Do I have any pending fees?',
  'What are the latest notices?',
  'Summarize AI leave proposals',
];

export function AiAssistantPage() {
  const { user } = useAuth();
  const { attendance, attendanceThreshold, fees, notices, timetable, proposals } = useCampusData();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'm0',
      role: 'assistant',
      text: `Hello ${user?.full_name.split(' (')[0] ?? 'there'}! I am CampusFlow AI, strictly scoped to your authorized ${user?.role.replace('_', ' ')} records. I never expose another student's private data and never execute schedule changes without explicit HOD approval.`,
    },
  ]);

  if (!user) return null;

  const generateReply = (prompt: string): string => {
    const q = prompt.toLowerCase();

    if (q.includes('other student') || q.includes('someone else') || q.includes('all passwords')) {
      return 'Security Policy: I cannot access other students’ private records, credentials, or data outside your RLS-authorized role scope.';
    }

    if (q.includes('attendance') || q.includes('shortage') || q.includes('75')) {
      const overall = computeAttendanceStats(attendance, attendanceThreshold);
      const shortages = groupAttendanceBySubject(attendance, attendanceThreshold).filter(
        (s) => s.status === 'shortage'
      );
      if (shortages.length === 0) {
        return `Overall attendance is ${overall.percentage}% (${overall.attended}/${overall.total}). All subjects currently meet the ${attendanceThreshold}% threshold.`;
      }
      return `Overall attendance is ${overall.percentage}%. You have ${shortages.length} subject(s) below ${attendanceThreshold}%: ${shortages
        .map((s) => `${s.subject_code} (${s.percentage}% — attend ${s.classesNeededToReachThreshold} more class(es))`)
        .join('; ')}.`;
    }

    if (q.includes('timetable') || q.includes('lecture') || q.includes('class')) {
      const next = timetable.slice(0, 4).map((t) => {
        const day = DAYS_OF_WEEK.find((d) => d.id === t.day_of_week)?.short ?? '';
        return `${day} ${t.start_time} ${t.subject_code} (${t.room_code})`;
      });
      return `Your timetable runs 09:00–17:00 with a 13:00–14:00 lunch break. Sample upcoming slots: ${next.join(' • ')}. Open Live Timetable for full filters.`;
    }

    if (q.includes('fee') || q.includes('payment') || q.includes('receipt')) {
      const pending = fees.filter((f) => f.status !== 'verified');
      if (pending.length === 0) return 'No pending fees found in your authorized records.';
      return `You have ${pending.length} pending fee item(s): ${pending
        .map((f) => `${f.title} (${formatCurrencyINR(f.total_amount - f.paid_amount)} due ${f.due_date})`)
        .join('; ')}.`;
    }

    if (q.includes('notice') || q.includes('announcement')) {
      return `Latest notices in your scope: ${notices.slice(0, 3).map((n) => n.title).join(' • ')}.`;
    }

    if (q.includes('proposal') || q.includes('leave') || q.includes('substitute')) {
      if (!['faculty', 'hod', 'department_admin', 'super_admin'].includes(user.role)) {
        return 'Faculty leave and AI timetable proposals are restricted to authorized faculty, HOD, and Admin accounts.';
      }
      const pending = proposals.filter((p) => p.status === 'pending');
      return `There are currently ${pending.length} pending AI scheduling proposal(s) awaiting explicit HOD approval before commit.`;
    }

    return `I checked your authorized ${user.role.replace('_', ' ')} scope. Try asking about your attendance, timetable, fees, latest notices, or pending AI leave proposals.`;
  };

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = generateReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
    ]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div>
      <PageHeader
        eyebrow="RLS-Grounded Assistant"
        title="CampusFlow AI Assistant"
        description="Ask about your authorized attendance, timetable, fees, notices, or scheduling proposals."
      />
      <AlertBanner tone="info" title="Security & Authorization Boundary" className="mb-5">
        <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
        In production, queries execute through Edge Function <code>ai-assistant</code> using the caller&apos;s
        JWT and PostgreSQL Row Level Security. Sensitive actions always require explicit user confirmation.
      </AlertBanner>

      <GlassCard className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendPrompt(q)}
              className="rounded-full border border-blue-200 bg-blue-50/70 px-3 py-1 text-xs font-medium text-ycce-royal transition hover:bg-blue-100"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="max-h-[380px] space-y-3 overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ycce-navy text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-ycce-royal text-white'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                {m.text}
              </div>
              {m.role === 'user' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-ycce-royal">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about attendance, fees, timetable, notices..."
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary px-5">
            <Send className="h-4 w-4" /> Send
          </button>
        </form>
      </GlassCard>
    </div>
  );
}
