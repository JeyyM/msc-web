-- ═══════════════════════════════════════════════════════════════════════════
-- 5 extra completed portfolio projects (for layout / layering testing)
-- Run in Supabase → SQL Editor (idempotent — safe to re-run)
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS excerpt TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS content_json JSONB DEFAULT '{"type":"doc","content":[]}'::jsonb,
  ADD COLUMN IF NOT EXISTS author TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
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

-- ─── 1. Grid card (not featured) ─────────────────────────────────────────────

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  weblink, github, completed_date, is_featured, is_visible, display_order,
  start_date, published_at
)
SELECT
  'DLSU Room Finder Bot',
  'An Azure OpenAI chatbot that helps students locate vacant study rooms, labs, and conference spaces across the Manila campus in real time.',
  'Conversational room search with live occupancy hints — built with React, Azure Bot Service, and campus floor-plan embeddings.',
  (SELECT id FROM public.project_categories WHERE name = 'Hackathon' LIMIT 1),
  'completed',
  NULL,
  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"DLSU Room Finder Bot"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Ask in plain language where to study — the bot maps your request to building, floor, and capacity filters."}]},{"type":"paragraph","content":[{"type":"text","text":"Shipped after MSC Hackathon 2025 with mentorship from Microsoft student ambassadors."}]}]}'::jsonb,
  'MSC Hackathon Team Alpha', '#00A4EF', 'https://github.com', 'https://github.com',
  '2025-10-08', false, true, 20, CURRENT_DATE, '2025-10-08T00:00:00Z'::timestamptz
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'DLSU Room Finder Bot');

-- ─── 2. Grid card (not featured) ─────────────────────────────────────────────

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  weblink, github, completed_date, is_featured, is_visible, display_order,
  start_date, published_at
)
SELECT
  'MSC Mentorship Matcher',
  'A matching platform pairing upper-year MSC members with freshmen interested in cloud, AI, and product design tracks.',
  'Smart pairing using interest tags, availability windows, and lightweight mentor profiles — deployed on Supabase with email digests.',
  (SELECT id FROM public.project_categories WHERE name = 'Community Service' LIMIT 1),
  'completed',
  NULL,
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"MSC Mentorship Matcher"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Onboarded 120+ mentor-mentee pairs in the first semester pilot."}]},{"type":"paragraph","content":[{"type":"text","text":"Officers use an admin view to nudge unmatched students and export engagement stats."}]}]}'::jsonb,
  'MSC Programs Committee', '#7FBA00', 'https://dlsu.edu.ph', 'https://github.com',
  '2025-08-14', false, true, 21, CURRENT_DATE, '2025-08-14T00:00:00Z'::timestamptz
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'MSC Mentorship Matcher');

-- ─── 3. Grid card (not featured) ─────────────────────────────────────────────

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  weblink, github, completed_date, is_featured, is_visible, display_order,
  start_date, published_at
)
SELECT
  'La Salle Events Kiosk',
  'Touch-friendly kiosk app for MSC booths and campus fairs — browse upcoming events, scan QR codes, and collect digital swag stamps.',
  'Offline-first PWA with Supabase sync, built for tablets at Henry Sy and AG lobby pop-ups.',
  (SELECT id FROM public.project_categories WHERE name = 'Competition' LIMIT 1),
  'completed',
  NULL,
  'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"La Salle Events Kiosk"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Piloted at three MSC recruitment drives with 800+ QR check-ins."}]},{"type":"paragraph","content":[{"type":"text","text":"Won Best UX at the MSC Internal Project Competition."}]}]}'::jsonb,
  'MSC Events Tech Team', '#FFB900', 'https://github.com', 'https://github.com',
  '2025-07-22', false, true, 22, CURRENT_DATE, '2025-07-22T00:00:00Z'::timestamptz
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'La Salle Events Kiosk');

-- ─── 4. Grid card (not featured) ─────────────────────────────────────────────

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  weblink, github, completed_date, is_featured, is_visible, display_order,
  start_date, published_at
)
SELECT
  'Azure DevOps Pipeline Kit',
  'Reusable GitHub Actions and Azure DevOps templates for MSC project teams — lint, test, and deploy React + Supabase apps in minutes.',
  'Starter workflows with environment secrets, preview URLs, and Supabase migration checks for hackathon and portfolio repos.',
  (SELECT id FROM public.project_categories WHERE name = 'Training' LIMIT 1),
  'completed',
  NULL,
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Azure DevOps Pipeline Kit"}]},{"type":"paragraph","content":[{"type":"text","text":"Used by six MSC teams during the Web & Cloud training series."}]}]}'::jsonb,
  'DevOps Guild', '#F25022', 'https://github.com', 'https://github.com',
  '2025-06-01', false, true, 23, CURRENT_DATE, '2025-06-01T00:00:00Z'::timestamptz
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Azure DevOps Pipeline Kit');

