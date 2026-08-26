import React from 'react';
import { motion } from 'motion/react';
import { Linkedin, Mail, Github } from 'lucide-react';
import { useMembers } from '../hooks/useSupabaseData';
import { useFetchSingle } from '../hooks/useSupabase';
import {
  FALLBACK_OFFICERS,
  mergeWithFallback,
  type OfficersPage,
} from '../lib/pageContent';
import { committeeLabel, committeeMembersFor, coreMembersList, leaderCards, rowsByTier } from '../lib/officers';

const CACHE_TTL = 5 * 60 * 1000;

const COLORS = ['#00A4EF', '#7FBA00', '#FFB900', '#F25022'];
const ROLE_COLORS = {
  executive: '#F25022',
  operations: '#7FBA00',
  people: '#00A4EF',
  marketing: '#FFB900',
};

function getRoleColor(role: string, fallback: string) {
  const normalizedRole = role.toLowerCase();

  if (
    normalizedRole.includes('president') ||
    normalizedRole.includes('secretary')
  ) {
    return ROLE_COLORS.executive;
  }

  if (
    normalizedRole.includes('organizational') ||
    normalizedRole.includes('research') ||
    normalizedRole.includes('technology') ||
    normalizedRole.includes('internal')
  ) {
    return ROLE_COLORS.operations;
  }

  if (
    normalizedRole.includes('human resources') ||
    normalizedRole.includes('university welfare')
  ) {
    return ROLE_COLORS.people;
  }

  if (
    normalizedRole.includes('external') ||
    normalizedRole.includes('marketing') ||
    normalizedRole.includes('creatives') ||
    normalizedRole.includes('strategies')
  ) {
    return ROLE_COLORS.marketing;
  }

  return fallback;
}

