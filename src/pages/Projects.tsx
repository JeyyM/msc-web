import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ExternalLink, Github, ArrowUpRight, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useProjects } from '../hooks/useSupabaseData';
import { filterProjectsBySearch } from '../lib/projectListFilters';
import type { Project } from '../types';

const COLORS = ['#00A4EF', '#FFB900', '#7FBA00', '#F25022'];

const FALLBACK_COVERS = [
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop',
];

function projectCover(project: { coverImageUrl?: string; imageUrl?: string }, idx: number): string {
  return project.coverImageUrl || project.imageUrl || FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
}

function portfolioPageSize(width: number): number {
  if (width <= 500) return 6;
  if (width <= 888) return 10;
  return 12;
}

function usePortfolioPageSize(): number {
  const [pageSize, setPageSize] = useState(() =>
    typeof window !== 'undefined' ? portfolioPageSize(window.innerWidth) : 12,
  );

  useEffect(() => {
    const onResize = () => setPageSize(portfolioPageSize(window.innerWidth));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return pageSize;
}

function ProjectGridCard({
  project,
  index,
  onNavigate,
}: {
  project: Project;
  index: number;
  onNavigate: (id: string) => void;
}) {
  const color = project.color ?? COLORS[index % COLORS.length];
  const image = projectCover(project, index);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group cursor-pointer bg-[#111111] border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all flex flex-col"
      onClick={() => onNavigate(project.id)}
    >
      <div className="relative h-48 overflow-hidden shrink-0">
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: color }} />
      </div>
      <div className="p-6 flex flex-col flex-1">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
          {project.category}
        </span>
        <h3 className="font-display text-xl font-bold mt-2 mb-3 group-hover:text-[#00A4EF] transition-colors">
          {project.title}
        </h3>
        <p className="text-gray-500 text-sm line-clamp-3 flex-1">
          {project.excerpt || project.description}
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(project.id);
          }}
          className="mt-4 w-full py-2 text-xs font-bold border rounded-xl transition-all duration-300"
          style={{ borderColor: color, color }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = color;
            e.currentTarget.style.color = '#FFFFFF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = color;
          }}
        >
          Learn More
        </button>
      </div>
    </motion.div>
  );
}

