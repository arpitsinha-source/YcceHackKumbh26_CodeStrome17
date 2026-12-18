import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight, Phone, Mail, MapPin, ExternalLink } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { YCCE_INFO } from '@/config/ycce';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/departments', label: 'Departments' },
  { to: '/courses', label: 'Courses' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/campus-tour', label: '3D Campus' },
  { to: '/placements', label: 'Placements' },
  { to: '/notices', label: 'Notices' },
  { to: '/contact', label: 'Contact' },
];

const FOOTER_LINKS = [
  { to: '/faculty', label: 'Faculty' },
  { to: '/campus-life', label: 'Campus Life' },
  { to: '/infrastructure', label: 'Infrastructure' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/campus-tour', label: '3D Campus Tour' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {PRIMARY_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-2.5 py-1.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-blue-50 text-ycce-royal'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-ycce-navy'
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <Link to="/erp" className="btn-primary py-2 text-xs">
                Open ERP Portal <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary py-2 text-xs">
                  Login
                </Link>
                <Link to="/register" className="btn-primary py-2 text-xs">
                  Register <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <div className="grid grid-cols-2 gap-1.5">
              {PRIMARY_LINKS.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-blue-50 text-ycce-royal' : 'text-slate-700 hover:bg-slate-100'
                    )
                  }
                >
                  {l.label}
                </NavLink>
              ))}
              {FOOTER_LINKS.slice(0, 4).map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  {l.label}
                </NavLink>
              ))}
            </div>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <Link to="/erp" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Open ERP Portal
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-slate-200/80 bg-ycce-navy text-slate-200">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <div className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 font-display text-sm font-extrabold text-white ring-1 ring-white/20">
                CF
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">CampusFlow — YCCE Nagpur</p>
                <p className="text-xs text-sky-200">{YCCE_INFO.trust}</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              {YCCE_INFO.fullName} ({YCCE_INFO.shortName}), established in {YCCE_INFO.established}.{' '}
              {YCCE_INFO.affiliation}.
            </p>
            <div className="mt-4 space-y-2 text-xs text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" /> {YCCE_INFO.address}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-sky-300" /> {YCCE_INFO.phones.join(', ')} • Admission Helpline: {YCCE_INFO.admissionHelpline}
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-sky-300" /> {YCCE_INFO.emails.principal} • {YCCE_INFO.emails.registrar}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">Explore Campus</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {FOOTER_LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">Portals & Links</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li><Link to="/login" className="hover:text-white">ERP Login</Link></li>
              <li><Link to="/register" className="hover:text-white">Student Registration</Link></li>
              <li><Link to="/admissions" className="hover:text-white">Admissions (CAP)</Link></li>
              <li><Link to="/notices" className="hover:text-white">News & Notices</Link></li>
              <li>
                <a href={YCCE_INFO.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
                  Official ycce.edu <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} CampusFlow Smart Campus Platform for {YCCE_INFO.shortName}, Nagpur.</p>
            <p>3D Campus & sample ERP records are clearly marked as illustrative when live credentials are unconfigured.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
