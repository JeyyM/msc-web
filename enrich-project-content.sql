-- Enrich existing projects with cover images (Unsplash) and full TipTap article bodies.
-- Self-contained — run the whole file in Supabase SQL Editor (safe to re-run).

-- ─── Step 0: Required columns (skip if you already ran seed-stock-projects.sql) ─
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS excerpt TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS content_json JSONB DEFAULT '{"type":"doc","content":[]}'::jsonb,
  ADD COLUMN IF NOT EXISTS author TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS date_display TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS time_display TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS location TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS registration_link TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_date TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  ALTER TABLE public.projects ALTER COLUMN article_id DROP DEFAULT;
  ALTER TABLE public.projects ALTER COLUMN article_id DROP NOT NULL;
EXCEPTION
  WHEN undefined_column THEN NULL;
END $$;

INSERT INTO public.project_categories (name)
SELECT n FROM unnest(ARRAY[
  'General Assembly', 'Workshop', 'Seminar', 'Hackathon', 'Masterclass',
  'Outreach', 'Community Service', 'Partnership', 'Team Building',
  'Fundraiser', 'Advocacy', 'Training', 'Awareness Campaign',
  'Competition', 'Social Event', 'Other'
]::text[]) AS n
WHERE NOT EXISTS (SELECT 1 FROM public.project_categories pc WHERE pc.name = n);