export default function Officers() {
  const { members: rawMembers, loading, error } = useMembers();
  const { data: officersRow } = useFetchSingle<OfficersPage>('officers_page', CACHE_TTL);
  const page = mergeWithFallback(officersRow, FALLBACK_OFFICERS);

  const leaders = leaderCards(rawMembers);
  const coreMembers = coreMembersList(rawMembers);
  const officerRows = rowsByTier(leaders).map((row) =>
    row.map((m, idx) => ({
      id: m.id,
      name: m.fullName,
      role: m.role,
      committee: committeeLabel(m.committee, m.category),
      category: m.category,
      image: m.imageUrl,
      color: getRoleColor(m.role, m.color ?? COLORS[idx % COLORS.length]),
      members: committeeMembersFor(m, rawMembers).map((member) => ({
        id: member.id,
        name: member.fullName,
        role: member.role,
      })),
    })),
  );
  const officers = officerRows.flat();

  return (
    <div className="relative min-h-screen bg-white pt-32 pb-32 overflow-hidden">
      <motion.div
        animate={{ y: [0, 28, 0], x: [0, -20, 0], rotate: [0, -8, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-80 -right-28 h-[28rem] w-[28rem] rounded-full bg-[#7FBA00]/12 blur-3xl"
      />
      <motion.div
        animate={{ y: [0, -18, 0], scale: [1, 1.08, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-20 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#FFB900]/12 blur-3xl"
      />
      <motion.div
        animate={{ y: [0, -18, 0], rotate: [12, 28, 12] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute left-[8%] top-48 h-20 w-20 rounded-2xl border-2 border-[#F25022]/70 bg-[#F25022]/5 shadow-xl shadow-[#F25022]/15"
      />
      <motion.div
        animate={{ y: [0, 22, 0], rotate: [-10, -24, -10] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute right-[12%] top-[34rem] h-28 w-28 rounded-3xl border-2 border-[#00A4EF]/70 bg-[#00A4EF]/5 shadow-xl shadow-[#00A4EF]/15"
      />
      <motion.div
        animate={{ x: [0, 18, 0], y: [0, -12, 0], rotate: [8, -8, 8] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-44 left-[14%] h-24 w-24 rounded-2xl border-2 border-[#7FBA00]/70 bg-[#7FBA00]/5 shadow-xl shadow-[#7FBA00]/15"
      />
      <motion.div
        animate={{ x: [0, -14, 0], y: [0, 14, 0], rotate: [-16, 4, -16] }}
        transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute bottom-24 right-[18%] h-16 w-16 rounded-xl border-2 border-[#FFB900]/80 bg-[#FFB900]/5 shadow-xl shadow-[#FFB900]/15"
      />
      <div className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-30" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-3xl mx-auto mb-24"
        >
          <h1 className="font-display text-5xl md:text-7xl font-bold text-gray-900 mb-6 tracking-tight">
            {page.heading_prefix}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00A4EF] to-[#FFB900]">
              {page.heading_accent}
            </span>
          </h1>
          <p className="text-xl text-gray-600 leading-relaxed font-light">
            {page.subtitle}
          </p>
        </motion.div>

        {/* Loading state */}
        {loading && (
          <div className="flex justify-center items-center py-32">
            <div className="w-10 h-10 border-4 border-[#00A4EF]/20 border-t-[#00A4EF] rounded-full animate-spin" />
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="max-w-md mx-auto text-center py-16 text-red-500">
            <p className="font-medium">Could not load members: {error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && officers.length === 0 && (
          <div className="text-center py-24 text-gray-400">
            <p className="text-xl font-light">No members to show right now.</p>
          </div>
        )}

        {!loading && !error && officers.length > 0 && (
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-8">
            {officerRows.map((row, rowIndex) => {
              const rowStart = officerRows.slice(0, rowIndex).reduce((sum, r) => sum + r.length, 0);
              const isCommitteeHeadRow = row[0]?.category === 'Committee Head';
              const nextRow = officerRows[rowIndex + 1];
              const isLastExecBoardRow =
                row[0]?.category === 'Executive Board' &&
                (!nextRow || nextRow[0]?.category !== 'Executive Board');

              return (
                <React.Fragment key={row.map((officer) => officer.id).join('-')}>
              <div
                className={`flex w-full flex-wrap justify-center gap-8 ${
                  isCommitteeHeadRow ? 'mt-10 pt-10 border-t border-gray-200/80 w-full' : ''
                }`}
              >
            {row.map((officer, idx) => (
                    <motion.div
                      key={officer.id}
                      initial={{ opacity: 0, y: 50 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-50px" }}
                      transition={{ delay: Math.min((rowStart + idx) * 0.08, 0.4), duration: 0.6 }}
                      className="max-[512px]:w-[calc(50%-1rem)] max-[512px]:max-w-none w-full max-w-[18rem] sm:w-[calc(50%-1rem)] sm:max-w-none lg:w-[calc(25%-1.5rem)]"
                    >
                      <div className="mb-3 flex min-h-10 items-end justify-center text-center">
                        <h3
                          className="font-display text-sm font-bold uppercase tracking-wider"
                          style={{ color: officer.color }}
                        >
                          {officer.committee}
                        </h3>
                      </div>

                      <div className="group relative aspect-[3/4] overflow-hidden rounded-[2rem] shadow-xl shadow-gray-900/10">
                        {officer.image ? (
                          <img
                            src={officer.image}
                            alt={officer.name}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-gray-200" />
                        )}
                        
                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-85 group-hover:opacity-90 transition-opacity duration-500" />
                        <div
                          className="absolute inset-x-0 top-0 h-1.5"
                          style={{ backgroundColor: officer.color }}
                        />
                        
                        {/* Content */}
                        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                          <div className="flex min-h-[6.5rem] flex-col justify-end transition-transform duration-500 group-hover:-translate-y-12">
                            <span 
                              className="w-fit px-2.5 py-1 rounded-full text-white text-[10px] font-bold tracking-wider uppercase mb-2 shadow-sm"
                              style={{ backgroundColor: officer.color }}
                            >
                              {officer.role}
                            </span>
                            <h3 className="font-display text-2xl font-bold text-white leading-tight">{officer.name}</h3>
                          </div>

                          <div className="absolute inset-x-6 sm:inset-x-8 bottom-6 sm:bottom-8 flex gap-4 border-t border-white/20 pt-4 opacity-0 translate-y-3 pointer-events-none transition-all duration-500 group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto">
                            <a href="#" className="text-white/70 hover:text-white transition-colors">
                              <Linkedin className="w-5 h-5" />
                            </a>
                            <a href="#" className="text-white/70 hover:text-white transition-colors">
                              <Github className="w-5 h-5" />
                            </a>
                            <a href="#" className="text-white/70 hover:text-white transition-colors">
                              <Mail className="w-5 h-5" />
                            </a>
                          </div>
                        </div>
                      </div>

                      {officer.category === 'Committee Head' && (
                      <div className="mt-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                          <div className="mb-3 flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: officer.color }}
                            />
                            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                              Executives
                            </h4>
                          </div>

                          {officer.members.length > 0 ? (
                            <ul className="space-y-3">
                              {officer.members.map(member => (
                                <li key={member.id}>
                                  <p className="text-sm font-bold leading-tight text-gray-900">{member.name}</p>
                                  <p className="mt-0.5 text-xs leading-snug text-gray-500">{member.role}</p>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-gray-400">No executives listed.</p>
                          )}
                        </div>
                      )}
                    </motion.div>
            ))}
              </div>

              {isLastExecBoardRow && coreMembers.length > 0 && (
                <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F25022]" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">Core members</h4>
                  </div>
                  <ul className="space-y-3">
                    {coreMembers.map((member) => (
                      <li key={member.id}>
                        <p className="text-sm font-bold leading-tight text-gray-900">{member.fullName}</p>
                        <p className="mt-0.5 text-xs leading-snug text-gray-500">{member.role}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
