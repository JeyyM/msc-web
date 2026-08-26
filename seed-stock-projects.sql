  -- ═══════════════════════════════════════════════════════════════════════════
  -- Stock MSC projects & events — idempotent seed
  -- Run in Supabase → SQL Editor (uses postgres privileges, bypasses RLS)
  -- ═══════════════════════════════════════════════════════════════════════════

  -- ─── Step 1: Add unified CMS columns (safe to re-run) ───────────────────────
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
    ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS legacy_event_id UUID;

-- Legacy article_id column pointed at articles table; rich text now lives in content_json.
ALTER TABLE public.projects ALTER COLUMN article_id DROP DEFAULT;
ALTER TABLE public.projects ALTER COLUMN article_id DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS projects_legacy_event_id_key
    ON public.projects (legacy_event_id)
    WHERE legacy_event_id IS NOT NULL;

  DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'projects_status_check'
    ) THEN
      ALTER TABLE public.projects
        ADD CONSTRAINT projects_status_check CHECK (status IN ('upcoming', 'completed'));
    END IF;
  END $$;

  -- Backfill existing rows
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
  WHERE excerpt IS NULL OR cover_image_url IS NULL OR content_json IS NULL;

  -- ─── Step 2: Categories ─────────────────────────────────────────────────────

INSERT INTO public.project_categories (name)
SELECT n FROM unnest(ARRAY[
  'General Assembly',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Masterclass',
  'Outreach',
  'Community Service',
  'Partnership',
  'Team Building',
  'Fundraiser',
  'Advocacy',
  'Training',
  'Awareness Campaign',
  'Competition',
  'Social Event',
  'Other'
]::text[]) AS n
WHERE NOT EXISTS (SELECT 1 FROM public.project_categories pc WHERE pc.name = n);

  -- ─── Step 3: Stock data ─────────────────────────────────────────────────────

  -- Completed portfolio projects (public /projects)

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    weblink, github, completed_date, is_featured, is_visible, display_order,
    start_date, published_at
  )
  SELECT
    'Campus IoT Smart Garden',
    'A completed MSC portfolio project deploying IoT sensors across campus planters with live telemetry and automated watering schedules.',
    'Sensor-driven irrigation and soil monitoring for the Henry Sy grounds — built with ESP32, MQTT, and a React dashboard.',
    (SELECT id FROM public.project_categories WHERE name = 'Workshop' LIMIT 1),
    'completed',
    NULL,
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Our smart garden network monitors moisture, temperature, and light levels across twelve beds near the LS building."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://github.com","target":"_blank"}}],"text":"GitHub repository"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1464226184884-fa280b87f399?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'MSC IoT Committee', '#7FBA00', 'https://github.com', 'https://github.com',
    '2025-11-15', true, true, 1, CURRENT_DATE, '2025-11-15T00:00:00Z'::timestamptz
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Campus IoT Smart Garden');

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    weblink, github, completed_date, is_featured, is_visible, display_order,
    start_date, published_at
  )
  SELECT
    'MSC Analytics Command Center',
    'End-to-end analytics stack with ETL jobs, semantic models, and executive dashboards for MSC leadership.',
    'Interactive Power BI and Supabase pipeline visualizing member engagement, event attendance, and project outcomes.',
    (SELECT id FROM public.project_categories WHERE name = 'Seminar' LIMIT 1),
    'completed',
    NULL,
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Leadership now tracks KPIs in one place — from hackathon registrations to project completion rates."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://dlsu.edu.ph","target":"_blank"}}],"text":"DLSU homepage"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'Data Analytics Team', '#00A4EF', 'https://dlsu.edu.ph', 'https://github.com',
    '2025-09-20', false, true, 2, CURRENT_DATE, '2025-09-20T00:00:00Z'::timestamptz
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'MSC Analytics Command Center');

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    weblink, github, completed_date, is_featured, is_visible, display_order,
    start_date, published_at
  )
  SELECT
    'La Salle AI Research Portal',
    'Portfolio showcase for MSC machine learning research with full-text search, tagging, and TipTap article pages.',
    'A searchable portal of student ML papers, notebooks, and demo videos with semantic search powered by embeddings.',
    (SELECT id FROM public.project_categories WHERE name = 'Outreach' LIMIT 1),
    'completed',
    NULL,
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Students publish reproducible notebooks and link them to conference submissions in a unified catalog."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://github.com","target":"_blank"}}],"text":"open-source monorepo"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'AI & ML Committee', '#FFB900', 'https://github.com', 'https://github.com',
    '2025-12-01', true, true, 3, CURRENT_DATE, '2025-12-01T00:00:00Z'::timestamptz
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'La Salle AI Research Portal');

  -- ─── Upcoming events (public /events) ──────────────────────────────────────

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    date_display, time_display, location, registration_link,
    is_featured, is_visible, display_order, start_date
  )
  SELECT
    'Spring Hackathon 2026: Build for Good',
    'Upcoming MSC flagship hackathon with workshops, mentor office hours, and prizes for best social impact projects.',
    '48-hour campus hackathon focused on sustainability, accessibility, and student wellness. Teams of 3–5 welcome.',
    (SELECT id FROM public.project_categories WHERE name = 'Hackathon' LIMIT 1),
    'upcoming',
    NULL,
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Join 200+ builders for a weekend of prototyping. Food, swag, and mentor support provided throughout."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://forms.gle/example-hackathon-2026","target":"_blank"}}],"text":"registration form"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'MSC Events Team', '#F25022',
    'March 14, 2026', '8:00 AM', 'Teresa Yuchengco Auditorium, DLSU Manila', 'https://forms.gle/example-hackathon-2026',
    true, true, 4, CURRENT_DATE
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Spring Hackathon 2026: Build for Good');

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    date_display, time_display, location, registration_link,
    is_featured, is_visible, display_order, start_date
  )
  SELECT
    'Full-Stack Workshop: React & Supabase',
    'Workshop covering modern full-stack patterns used in the MSC website rebuild, including TipTap and RLS policies.',
    'Hands-on session building a CMS with React 19, Vite, Tailwind, and Supabase — from auth to rich text.',
    (SELECT id FROM public.project_categories WHERE name = 'Workshop' LIMIT 1),
    'upcoming',
    NULL,
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Bring your laptop — we will scaffold a project, wire up admin auth, and deploy to production in one afternoon."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://forms.gle/example-react-workshop","target":"_blank"}}],"text":"workshop signup"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'Web & Cloud Committee', '#00A4EF',
    'February 22, 2026', '1:30 PM', 'Gokongwei Hall Lab 404', 'https://forms.gle/example-react-workshop',
    false, true, 5, CURRENT_DATE
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'Full-Stack Workshop: React & Supabase');

  INSERT INTO public.projects (
    title, description, excerpt, category_id, status, article_id,
    image_url, cover_image_url, content_json, author, color,
    date_display, time_display, location, registration_link,
    is_featured, is_visible, display_order, start_date
  )
  SELECT
    'AI Masterclass: Practical Prompt Engineering',
    'Masterclass on prompt patterns, RAG basics, and building safe AI features — open to all MSC members.',
    'Faculty-led deep dive into large language model workflows, evaluation, and responsible use for student projects and research.',
    (SELECT id FROM public.project_categories WHERE name = 'Masterclass' LIMIT 1),
    'upcoming',
    NULL,
    'https://images.unsplash.com/photo-1535378917042-10a22a959da5?w=1200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1535378917042-10a22a959da5?w=1200&auto=format&fit=crop',
    '{"type":"doc","content":[{"type":"heading","attrs":{"level":1,"textAlign":"center"},"content":[{"type":"text","text":"Overview"}]},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Learn evaluation frameworks and guardrails before shipping copilots in production student apps."}]},{"type":"heading","attrs":{"level":2,"textAlign":"left"},"content":[{"type":"text","text":"What we built"}]},{"type":"paragraph","attrs":{"textAlign":"left"},"content":[{"type":"text","text":"This initiative combines "},{"type":"text","marks":[{"type":"bold"}],"text":"hands-on engineering"},{"type":"text","text":" with "},{"type":"text","marks":[{"type":"italic"}],"text":"student-led research"},{"type":"text","text":". See the "},{"type":"text","marks":[{"type":"link","attrs":{"href":"https://forms.gle/example-ai-masterclass","target":"_blank"}}],"text":"RSVP link"},{"type":"text","text":" for more context."}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Key highlights"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Cross-functional teams from CS, IS, and MIS"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Industry mentors and faculty advisors"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Open-source artifacts published on GitHub"}]}]}]},{"type":"heading","attrs":{"level":3,"textAlign":"left"},"content":[{"type":"text","text":"Timeline"}]},{"type":"orderedList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Discovery & problem framing (Week 1–2)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prototype & user testing (Week 3–5)"}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Demo day & documentation (Week 6)"}]}]}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"\"MSC projects are where classroom theory meets real impact on campus and in the community.\""}]}]},{"type":"paragraph","attrs":{"textAlign":"right"},"content":[{"type":"text","text":"— MSC Executive Board"}]},{"type":"image","attrs":{"src":"https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200&auto=format&fit=crop","alt":"Project showcase photo","title":"Showcase"}},{"type":"paragraph","attrs":{"textAlign":"center"},"content":[{"type":"text","text":"Gallery image embedded with the rich text editor."}]}]}'::jsonb,
    'Dr. Maria Santos (Guest Speaker)', '#7FBA00',
    'April 5, 2026', '10:00 AM', 'Online via Zoom (link sent after RSVP)', 'https://forms.gle/example-ai-masterclass',
    false, true, 6, CURRENT_DATE
  WHERE NOT EXISTS (SELECT 1 FROM public.projects WHERE title = 'AI Masterclass: Practical Prompt Engineering');

  -- ─── Tags ───────────────────────────────────────────────────────────────────

  INSERT INTO public.tags (name)
  SELECT v.tag_name
  FROM (
    VALUES
      ('IoT'),
      ('ESP32'),
      ('MQTT'),
      ('React'),
      ('Power BI'),
      ('SQL'),
      ('Supabase'),
      ('Dashboard'),
      ('Python'),
      ('FastAPI'),
      ('Embeddings'),
      ('Research'),
      ('Hackathon'),
      ('Teams'),
      ('Prizes'),
      ('2026'),
      ('Workshop'),
      ('TipTap'),
      ('AI'),
      ('Prompt Engineering'),
      ('Masterclass'),
      ('Ethics')
  ) AS v(tag_name)
  WHERE NOT EXISTS (SELECT 1 FROM public.tags tg WHERE tg.name = v.tag_name);

  INSERT INTO public.projects_tags (project_id, tag_id)
  SELECT p.id, tg.id
  FROM public.projects p
  JOIN (
    VALUES
      ('Campus IoT Smart Garden', 'IoT'),
      ('Campus IoT Smart Garden', 'ESP32'),
      ('Campus IoT Smart Garden', 'MQTT'),
      ('Campus IoT Smart Garden', 'React'),
      ('MSC Analytics Command Center', 'Power BI'),
      ('MSC Analytics Command Center', 'SQL'),
      ('MSC Analytics Command Center', 'Supabase'),
      ('MSC Analytics Command Center', 'Dashboard'),
      ('La Salle AI Research Portal', 'Python'),
      ('La Salle AI Research Portal', 'FastAPI'),
      ('La Salle AI Research Portal', 'Embeddings'),
      ('La Salle AI Research Portal', 'Research'),
      ('Spring Hackathon 2026: Build for Good', 'Hackathon'),
      ('Spring Hackathon 2026: Build for Good', 'Teams'),
      ('Spring Hackathon 2026: Build for Good', 'Prizes'),
      ('Spring Hackathon 2026: Build for Good', '2026'),
      ('Full-Stack Workshop: React & Supabase', 'React'),
      ('Full-Stack Workshop: React & Supabase', 'Supabase'),
      ('Full-Stack Workshop: React & Supabase', 'Workshop'),
      ('Full-Stack Workshop: React & Supabase', 'TipTap'),
      ('AI Masterclass: Practical Prompt Engineering', 'AI'),
      ('AI Masterclass: Practical Prompt Engineering', 'Prompt Engineering'),
      ('AI Masterclass: Practical Prompt Engineering', 'Masterclass'),
      ('AI Masterclass: Practical Prompt Engineering', 'Ethics')
  ) AS x(project_title, tag_name) ON x.project_title = p.title
  JOIN public.tags tg ON tg.name = x.tag_name
  WHERE NOT EXISTS (
    SELECT 1 FROM public.projects_tags pt
    WHERE pt.project_id = p.id AND pt.tag_id = tg.id
  );
