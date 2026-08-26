-- Migrate project categories from technology tracks to student-activity types (HFHGC-style)
-- Safe to re-run. Run in Supabase SQL Editor.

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

-- Remap legacy technology categories on existing projects
UPDATE public.projects p
SET category_id = new_cat.id
FROM public.project_categories old_cat
JOIN public.project_categories new_cat ON new_cat.name = CASE old_cat.name
  WHEN 'Internet of Things (IoT)' THEN 'Workshop'
  WHEN 'Web & Cloud Development' THEN 'Workshop'
  WHEN 'Data Analytics' THEN 'Seminar'
  WHEN 'AI & Machine Learning' THEN 'Outreach'
  WHEN 'Business Applications' THEN 'Partnership'
  WHEN 'Community' THEN 'Community Service'
  ELSE old_cat.name
END
WHERE p.category_id = old_cat.id
  AND old_cat.name IN (
    'Internet of Things (IoT)',
    'Web & Cloud Development',
    'Data Analytics',
    'AI & Machine Learning',
    'Business Applications',
    'Community'
  );

-- Remap seeded stock project titles to activity categories
UPDATE public.projects p
SET category_id = c.id
FROM (
  VALUES
    ('Campus IoT Smart Garden', 'Workshop'),
    ('MSC Analytics Command Center', 'Seminar'),
    ('La Salle AI Research Portal', 'Outreach'),
    ('Spring Hackathon 2026: Build for Good', 'Hackathon'),
    ('Full-Stack Workshop: React & Supabase', 'Workshop'),
    ('AI Masterclass: Practical Prompt Engineering', 'Masterclass')
) AS m(project_title, category_name)
JOIN public.project_categories c ON c.name = m.category_name
WHERE p.title = m.project_title;

-- Mirror categories into event_categories for legacy events table
INSERT INTO public.event_categories (name)
SELECT pc.name
FROM public.project_categories pc
WHERE NOT EXISTS (
  SELECT 1 FROM public.event_categories ec WHERE ec.name = pc.name
);
