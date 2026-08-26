import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'Events', path: '/events' },
    { name: 'Projects', path: '/projects' },
    { name: 'Officers', path: '/officers' },
    { name: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          scrolled ? 'glass shadow-sm py-2' : 'bg-transparent py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex-shrink-0 flex items-center gap-3">
              <Link to="/" className="flex items-center gap-3 group">
                <div className="w-8 h-8 grid grid-cols-2 gap-0.5 transform group-hover:rotate-90 transition-transform duration-500">
                  <div className="bg-[#F25022] rounded-tl-sm" />
                  <div className="bg-[#7FBA00] rounded-tr-sm" />
                  <div className="bg-[#00A4EF] rounded-bl-sm" />
                  <div className="bg-[#FFB900] rounded-br-sm" />
                </div>
                <span className="font-display font-bold text-2xl tracking-tight text-gray-900">
                  DLSU <span className="text-[#007A53]">MSC</span>
                </span>
              </Link>
            </div>

            <div className="hidden md:flex items-center space-x-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  className="relative px-4 py-2 text-sm font-medium group"
                >
                  <span
                    className={`relative z-10 transition-colors duration-300 ${
                      isActive(link.path) ? 'text-[#00A4EF]' : 'text-gray-600 group-hover:text-gray-900'
                    }`}
                  >
                    {link.name}
                  </span>
                  {isActive(link.path) && (
                    <motion.div
                      layoutId="navbar-indicator"
                      className="absolute inset-0 bg-[#00A4EF]/10 rounded-full"
                      transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                </Link>
              ))}
              <div className="pl-4 ml-2 border-l border-gray-200">
                <a
                  href="#join"
                  className="px-6 py-2.5 rounded-full bg-[#007A53] text-white text-sm font-medium hover:bg-[#006F4E] transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 inline-block"
                >
                  Join Us
                </a>
              </div>
            </div>

            <div className="md:hidden flex items-center">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="text-gray-600 hover:text-gray-900 focus:outline-none p-2"
                aria-label={isOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isOpen}
              >
                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
      </motion.nav>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className="fixed inset-0 z-[70] md:hidden glass flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            onClick={closeMenu}
          >
            <div className="flex items-center justify-between px-6 h-16 border-b border-white/40 shrink-0">
              <Link
                to="/"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 grid grid-cols-2 gap-0.5">
                  <div className="bg-[#F25022] rounded-tl-sm" />
                  <div className="bg-[#7FBA00] rounded-tr-sm" />
                  <div className="bg-[#00A4EF] rounded-bl-sm" />
                  <div className="bg-[#FFB900] rounded-br-sm" />
                </div>
                <span className="font-display font-bold text-xl tracking-tight text-gray-900">
                  DLSU <span className="text-[#007A53]">MSC</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                }}
                className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-white/40 transition-colors"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav className="flex-1 flex flex-col justify-center px-8 py-10 space-y-1 overflow-y-auto">
              {navLinks.map((link, idx) => (
                <motion.div
                  key={link.name}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + idx * 0.04 }}
                >
                  <Link
                    to={link.path}
                    onClick={(e) => {
                      e.stopPropagation();
                      closeMenu();
                    }}
                    className={`block px-5 py-4 rounded-2xl text-xl font-medium transition-colors ${
                      isActive(link.path)
                        ? 'text-[#00A4EF] bg-[#00A4EF]/10'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-white/40'
                    }`}
                  >
                    {link.name}
                  </Link>
                </motion.div>
              ))}
            </nav>

            <div className="p-8 border-t border-white/40 shrink-0">
              <a
                href="#join"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMenu();
                }}
                className="block w-full text-center px-5 py-4 rounded-2xl bg-[#007A53] text-white text-lg font-semibold shadow-md hover:bg-[#006F4E] transition-colors"
              >
                Join Us
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
