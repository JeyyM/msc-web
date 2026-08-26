import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  User,
  Tag,
  ExternalLink,
  Github,
  Share2,
  Check,
} from 'lucide-react';
import { useEditor, EditorContent } from '@tiptap/react';
import { useEffect, useState } from 'react';
import { projectsApi } from '../lib/supabase';
import { createRichTextExtensions } from '../lib/richTextExtensions';
import { EMPTY_TIPTAP_DOC, normalizeTipTapDoc, isSubstantialTipTapDoc } from '../lib/richTextContent';
import type { Project } from '../types';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await projectsApi.getById(id);
        if (!cancelled) setProject(data);
      } catch {
        if (!cancelled) setProject(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const editor = useEditor({
    extensions: createRichTextExtensions({ openOnClick: true }),
    immediatelyRender: false,
    editable: false,
    content: EMPTY_TIPTAP_DOC,
    editorProps: {
      attributes: {
        class: 'prose prose-lg max-w-none focus:outline-none min-h-0',
      },
    },
  });

  useEffect(() => {
    if (editor && project) {
      editor.commands.setContent(normalizeTipTapDoc(project.contentJson));
    }
  }, [editor, project]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] pt-32 flex justify-center">
        <div className="w-10 h-10 border-4 border-[#00A4EF]/20 border-t-[#00A4EF] rounded-full animate-spin" />
      </div>
    );
  }

  if (!project || !project.isVisible) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] pt-32 flex items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Not found</h2>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-6 py-3 bg-[#00A4EF] text-white rounded-xl font-semibold hover:bg-[#0082be]"
          >
            Back to Projects & Events
          </button>
        </div>
      </div>
    );
  }

  const backPath = project.status === 'upcoming' ? '/events' : '/projects';
  const backLabel = project.status === 'upcoming' ? 'Back to Events' : 'Back to Projects';
  const cover = project.coverImageUrl || project.imageUrl;
  const accent = project.color || '#00A4EF';
  const lead = project.excerpt || project.description;
  const showLead = Boolean(lead) && !isSubstantialTipTapDoc(project.contentJson);

  return (
    <div className="min-h-screen bg-[#F8F9FB]">
      {cover ? (
        <div className="relative h-80 md:h-96 overflow-hidden pt-20">
          <img
            src={cover}
            alt=""
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute top-24 left-4 right-4 md:left-8 md:right-8 flex justify-between items-start">
            <button
              type="button"
              onClick={() => navigate(backPath)}
              className="flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur-sm text-gray-900 rounded-xl font-semibold hover:bg-white shadow-lg"
            >
              <ArrowLeft size={18} />
              Back
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold shadow-lg backdrop-blur-sm ${
                copied ? 'bg-[#7FBA00] text-white' : 'bg-white/90 text-gray-900 hover:bg-white'
              }`}
            >
              {copied ? <Check size={18} /> : <Share2 size={18} />}
              {copied ? 'Copied!' : 'Share'}
            </button>
          </div>
          <div className="absolute bottom-6 left-6 flex flex-wrap gap-2">
            <span
              className="text-xs font-bold px-3 py-1.5 rounded-full text-white shadow"
              style={{ backgroundColor: accent }}
            >
              {project.category}
            </span>
            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-full shadow ${
                project.status === 'upcoming' ? 'bg-[#00A4EF] text-white' : 'bg-[#7FBA00] text-white'
              }`}
            >
              {project.status === 'upcoming' ? 'Upcoming' : 'Completed'}
            </span>
          </div>
        </div>
      ) : (
        <div className="pt-32 px-4 md:px-8 max-w-4xl mx-auto">
          <button
            type="button"
            onClick={() => navigate(backPath)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium"
          >
            <ArrowLeft size={18} />
            {backLabel}
          </button>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          {!cover && (
            <div className="flex flex-wrap gap-2 mb-4">
              <span
                className="text-xs font-bold px-3 py-1.5 rounded-full text-white"
                style={{ backgroundColor: accent }}
              >
                {project.category}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                  project.status === 'upcoming' ? 'bg-[#00A4EF]/10 text-[#00A4EF]' : 'bg-[#7FBA00]/10 text-[#5a8f00]'
                }`}
              >
                {project.status === 'upcoming' ? 'Upcoming' : 'Completed'}
              </span>
            </div>
          )}

          <h1 className="font-display text-3xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
            {project.title}
          </h1>

          {showLead && (
            <p className="text-xl text-gray-600 leading-relaxed mb-6">{lead}</p>
          )}

          <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-6">
            {project.author && (
              <span className="flex items-center gap-2">
                <User size={16} /> {project.author}
              </span>
            )}
            {project.publishedAt && (
              <span className="flex items-center gap-2">
                <Calendar size={16} />
                {new Date(project.publishedAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            )}
          </div>

          {project.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium"
                >
                  <Tag size={14} />
                  {tag}
                </span>
              ))}
            </div>
          )}

          {(project.dateDisplay ||
            project.timeDisplay ||
            project.location ||
            project.registrationLink) && (
            <div className="rounded-2xl border border-[#00A4EF]/20 bg-gradient-to-br from-[#00A4EF]/5 to-[#7FBA00]/5 p-6 mb-8">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Event details</h2>
              <div className="space-y-3 text-gray-700">
                {project.dateDisplay && (
                  <p className="flex items-center gap-3">
                    <Calendar size={18} className="text-[#00A4EF] shrink-0" />
                    {project.dateDisplay}
                  </p>
                )}
                {project.timeDisplay && (
                  <p className="flex items-center gap-3">
                    <Clock size={18} className="text-[#00A4EF] shrink-0" />
                    {project.timeDisplay}
                  </p>
                )}
                {project.location && (
                  <p className="flex items-center gap-3">
                    <MapPin size={18} className="text-[#00A4EF] shrink-0" />
                    {project.location}
                  </p>
                )}
              </div>
              {project.registrationLink && project.status === 'upcoming' && (
                <a
                  href={project.registrationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-5 px-6 py-3 bg-[#00A4EF] text-white rounded-xl font-semibold hover:bg-[#0082be] transition-colors"
                >
                  Register <ExternalLink size={16} />
                </a>
              )}
            </div>
          )}

          {(project.link || project.github) && (
            <div className="flex flex-wrap gap-3 mb-8">
              {project.link && (
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white font-medium text-gray-800 hover:border-[#00A4EF] hover:text-[#00A4EF]"
                >
                  <ExternalLink size={16} /> Live demo
                </a>
              )}
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white font-medium text-gray-800 hover:border-[#00A4EF] hover:text-[#00A4EF]"
                >
                  <Github size={16} /> GitHub
                </a>
              )}
            </div>
          )}

          <div className="project-article-content bg-white rounded-2xl border border-gray-100 p-6 md:p-10 shadow-sm">
            {editor ? (
              <EditorContent editor={editor} />
            ) : (
              <p className="text-gray-500">Loading article…</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
