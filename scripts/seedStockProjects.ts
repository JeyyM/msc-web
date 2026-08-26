/**
 * Seeds stock MSC projects & events with cover images and full TipTap content.
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env (Supabase → Settings → API).
 * Run: npm run seed:projects
 */
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.VITE_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n' +
      'Add SUPABASE_SERVICE_ROLE_KEY to .env from Supabase → Settings → API → service_role key.\n' +
      'Alternatively, run seed-stock-projects.sql in the Supabase SQL editor.',
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type StockProject = {
  title: string;
  category: string;
  status: 'upcoming' | 'completed';
  excerpt: string;
  description: string;
  imageUrl: string;
  author: string;
  color: string;
  tags: string[];
  link?: string;
  github?: string;
  dateDisplay?: string;
  timeDisplay?: string;
  location?: string;
  registrationLink?: string;
  completedDate?: string;
  isFeatured?: boolean;
  displayOrder: number;
  contentJson: object;
};

function richDoc(opts: {
  heroImage: string;
  intro: string;
  linkHref: string;
  linkLabel: string;
}): object {
  const { heroImage, intro, linkHref, linkLabel } = opts;
  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1, textAlign: 'center' },
        content: [{ type: 'text', text: 'Overview' }],
      },
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [
          { type: 'text', text: intro },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 2, textAlign: 'left' },
        content: [{ type: 'text', text: 'What we built' }],
      },
      {
        type: 'paragraph',
        attrs: { textAlign: 'left' },
        content: [
          { type: 'text', text: 'This initiative combines ' },
          { type: 'text', marks: [{ type: 'bold' }], text: 'hands-on engineering' },
          { type: 'text', text: ' with ' },
          { type: 'text', marks: [{ type: 'italic' }], text: 'student-led research' },
          { type: 'text', text: '. See the ' },
          {
            type: 'text',
            marks: [{ type: 'link', attrs: { href: linkHref, target: '_blank' } }],
            text: linkLabel,
          },
          { type: 'text', text: ' for more context.' },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 3, textAlign: 'left' },
        content: [{ type: 'text', text: 'Key highlights' }],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Cross-functional teams from CS, IS, and MIS' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Industry mentors and faculty advisors' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Open-source artifacts published on GitHub' }],
              },
            ],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { level: 3, textAlign: 'left' },
        content: [{ type: 'text', text: 'Timeline' }],
      },
      {
        type: 'orderedList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Discovery & problem framing (Week 1–2)' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Prototype & user testing (Week 3–5)' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Demo day & documentation (Week 6)' }],
              },
            ],
          },
        ],
      },
      {
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: '"MSC projects are where classroom theory meets real impact on campus and in the community."',
              },
            ],
          },
        ],
      },
      {
        type: 'paragraph',
        attrs: { textAlign: 'right' },
        content: [{ type: 'text', text: '— MSC Executive Board' }],
      },
      {
        type: 'image',
        attrs: {
          src: heroImage,
          alt: 'Project showcase photo',
          title: 'Showcase',
        },
      },
      {
        type: 'paragraph',
        attrs: { textAlign: 'center' },
        content: [
          { type: 'text', text: 'Gallery image embedded with the rich text editor.' },
        ],
      },
    ],
  };
}