-- ─── 5. Grid card (not featured) ─────────────────────────────────────────────

INSERT INTO public.projects (
  title, description, excerpt, category_id, status, article_id,
  image_url, cover_image_url, content_json, author, color,
  weblink, github, completed_date, is_featured, is_visible, display_order,
  start_date, published_at
)
SELECT
  'Power Platform Ticketing Hub',
  'Low-code service desk for MSC event requests, room bookings, and equipment loans — built with Power Apps and Dataverse.',
  'Replaces scattered Google Forms with tracked tickets, SLA reminders, and officer assignment rules.',
  (SELECT id FROM public.project_categories WHERE name = 'Partnership' LIMIT 1),
  'completed',
  NULL,
  'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1200&auto=format&fit=crop',
  '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Power Platform Ticketing Hub"}]},{"type":"paragraph","content":[{"type":"text","text":"Co-developed with the USC logistics team for cross-org event support."}]}]}'::jsonb,
  'Low-Code Committee', '#00A4EF', 'https://powerapps.microsoft.com', 'https://github.com',
  '2025-05-18', false, true, 24, CURRENT_DATE, '2025-05-18T00:00:00Z'::timestamptz
WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Power Platform Ticketing Hub');

-- ─── Tags ────────────────────────────────────────────────────────────────────

INSERT INTO public.tags (name)
SELECT v.tag_name
FROM (
  VALUES
    ('Azure OpenAI'),
    ('Bot Service'),
    ('Mentorship'),
    ('Power BI'),
    ('Data Factory'),
    ('GitHub Actions'),
    ('DevOps'),
    ('Power Apps'),
    ('Dataverse'),
    ('Low Code'),
    ('PWA')
) AS v(tag_name)
WHERE NOT EXISTS (SELECT 1 FROM public.tags tg WHERE tg.name = v.tag_name);

INSERT INTO public.projects_tags (project_id, tag_id)
SELECT p.id, tg.id
FROM public.projects p
JOIN (
  VALUES
    ('DLSU Room Finder Bot', 'Azure OpenAI'),
    ('DLSU Room Finder Bot', 'Bot Service'),
    ('DLSU Room Finder Bot', 'React'),
    ('MSC Mentorship Matcher', 'Supabase'),
    ('MSC Mentorship Matcher', 'Mentorship'),
    ('MSC Mentorship Matcher', 'React'),
    ('La Salle Events Kiosk', 'React'),
    ('La Salle Events Kiosk', 'Supabase'),
    ('La Salle Events Kiosk', 'PWA'),
    ('Azure DevOps Pipeline Kit', 'GitHub Actions'),
    ('Azure DevOps Pipeline Kit', 'DevOps'),
    ('Azure DevOps Pipeline Kit', 'Supabase'),
    ('Power Platform Ticketing Hub', 'Power Apps'),
    ('Power Platform Ticketing Hub', 'Dataverse'),
    ('Power Platform Ticketing Hub', 'Low Code')
) AS x(project_title, tag_name) ON x.project_title = p.title
JOIN public.tags tg ON tg.name = x.tag_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.projects_tags pt
  WHERE pt.project_id = p.id AND pt.tag_id = tg.id
);

-- Ensure React / Supabase / Dashboard tags exist for joins above
INSERT INTO public.tags (name)
SELECT v.tag_name
FROM (VALUES ('React'), ('Supabase'), ('Dashboard')) AS v(tag_name)
WHERE NOT EXISTS (SELECT 1 FROM public.tags tg WHERE tg.name = v.tag_name);

INSERT INTO public.projects_tags (project_id, tag_id)
SELECT p.id, tg.id
FROM public.projects p
JOIN (
  VALUES
    ('DLSU Room Finder Bot', 'React'),
    ('MSC Mentorship Matcher', 'Supabase'),
    ('MSC Mentorship Matcher', 'React'),
    ('La Salle Events Kiosk', 'PWA'),
    ('Azure DevOps Pipeline Kit', 'Supabase')
) AS x(project_title, tag_name) ON x.project_title = p.title
JOIN public.tags tg ON tg.name = x.tag_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.projects_tags pt
  WHERE pt.project_id = p.id AND pt.tag_id = tg.id
);

-- If you already ran this seed with featured=true, un-feature the batch:
UPDATE public.projects
SET is_featured = false
WHERE title IN (
  'DLSU Room Finder Bot',
  'MSC Mentorship Matcher',
  'La Salle Events Kiosk',
  'Azure DevOps Pipeline Kit',
  'Power Platform Ticketing Hub'
);
