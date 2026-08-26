import { motion } from 'motion/react';
import {
  Users,
  Calendar,
  FileText,
  Settings,
  ArrowUpRight,
  ArrowRight,
  Home,
  Info,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMembers, useProjects } from '../../hooks/useSupabaseData';

const sections = [
  {
    label: 'Site Settings',
    desc: 'Org name, contact info, social links, logo',
    path: '/admin/settings',
    icon: Settings,
    color: 'bg-gray-800',
  },
  {
    label: 'Home page',
    desc: 'Hero, feature cards, marquee, and banner',
    path: '/admin/home',
    icon: Home,
    color: 'bg-[#00A4EF]',
  },
  {
    label: 'About page',
    desc: 'Story, mission, vision, and core values',
    path: '/admin/about',
    icon: Info,
    color: 'bg-[#007A53]',
  },
  {
    label: 'Members',
    desc: 'Officers and members shown on the public site',
    path: '/admin/members',
    icon: Users,
    color: 'bg-[#00A4EF]',
  },
  {
    label: 'Projects',
    desc: 'Events and portfolio articles — mark completed when ready for the Projects page',
    path: '/admin/projects',
    icon: FileText,
    color: 'bg-[#FFB900]',
  },
];

export default function Dashboard() {
  const { members } = useMembers();
  const { projects } = useProjects();

  const stats = [
    {
      name: 'Active members',
      value: members.filter((m) => m.isActive).length,
      icon: Users,
      color: 'bg-[#00A4EF]',
      link: '/admin/members',
    },
    {
      name: 'Upcoming events',
      value: projects.filter((p) => p.isVisible && p.status === 'upcoming').length,
      icon: Calendar,
      color: 'bg-[#7FBA00]',
      link: '/admin/projects',
    },
    {
      name: 'Portfolio projects',
      value: projects.filter((p) => p.isVisible && p.status === 'completed').length,
      icon: FileText,
      color: 'bg-[#FFB900]',
      link: '/admin/projects',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-display font-bold text-gray-900">Welcome back</h2>
        <p className="text-gray-500 mt-1">Manage content across the MSC website.</p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-6">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow relative overflow-hidden group"
          >
            <div
              className={`absolute top-0 right-0 w-32 h-32 ${stat.color}/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform group-hover:scale-150`}
            />
            <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
              <div className={`p-2 sm:p-3 rounded-xl ${stat.color}/10`}>
                <stat.icon className="w-5 h-5 sm:w-6 sm:h-6 text-gray-800" />
              </div>
              <Link to={stat.link} className="text-gray-400 hover:text-gray-900 transition-colors">
                <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </Link>
            </div>
            <div className="relative z-10">
              <h3 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{stat.value}</h3>
              <p className="text-xs sm:text-sm font-medium text-gray-500 leading-snug">{stat.name}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 min-[431px]:grid-cols-2 gap-3 sm:gap-5">
        {sections.map((s, i) => (
          <motion.div
            key={s.path}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.05 }}
          >
            <Link
              to={s.path}
              className="group block bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-[#00A4EF]/30 transition-all"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`${s.color} w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0`}
                >
                  <s.icon className="text-white" size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-gray-900 group-hover:text-[#00A4EF] transition-colors">
                    {s.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5 leading-snug">{s.desc}</p>
                </div>
                <ArrowRight
                  size={18}
                  className="text-gray-300 group-hover:text-[#00A4EF] transition-colors mt-1"
                />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
