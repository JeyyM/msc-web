import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useSettings, useFetch } from '../hooks/useSupabase';
import { SOCIAL_ICON_MAP, type SocialLink } from '../lib/socialIcons';

const FALLBACK = {
  org_name: 'DLSU Microsoft Student Clubs',
  org_email: 'msc@dlsu.edu.ph',
  org_address: 'De La Salle University\n2401 Taft Ave, Malate\nManila, 1004 Metro Manila',
  org_tagline:
    'Empowering students through technology, innovation, and community. We are the official Microsoft Student Clubs chapter at De La Salle University.',
};

export default function Footer() {
  const { settings } = useSettings();
  const { data: socials } = useFetch<SocialLink>('social_links', {
    order: { column: 'sort_order' },
  });

  const name = settings.org_name || FALLBACK.org_name;
  const email = settings.org_email || FALLBACK.org_email;
  const address = settings.org_address || FALLBACK.org_address;
  const tagline = settings.org_tagline || FALLBACK.org_tagline;
  const visibleSocials = socials.filter((s) => s.url?.trim());

  const socialIcons = visibleSocials.length > 0 && (
    <div className="flex space-x-4">
      {visibleSocials.map((s) => {
        const Icon = SOCIAL_ICON_MAP[s.platform] || SOCIAL_ICON_MAP.facebook;
        return (
          <a
            key={s.id}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white transition-colors"
            aria-label={s.platform}
          >
            <Icon className="w-5 h-5" />
          </a>
        );
      })}
    </div>
  );

  return (
    <footer className="bg-[#1F1F1F] text-white pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="" className="h-8 w-auto object-contain" />
              ) : (
                <div className="w-8 h-8 grid grid-cols-2 gap-0.5">
                  <div className="bg-[#F25022]" />
                  <div className="bg-[#7FBA00]" />
                  <div className="bg-[#00A4EF]" />
                  <div className="bg-[#FFB900]" />
                </div>
              )}
              <span className="font-display font-bold text-xl tracking-tight text-white">
                DLSU <span className="text-[#00A4EF]">MSC</span>
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-md mb-8">{tagline}</p>
            <div className="hidden md:block">{socialIcons}</div>
          </div>

          <div className="footer-links-contact">
            <div>
              <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-gray-300 mb-6">
                Quick Links
              </h3>
              <ul className="space-y-4">
                <li>
                  <Link to="/about" className="text-gray-400 hover:text-white text-sm transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Events
                  </Link>
                </li>
                <li>
                  <Link to="/projects" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Projects
                  </Link>
                </li>
                <li>
                  <Link to="/officers" className="text-gray-400 hover:text-white text-sm transition-colors">
                    Officers
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-gray-300 mb-6">
                Contact
              </h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3 text-gray-400 text-sm">
                  <Mail className="w-5 h-5 text-[#00A4EF] shrink-0" />
                  <a href={`mailto:${email}`} className="hover:text-white transition-colors break-all">
                    {email}
                  </a>
                </li>
                <li className="text-gray-400 text-sm leading-relaxed whitespace-pre-line">{address}</li>
              </ul>
              <div className="footer-social-mobile mt-6">{socialIcons}</div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm">
            &copy; {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <div className="flex space-x-6 text-sm text-gray-500">
            <Link to="/admin/login" className="hover:text-white transition-colors">
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
