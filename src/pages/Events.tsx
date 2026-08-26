import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { useProjects } from '../hooks/useSupabaseData';
import type { Project } from '../types';

const COLORS = ['#00A4EF', '#FFB900', '#7FBA00', '#F25022'];

const FALLBACK_COVERS = [
  'https://images.unsplash.com/photo-1517245386807-bb43d82cef5d?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop',
];

function eventCover(event: { coverImageUrl?: string; imageUrl?: string }, idx: number): string {
  return event.coverImageUrl || event.imageUrl || FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
}

function eventDateLabel(item: Project): string {
  if (item.dateDisplay) return item.dateDisplay;
  if (!item.publishedAt) return '';
  const d = new Date(item.publishedAt);
  if (Number.isNaN(d.getTime())) return item.publishedAt;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function eventTimeLabel(item: Project): string {
  return item.timeDisplay || '';
}

export default function Events() {
  const navigate = useNavigate();
  const { projects, loading, error } = useProjects();
  const [currentPage, setCurrentPage] = useState(0);
  const [direction, setDirection] = useState(0);
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  const upcoming = useMemo(
    () =>
      projects
        .filter((p) => p.isVisible && p.status === 'upcoming')
        .map((p, idx) => ({
          ...p,
          color: p.color || COLORS[idx % COLORS.length],
        })),
    [projects],
  );

  const itemsPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(upcoming.length / itemsPerPage));
  const page = Math.min(currentPage, totalPages - 1);
  const startIndex = page * itemsPerPage;
  const visibleEvents = upcoming.slice(startIndex, startIndex + itemsPerPage);

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setDirection(1);
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentPage > 0) {
      setDirection(-1);
      setCurrentPage((prev) => prev - 1);
    }
  };

  const carouselVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 100 : -100,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 100 : -100,
      opacity: 0,
    }),
  };

  return (
    <div className="bg-[#F8F9FB] min-h-screen pt-32 pb-16 px-4 md:px-8 lg:px-16 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="text-center max-w-3xl mx-auto mb-16"
      >
        <h1 className="text-4xl md:text-5xl font-extrabold text-[#1F1F1F] tracking-tight">
          Upcoming{' '}
          <span className="bg-gradient-to-r from-[#00A4EF] to-[#7FBA00] bg-clip-text text-transparent">
            Events
          </span>
        </h1>
        <p className="text-[#5F6B7A] text-lg font-light mt-4">
          Discover opportunities to learn, network, and build alongside the DLSU Microsoft Student Clubs community.
        </p>
      </motion.div>

      {loading && (
        <div className="flex justify-center py-24">
          <div className="w-10 h-10 border-4 border-[#00A4EF]/20 border-t-[#00A4EF] rounded-full animate-spin" />
        </div>
      )}

      {error && (
        <p className="text-center text-red-600 font-medium py-16">Could not load events: {error}</p>
      )}

      {!loading && !error && upcoming.length === 0 && (
        <p className="text-center text-[#5F6B7A] text-lg py-16">
          No upcoming events right now. Check back soon!
        </p>
      )}

      {!loading && !error && upcoming.length > 0 && (
        <div className="max-w-7xl mx-auto relative px-4 md:px-12">
          {upcoming.length > 3 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentPage === 0}
                className={`absolute left-0 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white shadow-md border border-[#EDEFF3] flex items-center justify-center transition-all ${
                  currentPage === 0
                    ? 'opacity-30 cursor-not-allowed'
                    : 'hover:bg-gray-50 hover:scale-105 active:scale-95'
                }`}
                aria-label="Previous events"
              >
                <ChevronLeft className="w-6 h-6 text-[#1F1F1F]" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={currentPage === totalPages - 1}
                className={`absolute right-0 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-full bg-white shadow-md border border-[#EDEFF3] flex items-center justify-center transition-all ${
                  currentPage === totalPages - 1
                    ? 'opacity-30 cursor-not-allowed'
                    : 'hover:bg-gray-50 hover:scale-105 active:scale-95'
                }`}
                aria-label="Next events"
              >
                <ChevronRight className="w-6 h-6 text-[#1F1F1F]" />
              </button>
            </>
          )}

          <div className="overflow-hidden py-4">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={currentPage}
                custom={direction}
                variants={carouselVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.4, ease: 'easeInOut' }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
              >
                {visibleEvents.map((event, idx) => {
                  const image = eventCover(event, startIndex + idx);
                  return (
                    <div
                      key={event.id}
                      className="flex bg-white rounded-2xl shadow-md border border-[#EDEFF3] hover:shadow-xl hover:scale-[1.01] transition-all duration-300 overflow-hidden h-[250px] relative group"
                    >
                      <div className="w-1.5 shrink-0" style={{ backgroundColor: event.color }} />
                      <div className="w-[38%] relative h-full shrink-0 overflow-hidden bg-gray-100">
                        <img
                          src={image}
                          alt=""
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="flex-1 p-4 flex flex-col justify-between h-full overflow-hidden">
                        <div>
                          <span
                            className="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider text-white uppercase mb-1.5"
                            style={{ backgroundColor: event.color }}
                          >
                            {event.category}
                          </span>
                          <h3 className="font-bold text-sm md:text-base text-[#1F1F1F] line-clamp-2 leading-snug">
                            {event.title}
                          </h3>
                          <p className="text-xs text-[#5F6B7A] line-clamp-3 mt-1 leading-relaxed">
                            {event.excerpt || event.description}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <div className="space-y-0.5 mb-2">
                            {eventDateLabel(event) && (
                              <div className="flex items-center gap-1.5 text-[10px] text-[#5F6B7A]">
                                <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: event.color }} />
                                <span className="truncate font-medium">{eventDateLabel(event)}</span>
                              </div>
                            )}
                            {eventTimeLabel(event) && (
                              <div className="flex items-center gap-1.5 text-[10px] text-[#5F6B7A]">
                                <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: event.color }} />
                                <span className="truncate font-medium">{eventTimeLabel(event)}</span>
                              </div>
                            )}
                            {event.location && (
                              <div className="flex items-center gap-1.5 text-[10px] text-[#5F6B7A]">
                                <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: event.color }} />
                                <span className="truncate font-medium">{event.location}</span>
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${event.id}`)}
                            className="w-full py-1.5 text-xs font-bold border rounded-xl transition-all duration-300"
                            style={{
                              borderColor: event.color,
                              backgroundColor: hoveredButton === event.id ? event.color : 'transparent',
                              color: hoveredButton === event.id ? '#FFFFFF' : event.color,
                            }}
                            onMouseEnter={() => setHoveredButton(event.id)}
                            onMouseLeave={() => setHoveredButton(null)}
                          >
                            Learn More
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setDirection(idx > currentPage ? 1 : -1);
                    setCurrentPage(idx);
                  }}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                    currentPage === idx ? 'bg-[#00A4EF] scale-110' : 'bg-[#EDEFF3]'
                  }`}
                  aria-label={`Go to set ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
