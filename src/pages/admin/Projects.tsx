import { useState, useMemo, useEffect, type DragEvent } from 'react';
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
  ChevronUp,
  ChevronDown,
  ExternalLink,
  LayoutGrid,
  List,
  GripVertical,
  Save,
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
import type { Project } from '../../types';

type ViewMode = 'grid' | 'list';

function ProjectActions({
  project,
  deletingId,
  onEdit,
  onToggleVisibility,
  onToggleCompleted,
  onDelete,
  compact = false,
}: {
  project: Project;
  deletingId: string | null;
  onEdit: () => void;
  onToggleVisibility: () => void;
  onToggleCompleted: () => void;
  onDelete: () => void;
  compact?: boolean;
}) {
  const isCompleted = project.status === 'completed';
  const btn = compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm';

  const editBtn = (
    <button
      type="button"
      onClick={onEdit}
      className={`inline-flex items-center gap-1 font-medium text-[#00A4EF] bg-[#00A4EF]/10 rounded-lg hover:bg-[#00A4EF]/20 ${btn}`}
    >
      <Edit size={compact ? 12 : 14} /> Edit
    </button>
  );

  const viewBtn = (
    <a
      href={`/projects/${project.id}`}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1 font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 ${btn}`}
    >
      <ExternalLink size={compact ? 12 : 14} /> View
    </a>
  );

  const hideBtn = (
    <button
      type="button"
      onClick={onToggleVisibility}
      className={`inline-flex items-center gap-1 font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 ${btn}`}
    >
      {project.isVisible ? <EyeOff size={compact ? 12 : 14} /> : <Eye size={compact ? 12 : 14} />}
      {project.isVisible ? 'Hide' : 'Show'}
    </button>
  );

  const deleteBtn = (
    <button
      type="button"
      disabled={deletingId === project.id}
      onClick={onDelete}
      className={`inline-flex items-center gap-1 font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-40 ${btn}`}
    >
      <Trash2 size={compact ? 12 : 14} />
    </button>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editBtn}
        {viewBtn}
        {hideBtn}
        {deleteBtn}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {editBtn}
        {viewBtn}
        {hideBtn}
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 mr-1 text-sm text-gray-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={isCompleted}
            onChange={onToggleCompleted}
            className="rounded border-gray-300 text-[#FFB900] focus:ring-[#FFB900]"
          />
          Completed
        </label>
        {deleteBtn}
      </div>
    </div>
  );
}

function ProjectListRow({
  project,
  index,
  total,
  canReorder,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isDropTarget,
  onDragEnd,
  deletingId,
  onEdit,
  onToggleVisibility,
  onToggleCompleted,
  onDelete,
}: {
  project: Project;
  index: number;
  total: number;
  canReorder: boolean;
  onMove: (dir: -1 | 1) => void;
  onDragStart: () => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: () => void;
  isDragging: boolean;
  isDropTarget: boolean;
  onDragEnd: () => void;
  deletingId: string | null;
  onEdit: () => void;
  onToggleVisibility: () => void;
  onToggleCompleted: () => void;
  onDelete: () => void;
}) {
  const cover = project.coverImageUrl || project.imageUrl;
  const isCompleted = project.status === 'completed';

  return (
    <div
      className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-150 ${
        isDragging
          ? 'opacity-35 scale-[0.99] bg-gray-50'
          : isDropTarget
            ? 'bg-[#00A4EF]/10 shadow-[inset_0_0_0_2px_rgba(0,164,239,0.35)]'
            : 'hover:bg-gray-50'
      }`}
      onDragOver={canReorder ? onDragOver : undefined}
      onDrop={canReorder ? onDrop : undefined}
    >
      {isDropTarget && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#00A4EF] rounded-full"
          aria-hidden
        />
      )}
      {canReorder && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move';
              onDragStart();
            }}
            onDragEnd={onDragEnd}
            className="p-1 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-grab active:cursor-grabbing touch-none"
            aria-label="Drag to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </button>
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              disabled={index <= 0}
              onClick={() => onMove(-1)}
              className="p-0.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Move up"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={index >= total - 1}
              onClick={() => onMove(1)}
              className="p-0.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
              aria-label="Move down"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="h-12 w-16 shrink-0 rounded-lg overflow-hidden bg-gray-100 border border-gray-100">
        {cover ? (
          <img src={cover} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-[10px] font-bold text-gray-400">
            N/A
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-0.5">
          <h3 className="text-sm font-bold text-gray-900 truncate">{project.title}</h3>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
              isCompleted ? 'bg-[#FFB900]/20 text-[#9a7200]' : 'bg-[#00A4EF]/10 text-[#00A4EF]'
            }`}
          >
            {isCompleted ? 'Projects' : 'Events'}
          </span>
          {!project.isVisible && (
            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
              Hidden
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 truncate">{project.category}</p>
        <p className="text-xs text-gray-600 truncate mt-0.5">
          {project.excerpt || project.description}
        </p>
      </div>

      <div className="hidden lg:block shrink-0">
        <ProjectActions
          project={project}
          deletingId={deletingId}
          onEdit={onEdit}
          onToggleVisibility={onToggleVisibility}
          onToggleCompleted={onToggleCompleted}
          onDelete={onDelete}
          compact
        />
      </div>
    </div>
  );
}

export default function AdminProjects() {
  const navigate = useNavigate();
  const { projects, loading, error, refetch } = useProjects();
  const [msg, setMsg] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ProjectSortKey>('order');
  const [view, setView] = useState<ViewMode>('grid');
  const [page, setPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [orderDraft, setOrderDraft] = useState<Project[] | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  const filtered = useMemo(() => filterProjectsBySearch(projects, search), [projects, search]);
  const sorted = useMemo(() => sortProjects(filtered, sort), [filtered, sort]);
  const canReorder = view === 'list' && sort === 'order' && !search.trim();

  useEffect(() => {
    if (!canReorder) {
      setOrderDraft(null);
      setOrderDirty(false);
      setDragIndex(null);
      setDropTargetIndex(null);
      return;
    }
    if (!orderDirty) {
      setOrderDraft(sortProjects(projects, 'order'));
    }
  }, [canReorder, projects, orderDirty]);

  const listSource = canReorder && orderDraft ? orderDraft : sorted;
  const totalPages = Math.max(1, Math.ceil(listSource.length / PROJECT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    if (canReorder) return listSource;
    return listSource.slice((safePage - 1) * PROJECT_PAGE_SIZE, safePage * PROJECT_PAGE_SIZE);
  }, [listSource, canReorder, safePage]);

  const reorderDraft = (from: number, to: number) => {
    if (!canReorder || from === to) return;
    setOrderDraft((prev) => {
      if (!prev) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setOrderDirty(true);
  };

  const moveProject = (index: number, dir: -1 | 1) => {
    reorderDraft(index, index + dir);
  };

  const saveOrder = async () => {
    if (!orderDraft || !orderDirty) return;
    setSavingOrder(true);
    try {
      await Promise.all(orderDraft.map((p, i) => projectsApi.update(p.id, { displayOrder: i })));
      await refetch();
      setOrderDirty(false);
      setMsg('Display order saved.');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not save order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const discardOrder = () => {
    setOrderDraft(sortProjects(projects, 'order'));
    setOrderDirty(false);
    setDragIndex(null);
    setDropTargetIndex(null);
  };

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

  const setViewMode = (mode: ViewMode) => {
    setView(mode);
    if (mode === 'list' && sort !== 'order') {
      setSort('order');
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
        <div className="flex gap-2">
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === 'grid' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <LayoutGrid size={16} />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                view === 'list' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <List size={16} />
              List
            </button>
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
      </div>

      {view === 'list' && !canReorder && (
        <p className="text-xs text-gray-500">
          Reordering is available with <strong>Display order</strong> and no active search.
        </p>
      )}

      {canReorder && orderDirty && (
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-sm text-amber-900 flex-1">You have unsaved order changes.</p>
          <button
            type="button"
            onClick={discardOrder}
            disabled={savingOrder}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={() => void saveOrder()}
            disabled={savingOrder}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#007A53] rounded-lg hover:bg-[#006F4E] disabled:opacity-50"
          >
            <Save size={16} />
            {savingOrder ? 'Saving…' : 'Save order'}
          </button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading..." />
      ) : sorted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500">
          No projects yet. Create one to get started.
        </div>
      ) : view === 'list' ? (
        <>
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm divide-y divide-gray-100">
            {paginated.map((project, idx) => (
              <div key={project.id}>
                <ProjectListRow
                  project={project}
                  index={idx}
                  total={paginated.length}
                  canReorder={canReorder}
                  onMove={(dir) => moveProject(idx, dir)}
                  onDragStart={() => {
                    setDragIndex(idx);
                    setDropTargetIndex(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragIndex !== null && dragIndex !== idx) {
                      setDropTargetIndex(idx);
                    }
                  }}
                  onDrop={() => {
                    if (dragIndex !== null) {
                      reorderDraft(dragIndex, idx);
                    }
                    setDragIndex(null);
                    setDropTargetIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropTargetIndex(null);
                  }}
                  isDragging={dragIndex === idx}
                  isDropTarget={dropTargetIndex === idx && dragIndex !== idx}
                  deletingId={deletingId}
                  onEdit={() => navigate(`/admin/projects/edit/${project.id}`)}
                  onToggleVisibility={() => void toggleVisibility(project.id, project.isVisible)}
                  onToggleCompleted={() =>
                    void toggleCompleted(project.id, project.status === 'completed')
                  }
                  onDelete={() => void handleDelete(project.id, project.title)}
                />
                <div className="lg:hidden px-4 pb-3 -mt-1">
                  <ProjectActions
                    project={project}
                    deletingId={deletingId}
                    onEdit={() => navigate(`/admin/projects/edit/${project.id}`)}
                    onToggleVisibility={() => void toggleVisibility(project.id, project.isVisible)}
                    onToggleCompleted={() =>
                      void toggleCompleted(project.id, project.status === 'completed')
                    }
                    onDelete={() => void handleDelete(project.id, project.title)}
                    compact
                  />
                </div>
              </div>
            ))}
          </div>

          {!canReorder && totalPages > 1 && (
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
      ) : (
        <>
          <div className="grid grid-cols-1 min-[501px]:grid-cols-2 min-[889px]:max-lg:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4">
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
                    <ProjectActions
                      project={project}
                      deletingId={deletingId}
                      onEdit={() => navigate(`/admin/projects/edit/${project.id}`)}
                      onToggleVisibility={() => void toggleVisibility(project.id, project.isVisible)}
                      onToggleCompleted={() => void toggleCompleted(project.id, !isCompleted)}
                      onDelete={() => void handleDelete(project.id, project.title)}
                    />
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
