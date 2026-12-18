import { useState, type FormEvent } from 'react';
import { CheckCircle2, AlertTriangle, ShieldCheck, Save } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getProviderChecklist } from '@/config/env';
import { ROLE_LABELS } from '@/config/ycce';
import { AlertBanner, GlassCard, PageHeader } from '@/components/ui/Primitives';

export function ProfileSettingsPage() {
  const { user, authMode, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  if (!user) return null;
  const checklist = getProviderChecklist();

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    await updateProfile({ full_name: fullName, phone });
    setSavedMsg('Profile updated.');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Account & Integrations"
        title="Profile & External Provider Setup"
        description="Manage your canonical user profile, biometric/location consents, and review live configuration status."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-ycce-navy">Canonical Identity Profile</h2>
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Assigned Role:</strong> {ROLE_LABELS[user.role]} (server-enforced)</p>
            <p><strong>Auth Mode:</strong> {authMode === 'supabase' ? 'Live Supabase Session' : 'Local Sandbox Preview'}</p>
          </div>
          {savedMsg && <AlertBanner tone="success">{savedMsg}</AlertBanner>}
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
            </div>
            <button type="submit" className="btn-primary text-xs">
              <Save className="h-3.5 w-3.5" /> Save Profile
            </button>
          </form>

          <div className="border-t border-slate-100 pt-4 space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
              <ShieldCheck className="h-4 w-4 text-ycce-royal" /> Privacy Consents
            </h3>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs">
              <span>Face Selfie Evidence Consent</span>
              <input
                type="checkbox"
                checked={user.consent_face_biometric}
                onChange={(e) => updateProfile({ consent_face_biometric: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs">
              <span>GPS Geofence Location Consent</span>
              <input
                type="checkbox"
                checked={user.consent_gps_location}
                onChange={(e) => updateProfile({ consent_gps_location: e.target.checked })}
              />
            </label>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-ycce-navy">External Service Setup Checklist</h2>
          <p className="text-xs text-slate-600">
            CampusFlow never pretends an unconfigured provider is working. Add required keys to{' '}
            <code className="rounded bg-slate-100 px-1">.env.local</code> (public keys only) and server secrets
            in Supabase Edge Functions.
          </p>
          <div className="space-y-3">
            {checklist.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-4 ${
                  item.configured ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-200 bg-amber-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-bold text-ycce-navy">
                    {item.configured ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                    )}
                    {item.label}
                  </p>
                  <span className={`badge ${item.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {item.configured ? 'Configured' : 'Setup Needed'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{item.detail}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.envKeys.map((k) => (
                    <code key={k} className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 border border-slate-200">
                      {k}
                    </code>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
