'use client';

import React, { useState } from 'react';
import {
  GraduationCap,
  ShieldCheck,
  Users,
  BarChart3,
  CalendarClock,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, Input } from '@/components/ui/primitives';

const DEMO_ACCOUNTS = [
  {
    role: 'STUDENT',
    label: 'Student Portal',
    name: 'Aarav Kulkarni (CSE Sem 5)',
    email: 'student@ycce.edu.in',
    pass: 'Student@123',
    accent: 'border-blue-500/30 hover:border-blue-500/70',
  },
  {
    role: 'FACULTY',
    label: 'Faculty / Mentor',
    name: 'Prof. Vikramaditya Patil',
    email: 'mentor.cse1@ycce.edu.in',
    pass: 'Faculty@123',
    accent: 'border-emerald-500/30 hover:border-emerald-500/70',
  },
  {
    role: 'HOD',
    label: 'HOD Dashboard',
    name: 'Dr. Sunita Kulkarni (HOD CSE)',
    email: 'hod.cse@ycce.edu.in',
    pass: 'Hod@123',
    accent: 'border-amber-500/30 hover:border-amber-500/70',
  },
  {
    role: 'ADMIN',
    label: 'ERP Admin & Verifier',
    name: 'Dr. Arvind Deshmukh',
    email: 'admin@ycce.edu.in',
    pass: 'Admin@123',
    accent: 'border-violet-500/30 hover:border-violet-500/70',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('student@ycce.edu.in');
  const [password, setPassword] = useState('Student@123');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast({ title: 'Signed in successfully', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Authentication failed',
        description: err instanceof Error ? err.message : 'Check credentials',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
      toast({ title: `Logged in as ${demoEmail}`, variant: 'success' });
    } catch (err) {
      toast({
        title: 'Login failed',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-1/2 p-8 lg:p-14 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-zinc-900 to-blue-950 text-white border-b lg:border-b-0 lg:border-r border-zinc-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <p className="font-bold text-lg tracking-tight">YCCE Smart Campus ERP</p>
              <p className="text-xs text-blue-300">
                Yeshwantrao Chavan College of Engineering, Nagpur
              </p>
            </div>
          </div>

          <div className="mt-12 space-y-4 max-w-xl">
            <Badge variant="info" className="bg-blue-500/20 text-blue-200 border-blue-400/30">
              <Sparkles className="h-3 w-3" /> Problem Statement ED-04 · Deterministic Campus Engine
            </Badge>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
              Student Development, Mentor-Mentee &amp; Disruption-Resilient ERP
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Full-stack PostgreSQL-backed ERP featuring deterministic mentor load balancing,
              explainable early-warning risk scoring, zero-conflict timetable synthesis, live
              disruption recovery, and an automated 8-point verifier.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            {[
              { icon: Users, title: 'Mentor Load Engine', desc: 'Capacity-capped balanced allocation' },
              { icon: BarChart3, title: 'Explainable Risk Engine', desc: 'Deterministic multi-factor scoring' },
              { icon: CalendarClock, title: 'Live Disruption Recovery', desc: 'Zero-conflict instant rescheduling' },
              { icon: ShieldCheck, title: '8-Point Verifier', desc: 'Live DB & RBAC integrity audit' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm"
                >
                  <Icon className="h-4 w-4 text-blue-400 mb-1.5" />
                  <p className="text-xs font-semibold">{f.title}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 mt-10">
          Secured with JWT sessions, bcrypt hashing, strict RBAC &amp; PostgreSQL audit logs.
        </p>
      </div>

      {/* Right Login & Demo Switcher */}
      <div className="lg:w-1/2 p-6 sm:p-10 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Sign in to ERP Portal</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Enter your YCCE credentials or launch any of the four role workspaces below.
            </p>
          </div>

          <Card className="p-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                  Institutional Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@ycce.edu.in"
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                  Password
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="mt-1"
                />
              </div>
              <Button type="submit" disabled={submitting} className="w-full h-10">
                <Lock className="h-4 w-4" />
                {submitting ? 'Authenticating...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
              One-Click Hackathon Demo Roles
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email, acc.pass)}
                  className={`text-left p-3 rounded-xl border bg-white dark:bg-zinc-900 transition-all cursor-pointer ${acc.accent}`}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="default">{acc.role}</Badge>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="text-xs font-semibold mt-2 text-slate-900 dark:text-zinc-100">
                    {acc.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                    {acc.name}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
