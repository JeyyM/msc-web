import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ExternalLink, Github, ArrowUpRight } from 'lucide-react';
import { useProjects } from '../hooks/useSupabaseData';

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

export default function Projects() {
  const navigate = useNavigate();
  const { projects, loading, error } = useProjects();

  const portfolio = useMemo(
    () => projects.filter((p) => p.isVisible && p.status === 'completed'),
    [projects],
  );

  const featured = portfolio.filter((p) => p.isFeatured);
  const others = portfolio.filter((p) => !p.isFeatured);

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
              <div className="space-y-24 md:space-y-0 relative mb-40">
                {featured.map((project, idx) => {
                  const color = project.color ?? COLORS[idx % COLORS.length];
                  const image = projectCover(project, idx);
                  return (
                    <motion.div
                      key={project.id}
                      initial={{ opacity: 0, y: 50 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-100px' }}
                      className="md:sticky bg-[#111111] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col md:flex-row group cursor-pointer"
                      style={{ top: `calc(8rem + ${idx * 2}rem)` }}
                      onClick={() => navigate(`/projects/${project.id}`)}
                    >
                      <div className="p-10 md:p-16 flex-1 flex flex-col justify-between order-2 md:order-1">
                        <div>
                          <div className="flex items-center gap-4 mb-8">
                            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm font-medium tracking-wide text-gray-300">
                              {project.category}
                            </span>
                          </div>
                          <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 leading-tight group-hover:text-[#00A4EF] transition-colors">
                            {project.title}
                          </h2>
                          <p className="text-gray-400 text-lg leading-relaxed mb-8 max-w-xl">
                            {project.excerpt || project.description}
                          </p>
                          {project.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-8">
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
                        <div className="flex items-center gap-6">
                          <span
                            className="inline-flex items-center gap-2 font-bold text-sm uppercase tracking-wider group-hover:gap-3 transition-all"
                            style={{ color }}
                          >
                            View project <ArrowUpRight className="w-5 h-5" />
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
                      <div className="md:w-[45%] relative h-64 md:h-auto min-h-[300px] order-1 md:order-2 overflow-hidden">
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
                  <h2 className="font-display text-3xl font-bold mb-12 text-gray-300">More Projects</h2>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {others.map((project, idx) => {
                    const color = project.color ?? COLORS[idx % COLORS.length];
                    const image = projectCover(project, idx);
                    return (
                      <motion.div
                        key={project.id}
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="group cursor-pointer bg-[#111111] border border-white/10 rounded-3xl overflow-hidden hover:border-white/20 transition-all"
                        onClick={() => navigate(`/projects/${project.id}`)}
                      >
                        <div className="relative h-48 overflow-hidden">
                          <img
                            src={image}
                            alt=""
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                          <div
                            className="absolute top-0 left-0 w-full h-1"
                            style={{ backgroundColor: color }}
                          />
                        </div>
                        <div className="p-6">
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                            {project.category}
                          </span>
                          <h3 className="font-display text-xl font-bold mt-2 mb-3 group-hover:text-[#00A4EF] transition-colors">
                            {project.title}
                          </h3>
                          <p className="text-gray-500 text-sm line-clamp-3">
                            {project.excerpt || project.description}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