const STOCK: StockProject[] = [
  {
    title: 'Campus IoT Smart Garden',
    category: 'Workshop',
    status: 'completed',
    excerpt:
      'Sensor-driven irrigation and soil monitoring for the Henry Sy grounds — built with ESP32, MQTT, and a React dashboard.',
    description:
      'A completed MSC portfolio project deploying IoT sensors across campus planters with live telemetry and automated watering schedules.',
    imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1200&auto=format&fit=crop',
    author: 'MSC IoT Committee',
    color: '#7FBA00',
    tags: ['IoT', 'ESP32', 'MQTT', 'React'],
    link: 'https://github.com',
    github: 'https://github.com',
    completedDate: '2025-11-15',
    isFeatured: true,
    displayOrder: 1,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1464226184884-fa280b87f399?w=1200&auto=format&fit=crop',
      intro:
        'Our smart garden network monitors moisture, temperature, and light levels across twelve beds near the LS building.',
      linkHref: 'https://github.com',
      linkLabel: 'GitHub repository',
    }),
  },
  {
    title: 'MSC Analytics Command Center',
    category: 'Seminar',
    status: 'completed',
    excerpt:
      'Interactive Power BI and Supabase pipeline visualizing member engagement, event attendance, and project outcomes.',
    description:
      'End-to-end analytics stack with ETL jobs, semantic models, and executive dashboards for MSC leadership.',
    imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop',
    author: 'Data Analytics Team',
    color: '#00A4EF',
    tags: ['Power BI', 'SQL', 'Supabase', 'Dashboard'],
    link: 'https://dlsu.edu.ph',
    github: 'https://github.com',
    completedDate: '2025-09-20',
    isFeatured: false,
    displayOrder: 2,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?w=1200&auto=format&fit=crop',
      intro:
        'Leadership now tracks KPIs in one place — from hackathon registrations to project completion rates.',
      linkHref: 'https://dlsu.edu.ph',
      linkLabel: 'DLSU homepage',
    }),
  },
  {
    title: 'La Salle AI Research Portal',
    category: 'Outreach',
    status: 'completed',
    excerpt:
      'A searchable portal of student ML papers, notebooks, and demo videos with semantic search powered by embeddings.',
    description:
      'Portfolio showcase for MSC machine learning research with full-text search, tagging, and TipTap article pages.',
    imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=1200&auto=format&fit=crop',
    author: 'AI & ML Committee',
    color: '#FFB900',
    tags: ['Python', 'FastAPI', 'Embeddings', 'Research'],
    link: 'https://github.com',
    github: 'https://github.com',
    completedDate: '2025-12-01',
    isFeatured: true,
    displayOrder: 3,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1200&auto=format&fit=crop',
      intro:
        'Students publish reproducible notebooks and link them to conference submissions in a unified catalog.',
      linkHref: 'https://github.com',
      linkLabel: 'open-source monorepo',
    }),
  },
  {
    title: 'Spring Hackathon 2026: Build for Good',
    category: 'Hackathon',
    status: 'upcoming',
    excerpt:
      '48-hour campus hackathon focused on sustainability, accessibility, and student wellness. Teams of 3–5 welcome.',
    description:
      'Upcoming MSC flagship hackathon with workshops, mentor office hours, and prizes for best social impact projects.',
    imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop',
    author: 'MSC Events Team',
    color: '#F25022',
    tags: ['Hackathon', 'Teams', 'Prizes', '2026'],
    dateDisplay: 'March 14, 2026',
    timeDisplay: '8:00 AM',
    location: 'Teresa Yuchengco Auditorium, DLSU Manila',
    registrationLink: 'https://forms.gle/example-hackathon-2026',
    isFeatured: true,
    displayOrder: 4,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop',
      intro:
        'Join 200+ builders for a weekend of prototyping. Food, swag, and mentor support provided throughout.',
      linkHref: 'https://forms.gle/example-hackathon-2026',
      linkLabel: 'registration form',
    }),
  },
  {
    title: 'Full-Stack Workshop: React & Supabase',
    category: 'Workshop',
    status: 'upcoming',
    excerpt:
      'Hands-on session building a CMS with React 19, Vite, Tailwind, and Supabase — from auth to rich text.',
    description:
      'Workshop covering modern full-stack patterns used in the MSC website rebuild, including TipTap and RLS policies.',
    imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&auto=format&fit=crop',
    author: 'Web & Cloud Committee',
    color: '#00A4EF',
    tags: ['React', 'Supabase', 'Workshop', 'TipTap'],
    dateDisplay: 'February 22, 2026',
    timeDisplay: '1:30 PM',
    location: 'Gokongwei Hall Lab 404',
    registrationLink: 'https://forms.gle/example-react-workshop',
    displayOrder: 5,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&auto=format&fit=crop',
      intro:
        'Bring your laptop — we will scaffold a project, wire up admin auth, and deploy to production in one afternoon.',
      linkHref: 'https://forms.gle/example-react-workshop',
      linkLabel: 'workshop signup',
    }),
  },
  {
    title: 'AI Masterclass: Practical Prompt Engineering',
    category: 'Masterclass',
    status: 'upcoming',
    excerpt:
      'Faculty-led deep dive into LLM workflows, evaluation, and responsible use for student projects and research.',
    description:
      'Masterclass on prompt patterns, RAG basics, and building safe AI features — open to all MSC members.',
    imageUrl: 'https://images.unsplash.com/photo-1535378917042-10a22a959da5?w=1200&auto=format&fit=crop',
    author: 'Dr. Maria Santos (Guest Speaker)',
    color: '#7FBA00',
    tags: ['AI', 'Prompt Engineering', 'Masterclass', 'Ethics'],
    dateDisplay: 'April 5, 2026',
    timeDisplay: '10:00 AM',
    location: 'Online via Zoom (link sent after RSVP)',
    registrationLink: 'https://forms.gle/example-ai-masterclass',
    displayOrder: 6,
    contentJson: richDoc({
      heroImage: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1200&auto=format&fit=crop',
      intro:
        'Learn evaluation frameworks and guardrails before shipping copilots in production student apps.',
      linkHref: 'https://forms.gle/example-ai-masterclass',
      linkLabel: 'RSVP link',
    }),
  },
];

