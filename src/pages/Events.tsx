import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, MapPin, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { useProjects } from '../hooks/useSupabaseData';
import type { Project } from '../types';

const COLORS = ['#00A4EF', '#FFB900', '#7FBA00', '#F25022'];
const ITEMS_PER_COLUMN = 8;
const ITEMS_PER_PAGE = ITEMS_PER_COLUMN * 2;

const FALLBACK_COVERS = [
  'https://images.unsplash.com/photo-1517245386807-bb43d82cef5d?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop',
];

type EventItem = Project & { color: string };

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

function EventCard({
  event,
  index,
  hoveredButton,
  onHover,
  onLeave,
  onNavigate,
}: {
  event: EventItem;
  index: number;
  hoveredButton: string | null;
  onHover: (id: string) => void;
  onLeave: () => void;
  onNavigate: (id: string) => void;
}) {
  const image = eventCover(event, index);

  return (
    <div className="event-card flex flex-col max-[400px]:flex-col min-[401px]:flex-row bg-white rounded-2xl shadow-md border border-[#EDEFF3] hover:shadow-xl hover:scale-[1.01] transition-all duration-300 overflow-hidden h-auto min-[401px]:h-[250px] relative group">
      <div
        className="hidden max-[400px]:block h-1 w-full shrink-0"
        style={{ backgroundColor: event.color }}
      />
      <div className="hidden min-[401px]:block w-1.5 shrink-0" style={{ backgroundColor: event.color }} />
      <div className="w-full aspect-video max-[400px]:aspect-[16/9] min-[401px]:aspect-auto min-[401px]:w-[38%] relative min-[401px]:h-full shrink-0 overflow-hidden bg-gray-100">
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="flex-1 p-4 flex flex-col justify-between min-[401px]:h-full overflow-hidden">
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
                <span className="font-medium max-[400px]:line-clamp-2 min-[401px]:truncate">
                  {event.location}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate(event.id)}
            className="w-full py-1.5 text-xs font-bold border rounded-xl transition-all duration-300"
            style={{
              borderColor: event.color,
              backgroundColor: hoveredButton === event.id ? event.color : 'transparent',
              color: hoveredButton === event.id ? '#FFFFFF' : event.color,
            }}
            onMouseEnter={() => onHover(event.id)}
            onMouseLeave={onLeave}
          >
            Learn More
          </button>
        </div>
      </div>
    </div>
  );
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

  const totalPages = Math.max(1, Math.ceil(upcoming.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages - 1);
  const startIndex = page * ITEMS_PER_PAGE;
  const visibleEvents = upcoming.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const goToPage = (idx: number) => {
    setDirection(idx > currentPage ? 1 : -1);
    setCurrentPage(idx);
  };

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      goToPage(currentPage + 1);
    }
  };

  const handlePrev = () => {
    if (currentPage > 0) {
      goToPage(currentPage - 1);
    }
  };

  const pageVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 40 : -40,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir < 0 ? 40 : -40,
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
        <div className="max-w-7xl mx-auto">
          <div className="overflow-hidden py-4">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={currentPage}
                custom={direction}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="grid grid-cols-1 md:grid-cols-2 gap-6 auto-rows-fr"
              >
                {visibleEvents.map((event, idx) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    index={startIndex + idx}
                    hoveredButton={hoveredButton}
                    onHover={setHoveredButton}
                    onLeave={() => setHoveredButton(null)}
                    onNavigate={(id) => navigate(`/projects/${id}`)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          {totalPages > 1 && (
            <nav
              className="flex flex-col sm:flex-row justify-center items-center gap-4 mt-10 pt-6 border-t border-[#EDEFF3]"
              aria-label="Events pagination"
            >
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentPage === 0}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-[#EDEFF3] bg-white transition-all ${
                  currentPage === 0
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:bg-gray-50 hover:border-[#00A4EF]/30 active:scale-95'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => goToPage(idx)}
                    className={`min-w-[2.25rem] h-9 px-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                      currentPage === idx
                        ? 'bg-[#00A4EF] text-white shadow-sm'
                        : 'bg-white text-[#5F6B7A] border border-[#EDEFF3] hover:border-[#00A4EF]/30 hover:text-[#1F1F1F]'
                    }`}
                    aria-label={`Go to page ${idx + 1}`}
                    aria-current={currentPage === idx ? 'page' : undefined}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                disabled={currentPage === totalPages - 1}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-[#EDEFF3] bg-white transition-all ${
                  currentPage === totalPages - 1
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:bg-gray-50 hover:border-[#00A4EF]/30 active:scale-95'
                }`}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
