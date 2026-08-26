import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Save,
  ArrowLeft,
  Eye,
  Calendar,
  Tag,
  User,
  Link as LinkIcon,
  Github,
} from 'lucide-react';
import { projectsApi, ACTIVITY_CATEGORY_NAMES } from '../../lib/supabase';
import { EMPTY_TIPTAP_DOC, normalizeTipTapDoc } from '../../lib/richTextContent';
import RichTextEditor from '../../components/RichTextEditor';
import ImageGalleryModal from '../../components/ImageGallery';
import { LoadingSpinner } from '../../components/admin/AdminUI';
import type { Project } from '../../types';

const MS_COLORS = ['#00A4EF', '#7FBA00', '#FFB900', '#F25022'];

const emptyProject: Omit<Project, 'id'> = {
  title: '',
  category: ACTIVITY_CATEGORY_NAMES[0],
  status: 'upcoming',
  imageUrl: '',
  coverImageUrl: '',
  description: '',
  excerpt: '',
  contentJson: EMPTY_TIPTAP_DOC,
  tags: [],
  link: '',
  github: '',
  author: '',
  publishedAt: new Date().toISOString().slice(0, 10),
  dateDisplay: '',
  timeDisplay: '',
  location: '',
  registrationLink: '',
  completedDate: '',
  isFeatured: false,
  isVisible: true,
  displayOrder: 0,
  color: '#00A4EF',
};

