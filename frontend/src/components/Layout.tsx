import { Briefcase, Building2, LayoutDashboard, SquareKanban, Users } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { ThemeToggle } from './ThemeToggle';
import { Toast } from './Toast';

const SECTIONS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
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
      <nav aria-label="Main" className="bg-panel">
        <div className="sticky top-0 px-4 py-7">
          <div className="flex items-center justify-between px-2.5 pb-[30px]">
            <div className="text-2xl font-bold tracking-[-0.035em]">Accountable</div>
            <ThemeToggle />
          </div>
          {SECTIONS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="hover:bg-soft aria-[current=page]:bg-green aria-[current=page]:text-midnight mb-1 flex items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-semibold"
            >
              <Icon size={20} aria-hidden />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <main
        className={`min-w-0 ${pathname === '/pipeline' ? 'px-6 pt-7 pb-5' : 'px-8 pt-8 pb-11'}`}
      >
        <Outlet />
      </main>
      <Toast />
    </div>
  );
}
