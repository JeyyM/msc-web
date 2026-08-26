import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Eye,
  Home,
  Info,
} from 'lucide-react';
import {
  supabase,
  migrateLegacySessionDeadline,
  isSessionDeadlineExpired,
  clearSessionDeadline,
  setAuthPersistence,
} from '../../lib/supabase';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Site Settings', href: '/admin/settings', icon: Settings },
  { name: 'Home', href: '/admin/home', icon: Home },
  { name: 'About', href: '/admin/about', icon: Info },
  { name: 'Officers', href: '/admin/members', icon: Users },
  { name: 'Projects', href: '/admin/projects', icon: FileText },
];

export default function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;

    const checkAuth = async () => {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          navigate('/admin/login', { replace: true });
          return;
        }

        migrateLegacySessionDeadline();
        if (isSessionDeadlineExpired()) {
          await supabase.auth.signOut();
          clearSessionDeadline();
          navigate('/admin/login', { replace: true });
          return;
        }

        const { data: adminProfile, error: adminError } = await supabase
          .from('admin_profiles')
          .select('id')
          .eq('id', session.user.id)
          .maybeSingle();

        if (adminError || !adminProfile) {
          await supabase.auth.signOut();
          clearSessionDeadline();
          navigate('/admin/login', { replace: true });
          return;
        }

        if (!cancelled) setAdminEmail(session.user.email || '');
      } catch (err) {
        console.error('Auth check error:', err);
        navigate('/admin/login', { replace: true });
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    clearSessionDeadline();
    setAuthPersistence(false);
    navigate('/admin/login');
  };

  const SidebarContent = () => (
    <>
      <div className="p-6 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="w-8 h-8 grid grid-cols-2 gap-0.5">
            <div className="bg-[#F25022] rounded-tl-sm" />
            <div className="bg-[#7FBA00] rounded-tr-sm" />
            <div className="bg-[#00A4EF] rounded-bl-sm" />
            <div className="bg-[#FFB900] rounded-br-sm" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-gray-900 block">
              Admin Portal
            </span>
            {adminEmail && (
              <span className="text-xs text-gray-400 truncate max-w-[140px] block">{adminEmail}</span>
            )}
          </div>
        </Link>
        <button
          type="button"
          className="lg:hidden text-gray-500 hover:text-gray-900"
          onClick={() => setIsSidebarOpen(false)}
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive =
            location.pathname === item.href ||
            (item.href !== '/admin' && location.pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${
                isActive
                  ? 'bg-[#00A4EF]/10 text-[#00A4EF]'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? 'text-[#00A4EF]' : 'text-gray-400'}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-100 space-y-1">
        <Link
          to="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 px-4 py-3 w-full rounded-xl font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <Eye className="w-5 h-5" />
          View live site
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-xl font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>
      </div>
    </>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-[#00A4EF] mx-auto" />
          <p className="mt-4 text-gray-500">Checking access…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex">
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
            className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-100 z-50 flex flex-col lg:hidden"
          >
            <SidebarContent />
          </motion.aside>
        )}
      </AnimatePresence>

      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-100 z-30">
        <SidebarContent />
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-gray-100 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-20">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="lg:hidden text-gray-500 hover:text-gray-900"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="font-display text-xl font-bold text-gray-900 hidden sm:block">
              {navigation.find(
                (n) =>
                  location.pathname === n.href ||
                  (n.href !== '/admin' && location.pathname.startsWith(`${n.href}/`)),
              )?.name || 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600">
              {(adminEmail[0] || 'A').toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
