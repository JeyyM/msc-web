-- ============================================================================
-- DLSU MSC Website — Supabase Database Schema
-- ============================================================================
-- Idempotent: safe to re-run.
-- Does NOT drop existing members / events / projects / contact_messages /
-- articles / lookup tables. Does NOT add parallel columns onto events or projects
-- (those already use start_datetime, short_desc, category_id, weblink, etc.).
-- The only existing-table change is projects.image_url (additive, for the gallery).
--
-- After running:
--   1. Authentication → Users → Add user (email + password)
--   2. Insert that user's UUID into admin_profiles:
--        INSERT INTO public.admin_profiles (id, full_name)
--        VALUES ('<auth-user-uuid>', 'Admin');
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles
    WHERE id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  SITE SETTINGS + SOCIAL LINKS                                          ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS public.site_settings (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  key         TEXT UNIQUE NOT NULL,
  value       TEXT NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.site_settings (key, value) VALUES
  ('org_name',     'DLSU Microsoft Student Clubs'),
  ('org_email',    'msc@dlsu.edu.ph'),
  ('org_phone',    '+63 (2) 8524 4611'),
  ('org_address',  E'De La Salle University\n2401 Taft Ave, Malate\nManila, 1004 Metro Manila'),
  ('org_tagline',  'Empowering students through technology, innovation, and community. We are the official Microsoft Student Clubs chapter at De La Salle University.'),
  ('discord_url',  'https://discord.gg/Dd5uRakv'),
  ('logo_url',     '')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.social_links (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  platform    TEXT NOT NULL,
  url         TEXT NOT NULL DEFAULT '',
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.social_links (platform, url, sort_order)
SELECT * FROM (VALUES
  ('facebook',  'https://facebook.com/dlsumsc', 0),
  ('instagram', 'https://instagram.com/dlsumsc', 1),
  ('linkedin',  'https://linkedin.com/company/dlsumsc', 2)
) AS v(platform, url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.social_links);


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  HOME + ABOUT  (wired in later slices)                                 ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS public.home_hero (
  id                 UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  badge_text         TEXT NOT NULL DEFAULT 'Empowering Student Innovators',
  heading_prefix     TEXT NOT NULL DEFAULT 'Build the Future with',
  heading_accent     TEXT NOT NULL DEFAULT 'Microsoft Technologies',
  subtext            TEXT NOT NULL DEFAULT 'Join the official Microsoft Student Clubs at De La Salle University. Learn, connect, and innovate with a community of passionate tech enthusiasts.',
  cta1_label         TEXT NOT NULL DEFAULT 'Explore Projects',
  cta1_link          TEXT NOT NULL DEFAULT '/projects',
  cta2_label         TEXT NOT NULL DEFAULT 'Become a Member',
  cta2_link          TEXT NOT NULL DEFAULT '/contact',
  marquee_terms      TEXT NOT NULL DEFAULT 'INNOVATE,BUILD,CONNECT,EMPOWER,AZURE,.NET,POWER PLATFORM,GITHUB',
  features_title     TEXT NOT NULL DEFAULT 'More than just a',
  features_title_accent TEXT NOT NULL DEFAULT 'student club.',
  features_subtitle  TEXT NOT NULL DEFAULT 'We provide a platform for students to explore Microsoft technologies, develop professional skills, and build innovative solutions.',
  banner_title       TEXT NOT NULL DEFAULT 'Ready to start your journey?',
  banner_cta_label   TEXT NOT NULL DEFAULT 'View Upcoming Events',
  banner_cta_link    TEXT NOT NULL DEFAULT '/events',
  updated_at         TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.home_hero (badge_text)
SELECT 'Empowering Student Innovators'
WHERE NOT EXISTS (SELECT 1 FROM public.home_hero);

ALTER TABLE public.home_hero
  ADD COLUMN IF NOT EXISTS features_title_accent TEXT NOT NULL DEFAULT 'student club.';

UPDATE public.home_hero
SET features_title = 'More than just a'
WHERE features_title = 'More than just a student club.';

CREATE TABLE IF NOT EXISTS public.home_cards (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_name   TEXT NOT NULL DEFAULT 'Sparkles',
  variant     TEXT NOT NULL DEFAULT 'light',
  sort_order  INT NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.home_cards (title, description, icon_name, variant, sort_order)
SELECT * FROM (VALUES
  ('Technical Workshops', 'Hands-on sessions covering Azure, .NET, Power Platform, and more. Learn directly from industry experts and certified student partners.', 'Terminal', 'large', 0),
  ('Community', 'Connect with like-minded peers, mentors, and professionals.', 'Users', 'dark', 1),
  ('Innovation', 'Collaborate on real-world projects and participate in hackathons.', 'Rocket', 'accent', 2)
) AS v(title, description, icon_name, variant, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.home_cards);

CREATE TABLE IF NOT EXISTS public.about_page (
  id                 UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  heading_prefix     TEXT NOT NULL DEFAULT 'We are',
  heading_accent     TEXT NOT NULL DEFAULT 'DLSU MSC.',
  subtitle           TEXT NOT NULL DEFAULT 'A community of passionate students at De La Salle University, dedicated to exploring, learning, and innovating with Microsoft technologies.',
  image_url          TEXT NOT NULL DEFAULT '',
  mission_title      TEXT NOT NULL DEFAULT 'Our Mission',
  mission_body       TEXT NOT NULL DEFAULT 'To empower DLSU students with the skills, resources, and community needed to thrive in the digital age. We bridge the gap between academic learning and industry demands through hands-on experience with Microsoft''s ecosystem.',
  vision_title       TEXT NOT NULL DEFAULT 'Our Vision',
  vision_body        TEXT NOT NULL DEFAULT 'To be the premier student technology organization at De La Salle University, recognized for producing innovative leaders who leverage technology to solve real-world problems.',
  credits_label      TEXT NOT NULL DEFAULT 'Developed By:',
  credits_title      TEXT NOT NULL DEFAULT 'Technology Development Committee',
  credits_heads      TEXT NOT NULL DEFAULT 'Project Heads & Lead Developers',
  credits_devs       TEXT NOT NULL DEFAULT 'Developers',
  updated_at         TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.about_page (heading_prefix)
SELECT 'We are'
WHERE NOT EXISTS (SELECT 1 FROM public.about_page);

CREATE TABLE IF NOT EXISTS public.officers_page (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  heading_prefix  TEXT NOT NULL DEFAULT 'Meet the',
  heading_accent  TEXT NOT NULL DEFAULT 'Officers',
  subtitle        TEXT NOT NULL DEFAULT 'Meet the student leaders shaping a culture of innovation, collaboration, and growth at DLSU Microsoft Student Communities.',
  updated_at      TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.officers_page (heading_prefix)
SELECT 'Meet the'
WHERE NOT EXISTS (SELECT 1 FROM public.officers_page);

CREATE TABLE IF NOT EXISTS public.core_values (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_name   TEXT NOT NULL DEFAULT 'Sparkles',
  color       TEXT NOT NULL DEFAULT '#00A4EF',
  sort_order  INT NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT now()
);

INSERT INTO public.core_values (title, description, icon_name, color, sort_order)
SELECT * FROM (VALUES
  ('Innovation', 'Embracing new technologies to create impactful solutions.', 'Lightbulb', '#00A4EF', 0),
  ('Community', 'Fostering an inclusive environment where everyone can learn and grow.', 'Heart', '#F25022', 1),
  ('Excellence', 'Striving for the highest standards in our projects and initiatives.', 'Award', '#FFB900', 2),
  ('Leadership', 'Developing student leaders who inspire and guide others.', 'Target', '#7FBA00', 3)
) AS v(title, description, icon_name, color, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.core_values);


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  EXISTING CONTENT TABLES — do not recreate or reshape                   ║
-- ║  Live DB already has members, events, projects, contact_messages,       ║
-- ║  lookup tables (event_categories, event_status, project_categories,     ║
-- ║  tags, …), and articles. This script does not drop them.                ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- Projects have no image column today; gallery needs one. Additive only.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  STORAGE                                                                ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

INSERT INTO storage.buckets (id, name, public)
VALUES ('website-images', 'website-images', true)
ON CONFLICT (id) DO NOTHING;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  TRIGGERS                                                               ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'site_settings', 'social_links', 'home_hero', 'home_cards',
    'about_page', 'officers_page', 'core_values', 'members', 'events', 'projects'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I;', tbl);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I
       FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();',
      tbl
    );
  END LOOP;
END $$;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  ROW LEVEL SECURITY                                                     ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

ALTER TABLE public.site_settings     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_hero         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_cards        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.about_page        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers_page     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_values       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_categories  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_status      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects_tags     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.committees        ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read" ON public.site_settings;
DROP POLICY IF EXISTS "Public read" ON public.social_links;
DROP POLICY IF EXISTS "Public read" ON public.home_hero;
DROP POLICY IF EXISTS "Public read" ON public.home_cards;
DROP POLICY IF EXISTS "Public read" ON public.about_page;
DROP POLICY IF EXISTS "Public read" ON public.officers_page;
DROP POLICY IF EXISTS "Public read" ON public.core_values;
DROP POLICY IF EXISTS "Public read" ON public.members;
DROP POLICY IF EXISTS "Anyone can read" ON public.members;
DROP POLICY IF EXISTS "Public can read members" ON public.members;
DROP POLICY IF EXISTS "Admins can delete members" ON public.members;
DROP POLICY IF EXISTS "Admins can insert members" ON public.members;
DROP POLICY IF EXISTS "Admins can update members" ON public.members;
DROP POLICY IF EXISTS "Only admin can do everything" ON public.members;
DROP POLICY IF EXISTS "Public read" ON public.events;
DROP POLICY IF EXISTS "Public read" ON public.projects;
DROP POLICY IF EXISTS "Public read" ON public.event_categories;
DROP POLICY IF EXISTS "Public read" ON public.event_status;
DROP POLICY IF EXISTS "Public read" ON public.project_categories;
DROP POLICY IF EXISTS "Public read" ON public.tags;
DROP POLICY IF EXISTS "Public read" ON public.projects_tags;
DROP POLICY IF EXISTS "Public read" ON public.roles;
DROP POLICY IF EXISTS "Public read" ON public.committees;
DROP POLICY IF EXISTS "Admin full access" ON public.site_settings;
DROP POLICY IF EXISTS "Admin full access" ON public.social_links;
DROP POLICY IF EXISTS "Admin full access" ON public.home_hero;
DROP POLICY IF EXISTS "Admin full access" ON public.home_cards;
DROP POLICY IF EXISTS "Admin full access" ON public.about_page;
DROP POLICY IF EXISTS "Admin full access" ON public.officers_page;
DROP POLICY IF EXISTS "Admin full access" ON public.core_values;
DROP POLICY IF EXISTS "Admin full access" ON public.members;
DROP POLICY IF EXISTS "Admin full access" ON public.events;
DROP POLICY IF EXISTS "Admin full access" ON public.projects;
DROP POLICY IF EXISTS "Admin full access" ON public.event_categories;
DROP POLICY IF EXISTS "Admin full access" ON public.event_status;
DROP POLICY IF EXISTS "Admin full access" ON public.project_categories;
DROP POLICY IF EXISTS "Admin full access" ON public.tags;
DROP POLICY IF EXISTS "Admin full access" ON public.projects_tags;
DROP POLICY IF EXISTS "Admin full access" ON public.roles;
DROP POLICY IF EXISTS "Admin full access" ON public.committees;
DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
DROP POLICY IF EXISTS "Authenticated users can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Authenticated users can update contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admin full access" ON public.contact_messages;
DROP POLICY IF EXISTS "Admin full access" ON public.admin_profiles;
DROP POLICY IF EXISTS "Users can read own admin profile" ON public.admin_profiles;

CREATE POLICY "Public read" ON public.site_settings    FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.social_links     FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.home_hero        FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.home_cards       FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.about_page       FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.officers_page    FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.core_values      FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.members          FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.events           FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.projects         FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.event_categories FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.event_status     FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.project_categories FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.tags             FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.projects_tags    FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.roles            FOR SELECT USING (true);
CREATE POLICY "Public read" ON public.committees       FOR SELECT USING (true);

CREATE POLICY "Admin full access" ON public.site_settings    FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.social_links     FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.home_hero        FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.home_cards       FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.about_page       FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.officers_page    FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.core_values      FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.members          FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.events           FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.projects         FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.event_categories FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.event_status     FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.project_categories FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.tags             FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.projects_tags    FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.roles            FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.committees       FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Admin full access" ON public.contact_messages FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "Users can read own admin profile"
  ON public.admin_profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Admin full access" ON public.admin_profiles   FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "Anyone can submit a contact message"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin upload" ON storage.objects;
DROP POLICY IF EXISTS "Admin update" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete" ON storage.objects;
DROP POLICY IF EXISTS "Public read images" ON storage.objects;

CREATE POLICY "Admin upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'website-images' AND public.is_admin());

CREATE POLICY "Admin update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'website-images' AND public.is_admin());

CREATE POLICY "Admin delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'website-images' AND public.is_admin());

CREATE POLICY "Public read images" ON storage.objects
  FOR SELECT USING (bucket_id = 'website-images');

-- ─── One-time / idempotent officer lineup fix ────────────────────────────────
-- Moves vice presidents off Executive Board into Committee Head.
-- Safe to re-run: already-moved rows no longer match the WHERE clause.

UPDATE public.members
SET category = 'Committee Head'
WHERE category = 'Executive Board'
  AND role ILIKE '%vice president%'
  AND role NOT ILIKE '%executive vice president%';

-- ─── Unified Projects & Events (HFHGC-style) ─────────────────────────────────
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
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS legacy_event_id UUID UNIQUE;

-- Legacy article_id pointed at articles; rich text now lives in content_json.
ALTER TABLE public.projects ALTER COLUMN article_id DROP DEFAULT;
ALTER TABLE public.projects ALTER COLUMN article_id DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'projects_status_check'
  ) THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT projects_status_check CHECK (status IN ('upcoming', 'completed'));
  END IF;
END $$;

UPDATE public.projects
SET
  status = COALESCE(status, 'completed'),
  excerpt = COALESCE(NULLIF(excerpt, ''), description, ''),
  cover_image_url = COALESCE(NULLIF(cover_image_url, ''), image_url, ''),
  content_json = CASE
    WHEN content_json IS NULL OR content_json = '[]'::jsonb
      THEN CASE
        WHEN COALESCE(description, '') = '' THEN '{"type":"doc","content":[]}'::jsonb
        ELSE jsonb_build_object(
          'type', 'doc',
          'content', jsonb_build_array(
            jsonb_build_object(
              'type', 'paragraph',
              'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', description))
            )
          )
        )
      END
    ELSE content_json
  END,
  is_visible = COALESCE(is_visible, true)
WHERE status IS NULL OR excerpt IS NULL OR cover_image_url IS NULL OR content_json IS NULL;

INSERT INTO public.project_categories (name)
SELECT ec.name
FROM public.event_categories ec
WHERE NOT EXISTS (
  SELECT 1 FROM public.project_categories pc WHERE pc.name = ec.name
);

INSERT INTO public.projects (
  title,
  description,
  excerpt,
  category_id,
  status,
  image_url,
  cover_image_url,
  content_json,
  location,
  registration_link,
  display_order,
  is_featured,
  color,
  legacy_event_id,
  date_display,
  time_display,
  published_at,
  start_date,
  is_visible
)
SELECT
  e.title,
  COALESCE(e.short_desc, ''),
  COALESCE(e.short_desc, ''),
  pc.id,
  CASE WHEN es.name = 'Upcoming' THEN 'upcoming' ELSE 'completed' END,
  COALESCE(e.image_url, ''),
  COALESCE(e.image_url, ''),
  CASE
    WHEN COALESCE(e.full_desc, '') = '' THEN '{"type":"doc","content":[]}'::jsonb
    ELSE jsonb_build_object(
      'type', 'doc',
      'content', jsonb_build_array(
        jsonb_build_object(
          'type', 'paragraph',
          'content', jsonb_build_array(jsonb_build_object('type', 'text', 'text', e.full_desc))
        )
      )
    )
  END,
  COALESCE(e.location, ''),
  COALESCE(e.reg_link, ''),
  COALESCE(e.display_order, 0),
  COALESCE(e.is_featured, false),
  e.color,
  e.id,
  to_char(e.start_datetime AT TIME ZONE 'UTC', 'FMMonth DD, YYYY'),
  to_char(e.start_datetime AT TIME ZONE 'UTC', 'HH12:MI AM'),
  e.start_datetime,
  e.start_datetime::date,
  true
FROM public.events e
JOIN public.event_categories ec ON ec.id = e.category_id
JOIN public.project_categories pc ON pc.name = ec.name
JOIN public.event_status es ON es.id = e.status_id
WHERE NOT EXISTS (
  SELECT 1 FROM public.projects p WHERE p.legacy_event_id = e.id
);

-- ─── Student activity categories (replaces technology tracks) ───────────────
-- See migrate-activity-categories.sql for full remap of existing rows.

INSERT INTO public.project_categories (name)
SELECT n FROM unnest(ARRAY[
  'General Assembly', 'Workshop', 'Seminar', 'Hackathon', 'Masterclass',
  'Outreach', 'Community Service', 'Partnership', 'Team Building', 'Fundraiser',
  'Advocacy', 'Training', 'Awareness Campaign', 'Competition', 'Social Event', 'Other'
]::text[]) AS n
WHERE NOT EXISTS (SELECT 1 FROM public.project_categories pc WHERE pc.name = n);