async function resolveCategoryId(name: string): Promise<string> {
  const { data: existing } = await supabase
    .from('project_categories')
    .select('id')
    .eq('name', name)
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  const { data: created, error } = await supabase
    .from('project_categories')
    .insert({ name })
    .select('id')
    .single();
  if (error) throw error;
  return created.id as string;
}

async function syncTags(projectId: string, names: string[]): Promise<void> {
  await supabase.from('projects_tags').delete().eq('project_id', projectId);
  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    let tagId: string | undefined;
    const { data: existing } = await supabase.from('tags').select('id').eq('name', name).maybeSingle();
    if (existing?.id) {
      tagId = existing.id as string;
    } else {
      const { data: created, error } = await supabase.from('tags').insert({ name }).select('id').single();
      if (error) throw error;
      tagId = created.id as string;
    }
    await supabase.from('projects_tags').insert({ project_id: projectId, tag_id: tagId });
  }
}

async function seedOne(item: StockProject): Promise<'inserted' | 'skipped'> {
  const { data: existing } = await supabase
    .from('projects')
    .select('id')
    .eq('title', item.title)
    .maybeSingle();
  if (existing?.id) {
    console.log(`  skip  ${item.title} (already exists)`);
    return 'skipped';
  }

  const categoryId = await resolveCategoryId(item.category);
  const today = new Date().toISOString().slice(0, 10);

  const row = {
    title: item.title,
    description: item.description,
    excerpt: item.excerpt,
    category_id: categoryId,
    status: item.status,
    article_id: null,
    image_url: item.imageUrl,
    cover_image_url: item.imageUrl,
    content_json: item.contentJson,
    author: item.author,
    color: item.color,
    weblink: item.link ?? '',
    github: item.github ?? '',
    date_display: item.dateDisplay ?? '',
    time_display: item.timeDisplay ?? '',
    location: item.location ?? '',
    registration_link: item.registrationLink ?? '',
    completed_date: item.completedDate ?? '',
    is_featured: item.isFeatured ?? false,
    is_visible: true,
    display_order: item.displayOrder,
    start_date: today,
    published_at: item.status === 'completed' ? `${item.completedDate ?? today}T00:00:00Z` : null,
  };

  const { data: created, error } = await supabase.from('projects').insert(row).select('id').single();
  if (error) throw error;

  await syncTags(created.id as string, item.tags);
  console.log(`  added ${item.title} [${item.status}]`);
  return 'inserted';
}

async function main() {
  console.log('Seeding stock MSC projects & events…\n');
  let inserted = 0;
  let skipped = 0;
  for (const item of STOCK) {
    const result = await seedOne(item);
    if (result === 'inserted') inserted++;
    else skipped++;
  }
  console.log(`\nDone. ${inserted} inserted, ${skipped} skipped.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