export default function Projects() {
  const navigate = useNavigate();
  const { projects, loading, error } = useProjects();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = usePortfolioPageSize();

  const portfolio = useMemo(
    () =>
      projects
        .filter((p) => p.isVisible && p.status === 'completed')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [projects],
  );

  const featured = portfolio.filter((p) => p.isFeatured);
  const others = portfolio.filter((p) => !p.isFeatured);

  const filteredOthers = useMemo(
    () => filterProjectsBySearch(others, search),
    [others, search],
  );

  const totalPages = Math.max(1, Math.ceil(filteredOthers.length / pageSize));
  const page = Math.min(currentPage, totalPages - 1);
  const visibleOthers = filteredOthers.slice(page * pageSize, page * pageSize + pageSize);

  useEffect(() => {
    setCurrentPage((prev) => Math.min(prev, totalPages - 1));
  }, [totalPages, pageSize, search]);

  const goToPage = (idx: number) => setCurrentPage(idx);

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-32 pb-48 relative selection:bg-[#00A4EF] selection:text-white">
      <div className="absolute inset-0 bg-grid-pattern-dark opacity-40 pointer-events-none fixed" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-32"
        >
          <h1 className="font-display text-6xl md:text-8xl font-bold tracking-tighter mb-6">
            Project <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-white">
              Portfolio.
            </span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-400 max-w-2xl font-light">
            Explore innovative solutions built by DLSU Microsoft Student Clubs members using the latest Microsoft technologies.
          </p>
        </motion.div>

        {loading && (
          <div className="flex justify-center items-center py-32">
            <div className="w-10 h-10 border-4 border-white/10 border-t-white/60 rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="max-w-md mx-auto text-center py-16 text-red-400">
            <p className="font-medium">Could not load projects: {error}</p>
          </div>
        )}

        {!loading && !error && portfolio.length === 0 && (
          <div className="text-center py-24 text-gray-500">
            <p className="text-xl font-light">No projects yet. Check back soon!</p>
          </div>
        )}

        {!loading && !error && portfolio.length > 0 && (
          <>
            {featured.length > 0 && (
              <div className="featured-stack mb-40">
                {featured.map((project, idx) => {
                  const color = project.color ?? COLORS[idx % COLORS.length];
                  const image = projectCover(project, idx);
                  return (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 50 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-100px' }}
                      className="featured-stack-card bg-[#111111] border border-white/10 rounded-2xl md:rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-row group cursor-pointer"
                      style={{ ['--stack-i' as string]: idx }}
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <div className="p-5 sm:p-8 md:p-16 flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-center gap-4 mb-3 md:mb-8">
                            <span className="px-2.5 py-1 md:px-4 md:py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] md:text-sm font-medium tracking-wide text-gray-300">
                              {project.category}
                            </span>
                          </div>
                          <h2 className="font-display text-xl sm:text-2xl md:text-5xl font-bold mb-3 md:mb-6 leading-tight group-hover:text-[#00A4EF] transition-colors line-clamp-3 md:line-clamp-none">
                            {project.title}
                          </h2>
                          <p className="text-gray-400 text-sm md:text-lg leading-relaxed mb-4 md:mb-8 max-w-xl line-clamp-3 md:line-clamp-none">
                            {project.excerpt || project.description}
                          </p>
                          {project.tags.length > 0 && (
                            <div className="hidden sm:flex flex-wrap gap-2 mb-4 md:mb-8">
                              {project.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-gray-400"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-4 md:gap-6">
                          <span
                            className="inline-flex items-center gap-1.5 md:gap-2 font-bold text-xs md:text-sm uppercase tracking-wider group-hover:gap-3 transition-all"
                            style={{ color }}
                          >
                            View project <ArrowUpRight className="w-4 h-4 md:w-5 md:h-5" />
                          </span>
                          {project.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-gray-500 hover:text-white transition-colors"
                              aria-label="Live demo"
                            >
                              <ExternalLink className="w-5 h-5" />
                            </a>
                          )}
                          {project.github && (
                            <a
                              href={project.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-gray-500 hover:text-white transition-colors"
                              aria-label="GitHub"
                            >
                              <Github className="w-5 h-5" />
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="w-[38%] sm:w-[42%] md:w-[45%] relative shrink-0 self-stretch min-h-[160px] sm:min-h-[200px] overflow-hidden">
                        <img
                          src={image}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                        <div
                          className="absolute inset-0 opacity-20 mix-blend-overlay"
                          style={{ backgroundColor: color }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {others.length > 0 && (
              <div>
                {featured.length > 0 && (
                  <h2 className="font-display text-3xl font-bold mb-8 text-gray-300">More Projects</h2>
                )}

                <div className="relative mb-10">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(0);
                    }}
                    placeholder="Search projects by title, category, tags…"
                    aria-label="Search projects"
                    className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-[#111111] border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:border-[#00A4EF]/40 focus:ring-1 focus:ring-[#00A4EF]/30 transition-colors"
                  />
                </div>

                {filteredOthers.length === 0 ? (
                  <p className="text-center text-gray-500 py-16">
                    No projects match &ldquo;{search.trim()}&rdquo;.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 min-[501px]:grid-cols-2 min-[889px]:grid-cols-3 gap-8">
                      {visibleOthers.map((project, idx) => (
                        <ProjectGridCard
                          key={project.id}
                          project={project}
                          index={page * pageSize + idx}
                          onNavigate={(id) => navigate(`/projects/${id}`)}
                        />
                      ))}
                    </div>

                    {totalPages > 1 && (
                      <nav
                        className="flex flex-row flex-wrap justify-center items-center gap-2 sm:gap-3 mt-12 pt-8 border-t border-white/10"
                        aria-label="Projects pagination"
                      >
                        <button
                          type="button"
                          onClick={() => goToPage(page - 1)}
                          disabled={page === 0}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-white/10 bg-[#111111] text-white transition-all ${
                            page === 0
                              ? 'opacity-40 cursor-not-allowed'
                              : 'hover:border-[#00A4EF]/30 hover:bg-white/5 active:scale-95'
                          }`}
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Previous
                        </button>

                        <div className="flex items-center gap-2 flex-wrap justify-center">
                          {Array.from({ length: totalPages }).map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => goToPage(idx)}
                              className={`min-w-[2.25rem] h-9 px-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                                page === idx
                                  ? 'bg-[#00A4EF] text-white shadow-sm'
                                  : 'bg-[#111111] text-gray-400 border border-white/10 hover:border-[#00A4EF]/30 hover:text-white'
                              }`}
                              aria-label={`Go to page ${idx + 1}`}
                              aria-current={page === idx ? 'page' : undefined}
                            >
                              {idx + 1}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => goToPage(page + 1)}
                          disabled={page === totalPages - 1}
                          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-white/10 bg-[#111111] text-white transition-all ${
                            page === totalPages - 1
                              ? 'opacity-40 cursor-not-allowed'
                              : 'hover:border-[#00A4EF]/30 hover:bg-white/5 active:scale-95'
                          }`}
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