-- ─── AI Study Buddy ───────────────────────────────────────────────────────────
UPDATE public.projects
SET
  excerpt = 'An intelligent study assistant powered by Azure OpenAI — personalized quizzes, lecture summaries, and course Q&A for DLSU students.',
  author = 'MSC AI Committee',
  cover_image_url = COALESCE(NULLIF(cover_image_url, ''), 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop'),
  image_url = COALESCE(NULLIF(image_url, ''), 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop'),
  content_json = '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Project overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"AI Study Buddy helps DLSU students study smarter with Azure OpenAI — right inside a familiar web app."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"What it does"}]},{"type":"paragraph","content":[{"type":"text","text":"The assistant combines "},{"type":"text","marks":[{"type":"bold"}],"text":"personalized quiz generation"},{"type":"text","text":", "},{"type":"text","marks":[{"type":"italic"}],"text":"lecture note summarization"},{"type":"text","text":", and a "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://azure.microsoft.com/en-us/products/ai-services/openai-service","target":"_blank"}}],"text":"Azure OpenAI"},{"type":"text","text":" chat interface tuned for DLSU course contexts."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Core features"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Upload PDFs or paste notes to generate chapter summaries"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Adaptive multiple-choice and short-answer quizzes"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Course-aware Q&A with citation snippets from uploaded materials"}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Build timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Research & UX interviews with MSC members (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"FastAPI + React prototype with Azure OpenAI (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Beta launch at MSC General Assembly (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"We wanted a study tool built by students, for students — not another generic chatbot.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC AI Committee"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&auto=format&fit=crop","alt":"Students collaborating on laptops"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Members testing the quiz generator during an MSC workshop."}]}]}'::jsonb
WHERE title ILIKE '%AI Study Buddy%';

-- ─── Cloud Enrollment System ──────────────────────────────────────────────────
UPDATE public.projects
SET
  excerpt = 'A cloud-native enrollment portal streamlining subject enlistment, waitlists, and admin reporting for student organizations.',
  author = 'Web & Cloud Committee',
  cover_image_url = COALESCE(NULLIF(cover_image_url, ''), 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop'),
  image_url = COALESCE(NULLIF(image_url, ''), 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop'),
  content_json = '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Cloud Enrollment System"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Modernizing enlistment workflows with React, Supabase, and role-based admin tools."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Problem & solution"}]},{"type":"paragraph","content":[{"type":"text","text":"Manual spreadsheets caused bottlenecks every enlistment week. We shipped a "},{"type":"text","marks":[{"type":"bold"}],"text":"single source of truth"},{"type":"text","text":" with automated waitlists, email notifications, and exportable reports for officers."}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Student self-service enlistment with real-time slot counts"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Admin dashboard for officers with audit logs"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Supabase Row Level Security for secure multi-role access"}]}]}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop","alt":"Analytics dashboard on a laptop"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Officers review enlistment analytics before General Assembly."}]}]}'::jsonb
WHERE title ILIKE '%Cloud Enrollment%';

-- ─── Default cover for any project still missing images (random Unsplash) ─────
UPDATE public.projects
SET
  cover_image_url = 'https://picsum.photos/seed/msc-project/1200/675',
  image_url = 'https://picsum.photos/seed/msc-project/1200/675'
WHERE COALESCE(cover_image_url, '') = ''
  AND COALESCE(image_url, '') = '';

-- ─── Backfill sparse content_json (single paragraph only) from description ────
UPDATE public.projects p
SET content_json = jsonb_build_object(
  'type', 'doc',
  'content', jsonb_build_array(
    jsonb_build_object('type', 'heading', 'attrs', jsonb_build_object('level', 1, 'textAlign', 'center'), 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', 'About this project'))),
    jsonb_build_object('type', 'paragraph', 'attrs', jsonb_build_object('textAlign', 'center'), 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', COALESCE(NULLIF(p.excerpt, ''), p.description, '')))),
    jsonb_build_object('type', 'heading', 'attrs', jsonb_build_object('level', 2), 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', 'Summary'))),
    jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', COALESCE(p.description, '')))),
    jsonb_build_object('type', 'image', 'attrs', jsonb_build_object('src', 'https://picsum.photos/seed/msc-' || replace(p.id::text, '-', '') || '/1000/560', 'alt', 'Project photo')),
    jsonb_build_object('type', 'blockquote', 'content', jsonb_build_array(jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', 'Built by DLSU Microsoft Student Clubs members.')))))
  )
)
WHERE p.title NOT ILIKE '%AI Study Buddy%'
  AND p.title NOT ILIKE '%Cloud Enrollment%'
  AND (
    p.content_json IS NULL
    OR p.content_json = '{"type":"doc","content":[]}'::jsonb
    OR jsonb_array_length(COALESCE(p.content_json->'content', '[]'::jsonb)) <= 1
  )
  AND COALESCE(p.description, '') <> '';

-- ─── Ensure stock upcoming events exist (Events page) ─────────────────────────
-- If seed-stock-projects.sql already ran, these are skipped.

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  date_display, time_display, location, registration_link,
  is_featured, is_visible, display_order, start_date
)
SELECT
  'Spring Hackathon 2026: Build for Good',
  'Upcoming MSC flagship hackathon with workshops, mentor office hours, and prizes for best social impact projects.',
  '48-hour campus hackathon focused on sustainability, accessibility, and student wellness.',
  (SELECT id FROM public.project_categories WHERE name = 'Hackathon' LIMIT 1),
  'upcoming', NULL,
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Hackathon brief"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Join 200+ builders for a weekend of prototyping across sustainability, accessibility, and wellness tracks."}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Free meals, swag, and mentor office hours"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Teams of 3–5 — all colleges welcome"}]}]}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop","alt":"Team collaboration"}}]}'::jsonb,
  'MSC Events Team', '#F25022',
  'March 14, 2026', '8:00 AM', 'Teresa Yuchengco Auditorium, DLSU Manila', 'https://forms.gle/example-hackathon-2026',
  true, true, 10, CURRENT_DATE
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Spring Hackathon 2026: Build for Good');

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  date_display, time_display, location, registration_link,
  is_featured, is_visible, display_order, start_date
)
SELECT
  'MSC General Assembly — March 2026',
  'Monthly general assembly for all MSC members — committee updates, project showcases, and officer reminders.',
  'Required monthly GA: committee reports, project demos, and AY 2026–2027 planning.',
  (SELECT id FROM public.project_categories WHERE name = 'General Assembly' LIMIT 1),
  'upcoming', NULL,
  'https://images.unsplash.com/photo-1517245386807-bb43d82cef5d?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1517245386807-bb43d82cef5d?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"General Assembly"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"All active MSC members are expected to attend."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"Agenda"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Opening & attendance"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Committee head reports"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Project showcase: AI Study Buddy demo"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open floor & adjournment"}]}]}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop","alt":"General assembly hall"}}]}'::jsonb,
  'MSC Executive Board', '#7FBA00',
  'March 20, 2026', '6:00 PM', 'Yuchengco Hall, DLSU Manila', 'https://forms.gle/example-ga-march-2026',
  true, true, 11, CURRENT_DATE
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'MSC General Assembly — March 2026');

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  date_display, time_display, location, registration_link,
  is_featured, is_visible, display_order, start_date
)
SELECT
  'Full-Stack Workshop: React & Supabase',
  'Hands-on workshop building a CMS with React 19, Vite, Tailwind, and Supabase.',
  'Scaffold a project, wire admin auth, and deploy — bring your laptop.',
  (SELECT id FROM public.project_categories WHERE name = 'Workshop' LIMIT 1),
  'upcoming', NULL,
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Workshop overview"}]},{"type":"paragraph","content":[{"type":"text","text":"Learn the same stack powering this MSC website — including "},{"type":"text","marks":[{"type":"bold"}],"text":"TipTap rich text"},{"type":"text","text":" and Supabase RLS."}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop","alt":"Code on a laptop"}}]}'::jsonb,
  'Web & Cloud Committee', '#00A4EF',
  'February 22, 2026', '1:30 PM', 'Gokongwei Hall Lab 404', 'https://forms.gle/example-react-workshop',
  false, true, 12, CURRENT_DATE
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Full-Stack Workshop: React & Supabase');
