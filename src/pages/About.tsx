import { motion } from 'motion/react';
import { Target, Eye } from 'lucide-react';
import { useFetch, useFetchSingle } from '../hooks/useSupabase';
import { getPageIcon } from '../lib/pageIcons';
import {
  FALLBACK_ABOUT,
  FALLBACK_CORE_VALUES,
  mergeWithFallback,
  type AboutPage,
  type CoreValue,
} from '../lib/pageContent';

const CACHE_TTL = 5 * 60 * 1000;

function hexWithAlpha(hex: string, alphaHex = '1A'): string {
  const clean = hex.startsWith('#') ? hex : `#${hex}`;
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return `#00A4EF${alphaHex}`;
  return `${clean}${alphaHex}`;
}

export default function About() {
  const { data: aboutRow } = useFetchSingle<AboutPage>('about_page', CACHE_TTL);
  const { data: valueRows } = useFetch<CoreValue>('core_values', {
    order: { column: 'sort_order' },
    cacheTTL: CACHE_TTL,
  });

  const about = mergeWithFallback(aboutRow, FALLBACK_ABOUT);
  const values = valueRows.length > 0 ? valueRows : FALLBACK_CORE_VALUES;

  return (
    <div className="min-h-screen bg-white pt-32 pb-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="about-layout">
          <div className="about-intro lg:sticky lg:top-32 h-fit">
            <motion.h1
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-8xl font-bold tracking-tighter text-gray-900 mb-4 lg:mb-8 leading-[1.1]"
            >
              {about.heading_prefix} <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00A4EF] to-[#7FBA00]">
                {about.heading_accent}
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-base sm:text-lg lg:text-xl xl:text-2xl text-gray-600 leading-relaxed font-light max-w-lg"
            >
              {about.subtitle}
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.8 }}
            className="about-image relative rounded-[2rem] lg:rounded-[2.5rem] overflow-hidden shadow-2xl aspect-video"
          >
            <img
              src={about.image_url}
              alt="DLSU MSC"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#00A4EF]/60 to-transparent mix-blend-multiply" />
          </motion.div>

          <div className="about-rest space-y-16 lg:space-y-32">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                className="h-full bg-[#F8F9FB] p-8 md:p-10 lg:p-16 rounded-[2.5rem] border border-gray-100"
              >
                <div className="flex items-center gap-4 mb-6 lg:mb-8">
                  <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0">
                    <Target className="w-7 h-7 lg:w-8 lg:h-8 text-[#00A4EF]" />
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">
                    {about.mission_title}
                  </h2>
                </div>
                <p className="text-base md:text-lg lg:text-xl text-gray-600 leading-relaxed font-light">
                  {about.mission_body}
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                className="h-full bg-[#1F1F1F] text-white p-8 md:p-10 lg:p-16 rounded-[2.5rem] shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#7FBA00]/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-6 lg:mb-8">
                    <div className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10 shrink-0">
                      <Eye className="w-7 h-7 lg:w-8 lg:h-8 text-[#7FBA00]" />
                    </div>
                    <h2 className="font-display text-2xl md:text-3xl lg:text-4xl font-bold text-white">
                      {about.vision_title}
                    </h2>
                  </div>
                  <p className="text-base md:text-lg lg:text-xl text-gray-300 leading-relaxed font-light">
                    {about.vision_body}
                  </p>
                </div>
              </motion.div>
            </div>

            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-gray-900 mb-8 sm:mb-12">
                Core Values
              </h2>
              <div className="grid grid-cols-2 max-[420px]:grid-cols-1 gap-3 sm:gap-6">
                {values.map((value, idx) => {
                  const Icon = getPageIcon(value.icon_name);
                  const color = value.color || '#00A4EF';
                  return (
                    <motion.div
                      key={value.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1 }}
                      className="bg-white p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-gray-100 hover:shadow-xl transition-all duration-300 group"
                    >
                      <div
                        className="w-10 h-10 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl flex items-center justify-center mb-3 sm:mb-6 group-hover:scale-110 transition-transform duration-300"
                        style={{ backgroundColor: hexWithAlpha(color) }}
                      >
                        <Icon className="w-5 h-5 sm:w-8 sm:h-8" style={{ color }} />
                      </div>
                      <h3 className="font-display text-base sm:text-2xl font-bold text-gray-900 mb-1.5 sm:mb-3">
                        {value.title}
                      </h3>
                      <p className="text-xs sm:text-base text-gray-600 leading-relaxed">
                        {value.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-100px' }}
              whileHover={{ y: -8 }}
              transition={{ duration: 0.3 }}
              className="group bg-[#F8F9FB] p-10 md:p-14 rounded-[2.5rem] border border-gray-100 hover:shadow-2xl hover:shadow-[#00A4EF]/10 transition-shadow duration-500"
            >
              <p className="text-sm font-bold uppercase tracking-wider text-[#00A4EF] mb-3 transition-colors duration-300 group-hover:text-[#007A53]">
                {about.credits_label}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-gray-900 mb-8">
                {about.credits_title}
              </h2>

              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-2xl font-bold text-gray-900 mb-2">
                    {about.credits_heads}
                  </h3>
                  <div className="h-1 w-20 rounded-full bg-[#00A4EF] transition-all duration-500 group-hover:w-36" />
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold text-gray-900 mb-2">
                    {about.credits_devs}
                  </h3>
                  <div className="h-1 w-20 rounded-full bg-[#7FBA00] transition-all duration-500 group-hover:w-36" />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
