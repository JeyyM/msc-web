import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { projectsApi } from '../../lib/supabase';
import { useProjects } from '../../hooks/useSupabaseData';
import { LoadingSpinner } from '../../components/admin/AdminUI';
import {
  PROJECT_PAGE_SIZE,
  PROJECT_SORT_OPTIONS,
  type ProjectSortKey,
  filterProjectsBySearch,
  sortProjects,
} from '../../lib/projectListFilters';

export default function AdminProjects() {
  const navigate = useNavigate();
  const { projects, loading, error, refetch } = useProjects();
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ProjectSortKey>('newest');
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => filterProjectsBySearch(projects, search), [projects, search]);
  const sorted = useMemo(() => sortProjects(filtered, sort), [filtered, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PROJECT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => sorted.slice((safePage - 1) * PROJECT_PAGE_SIZE, safePage * PROJECT_PAGE_SIZE),
    [sorted, safePage],
  );

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    setDeletingId(id);
    try {
      await projectsApi.delete(id);
      await refetch();
      setMsg('Deleted.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
      setTimeout(() => setMsg(''), 3000);
    }
  };

  const toggleVisibility = async (id: string, visible: boolean) => {
    try {
      await projectsApi.update(id, { isVisible: !visible });
      await refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update visibility.');
    }
  };

  const toggleCompleted = async (id: string, completed: boolean) => {
    try {
      await projectsApi.update(id, { status: completed ? 'completed' : 'upcoming' });
      await refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-gray-900">Projects</h2>
          <p className="text-gray-500 mt-1">
            Manage all articles here. Unchecked items appear under Events; mark completed to show on the Projects portfolio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/projects/edit/new')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00A4EF] text-white rounded-xl font-medium hover:bg-[#0082be] shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Create new
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl text-sm font-medium bg-red-50 text-red-800 border border-red-100">
          {error}
          {error.includes('column') && (
            <span className="block mt-1 text-xs">
              Run the Projects & Events section at the bottom of schema.sql in Supabase.
            </span>
          )}
        </div>
      )}
      {msg && (
        <div className="px-4 py-3 rounded-xl text-sm font-medium bg-green-50 text-green-800 border border-green-100">
          {msg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, category, location, tags…"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-[#00A4EF] outline-none"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as ProjectSortKey);
            setPage(1);
          }}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white font-medium"
        >
          {PROJECT_SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading..." />
      ) : sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500">
          No projects yet. Create one to get started.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {paginated.map((project) => {
              const cover = project.coverImageUrl || project.imageUrl;
              const isCompleted = project.status === 'completed';
              return (
                <div
                  key={project.id}
                  className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm"
                >
                  {cover && (
                    <div className="h-40 overflow-hidden bg-gray-100">
                      <img src={cover} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-bold text-gray-900 line-clamp-2">{project.title}</h3>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isCompleted
                              ? 'bg-[#FFB900]/20 text-[#9a7200]'
                              : 'bg-[#00A4EF]/10 text-[#00A4EF]'
                          }`}
                        >
                          {isCompleted ? 'Projects page' : 'Events page'}
                        </span>
                        {!project.isVisible && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            Hidden
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mb-3">{project.category}</p>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                      {project.excerpt || project.description}
                    </p>
                    <label className="flex items-center gap-2 mb-4 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCompleted}
                        onChange={() => void toggleCompleted(project.id, !isCompleted)}
                        className="rounded border-gray-300 text-[#FFB900] focus:ring-[#FFB900]"
                      />
                      Mark as completed
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/projects/edit/${project.id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#00A4EF] bg-[#00A4EF]/10 rounded-lg hover:bg-[#00A4EF]/20"
                      >
                        <Edit size={14} /> Edit
                      </button>
                      <a
                        href={`/projects/${project.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                      >
                        <ExternalLink size={14} /> View
                      </a>
                      <button
                        type="button"
                        onClick={() => void toggleVisibility(project.id, project.isVisible)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                      >
                        {project.isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                        {project.isVisible ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === project.id}
                        onClick={() => void handleDelete(project.id, project.title)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-2 rounded-lg border disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-sm text-gray-600">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-2 rounded-lg border disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
