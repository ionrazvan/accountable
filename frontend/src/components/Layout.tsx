import { Briefcase, Building2, LayoutGrid, SquareKanban, Users } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { Toast } from './Toast';

const SECTIONS = [
  { to: '/', label: 'Dashboard', icon: LayoutGrid },
  { to: '/organizations', label: 'Organizations', icon: Building2 },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: Briefcase },
  { to: '/pipeline', label: 'Pipeline', icon: SquareKanban },
];

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="grid min-h-screen grid-cols-[224px_minmax(0,1fr)]">
      <nav aria-label="Main" className="sticky top-0 h-screen bg-white px-4 py-7">
        <div className="px-2.5 pb-8 text-2xl font-bold tracking-tight">Accountable</div>
        {SECTIONS.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="hover:bg-page aria-[current=page]:bg-green mb-1 flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-semibold">
            <Icon size={19} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <main className="min-w-0 px-8 pt-8 pb-11">
        <Outlet />
      </main>
      <Toast />
    </div>
  );
}