export default function AdminProjectArticle() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';

  const [showCoverGallery, setShowCoverGallery] = useState(false);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [project, setProject] = useState<Omit<Project, 'id'>>(emptyProject);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (isNew || !id) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const p = await projectsApi.getById(id);
        if (cancelled) return;
        setProject({
          title: p.title,
          category: p.category,
          status: p.status,
          imageUrl: p.imageUrl,
          coverImageUrl: p.coverImageUrl || p.imageUrl,
          description: p.description,
          excerpt: p.excerpt,
          contentJson: normalizeTipTapDoc(p.contentJson),
          tags: p.tags,
          link: p.link,
          github: p.github,
          author: p.author,
          publishedAt: p.publishedAt ? p.publishedAt.slice(0, 10) : '',
          dateDisplay: p.dateDisplay,
          timeDisplay: p.timeDisplay,
          location: p.location,
          registrationLink: p.registrationLink,
          completedDate: p.completedDate,
          isFeatured: p.isFeatured,
          isVisible: p.isVisible,
          displayOrder: p.displayOrder,
          color: p.color || '#00A4EF',
        });
      } catch (err) {
        if (!cancelled) setMsg(err instanceof Error ? err.message : 'Could not load project.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const handleSave = async () => {
    setMsg('');
    if (!project.title.trim()) {
      setMsg('Error: Title is required');
      return;
    }
    if (!project.category.trim()) {
      setMsg('Error: Category is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...project,
        coverImageUrl: project.coverImageUrl || project.imageUrl,
        imageUrl: project.coverImageUrl || project.imageUrl,
        contentJson: normalizeTipTapDoc(project.contentJson),
        isFeatured: project.status === 'completed' ? project.isFeatured : false,
      };
      if (isNew) {
        const created = await projectsApi.create(payload);
        setMsg('Saved successfully!');
        setTimeout(() => navigate(`/admin/projects/edit/${created.id}`), 800);
      } else if (id) {
        await projectsApi.update(id, payload);
        setMsg('Saved successfully!');
      }
    } catch (err) {
      setMsg(`Error: ${err instanceof Error ? err.message : 'Failed to save'}`);
    } finally {
      setSaving(false);
      setTimeout(() => setMsg(''), 4000);
    }
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !project.tags.includes(tag)) {
      setProject({ ...project, tags: [...project.tags, tag] });
      setTagInput('');
    }
  };

  if (loading) return <LoadingSpinner label="Loading…" />;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/admin/projects')}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-display font-bold text-gray-900">
              {isNew ? 'Create project / event' : 'Edit article'}
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Rich content page with optional event details and portfolio links.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00A4EF] text-white rounded-xl font-semibold hover:bg-[#0082be] disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      {msg && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium ${
            msg.includes('Error')
              ? 'bg-red-50 text-red-800 border border-red-100'
              : 'bg-green-50 text-green-800 border border-green-100'
          }`}
        >
          {msg}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 shadow-sm">
        <h3 className="font-bold text-gray-900">Basic information</h3>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Title *</label>
          <input
            type="text"
            value={project.title}
            onChange={(e) => setProject({ ...project, title: e.target.value })}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Excerpt / summary</label>
          <textarea
            value={project.excerpt}
            onChange={(e) => setProject({ ...project, excerpt: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none resize-none bg-gray-50 focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Category *</label>
            <select
              value={project.category}
              onChange={(e) => setProject({ ...project, category: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
            >
              {project.category &&
                !(ACTIVITY_CATEGORY_NAMES as readonly string[]).includes(project.category) && (
                  <option value={project.category}>{project.category}</option>
                )}
              {ACTIVITY_CATEGORY_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Visibility on public site</label>
            <div className="space-y-3 rounded-xl border border-gray-200 p-4 bg-gray-50/80">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.status === 'completed'}
                  onChange={(e) =>
                    setProject({
                      ...project,
                      status: e.target.checked ? 'completed' : 'upcoming',
                      isFeatured: e.target.checked ? project.isFeatured : false,
                    })
                  }
                  className="mt-0.5 rounded border-gray-300 text-[#FFB900] focus:ring-[#FFB900]"
                />
                <span>
                  <span className="block text-sm font-semibold text-gray-900">Mark as completed</span>
                  <span className="block text-xs text-gray-500 mt-1">
                    When checked, this appears on the Projects portfolio. When unchecked, it appears under Events as an upcoming activity.
                  </span>
                </span>
              </label>
              {project.status === 'completed' && (
                <label className="flex items-start gap-3 cursor-pointer pt-3 border-t border-gray-200">
                  <input
                    type="checkbox"
                    checked={project.isFeatured}
                    onChange={(e) => setProject({ ...project, isFeatured: e.target.checked })}
                    className="mt-0.5 rounded border-gray-300 text-[#00A4EF] focus:ring-[#00A4EF]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">Featured project</span>
                    <span className="block text-xs text-gray-500 mt-1">
                      Shows this project in the large hero card at the top of the Projects page.
                    </span>
                  </span>
                </label>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <User size={16} /> Author
            </label>
            <input
              type="text"
              value={project.author}
              onChange={(e) => setProject({ ...project, author: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <Calendar size={16} /> Published date
            </label>
            <input
              type="date"
              value={project.publishedAt.slice(0, 10)}
              onChange={(e) => setProject({ ...project, publishedAt: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <h4 className="font-bold text-gray-800 mb-3">Event details (optional)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Date display</label>
              <input
                type="text"
                value={project.dateDisplay}
                onChange={(e) => setProject({ ...project, dateDisplay: e.target.value })}
                placeholder="March 15, 2026"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Time display</label>
              <input
                type="text"
                value={project.timeDisplay}
                onChange={(e) => setProject({ ...project, timeDisplay: e.target.value })}
                placeholder="2:00 PM – 5:00 PM"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
              <input
                type="text"
                value={project.location}
                onChange={(e) => setProject({ ...project, location: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Registration link</label>
              <input
                type="url"
                value={project.registrationLink}
                onChange={(e) => setProject({ ...project, registrationLink: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <h4 className="font-bold text-gray-800 mb-3">Portfolio links (optional)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                <LinkIcon size={16} /> Live demo
              </label>
              <input
                type="url"
                value={project.link}
                onChange={(e) => setProject({ ...project, link: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                <Github size={16} /> GitHub
              </label>
              <input
                type="url"
                value={project.github}
                onChange={(e) => setProject({ ...project, github: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none bg-gray-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100">
          <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
            <Tag size={16} /> Tags
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTag();
                }
              }}
              className="flex-1 px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none"
            />
            <button
              type="button"
              onClick={addTag}
              className="px-4 py-2 bg-[#00A4EF] text-white rounded-xl font-medium"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-2 px-3 py-1 bg-[#00A4EF]/10 text-[#00A4EF] rounded-full text-sm font-semibold"
              >
                {tag}
                <button type="button" onClick={() => setProject({ ...project, tags: project.tags.filter((t) => t !== tag) })}>
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Display order</label>
            <input
              type="number"
              value={project.displayOrder}
              onChange={(e) =>
                setProject({ ...project, displayOrder: parseInt(e.target.value, 10) || 0 })
              }
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Accent color</label>
            <div className="flex gap-2 pt-1">
              {MS_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setProject({ ...project, color: c })}
                  className={`w-8 h-8 rounded-full border-2 ${project.color === c ? 'border-gray-900' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 justify-end">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={project.isVisible}
                onChange={(e) => setProject({ ...project, isVisible: e.target.checked })}
              />
              <Eye size={16} /> Visible on public site
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="font-bold text-gray-900 mb-4">Cover image</h3>
        {project.coverImageUrl && (
          <img
            src={project.coverImageUrl}
            alt=""
            className="w-full max-w-md h-48 object-cover rounded-xl mb-4 border border-gray-200"
            referrerPolicy="no-referrer"
          />
        )}
        <button
          type="button"
          onClick={() => setShowCoverGallery(true)}
          className="px-4 py-2 bg-gray-100 rounded-xl font-medium hover:bg-gray-200"
        >
          {project.coverImageUrl ? 'Change cover' : 'Select from gallery'}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <h3 className="font-bold text-gray-900 mb-4">Article content</h3>
        <RichTextEditor
          content={project.contentJson}
          onChange={(contentJson) => setProject({ ...project, contentJson })}
          placeholder="Write the full article, recap, or project write-up…"
        />
      </div>

      {showCoverGallery && (
        <ImageGalleryModal
          isOpen={showCoverGallery}
          onClose={() => setShowCoverGallery(false)}
          currentImageUrl={project.coverImageUrl}
          onSelectImage={(url) => {
            setProject({ ...project, coverImageUrl: url, imageUrl: url });
            setShowCoverGallery(false);
          }}
        />
      )}
    </div>
  );
}
