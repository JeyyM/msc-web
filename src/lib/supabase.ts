import { createClient } from '@supabase/supabase-js';
import { Person, Event, Project, ContactMessage } from '../types';
import { ContentCache } from './cache';
import {
  committeeForReclassifiedVp,
  isVicePresidentRole,
} from './officers';
import { normalizeTipTapDoc } from './richTextContent';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Check your .env file.',
  );
}

export function formatSupabaseError(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const e = err as { message?: string; details?: string; hint?: string; code?: string };
  const parts = [e.message, e.details, e.hint].filter(
    (part): part is string => typeof part === 'string' && part.trim().length > 0,
  );
  const body = parts.length > 0 ? parts.join(' — ') : fallback;
  if (e.code === '23503') {
    return `That role or committee is not in the lookup list. Pick an existing one, or re-run schema.sql so new names can be added. ${body}`;
  }
  if (e.code === '23505') {
    return `A record with these details already exists. ${body}`;
  }
  return body;
}

/** Max admin UI session duration from login (client-enforced). */
export const MAX_ADMIN_SESSION_MS = 3 * 24 * 60 * 60 * 1000;

const AUTH_PERSIST_KEY = 'msc_auth_persist';
const SESSION_DEADLINE_KEY = 'msc_session_deadline';

export function setAuthPersistence(persist: boolean): void {
  localStorage.setItem(AUTH_PERSIST_KEY, persist ? '1' : '0');
}

export function getAuthPersistence(): boolean {
  return localStorage.getItem(AUTH_PERSIST_KEY) === '1';
}

export function getAuthStorageBucket(): Storage {
  if (typeof window === 'undefined') return localStorage;
  return getAuthPersistence() ? localStorage : sessionStorage;
}

export function clearAllSupabaseAuthStorage(): void {
  if (typeof window === 'undefined') return;
  for (const store of [sessionStorage, localStorage]) {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k?.startsWith('sb-')) keys.push(k);
    }
    keys.forEach((k) => store.removeItem(k));
  }
}

export function setSessionDeadlineFromNow(): void {
  const until = Date.now() + MAX_ADMIN_SESSION_MS;
  getAuthStorageBucket().setItem(SESSION_DEADLINE_KEY, String(until));
}

export function clearSessionDeadline(): void {
  localStorage.removeItem(SESSION_DEADLINE_KEY);
  sessionStorage.removeItem(SESSION_DEADLINE_KEY);
}

export function migrateLegacySessionDeadline(): void {
  const bucket = getAuthStorageBucket();
  if (!bucket.getItem(SESSION_DEADLINE_KEY)) {
    bucket.setItem(SESSION_DEADLINE_KEY, String(Date.now() + MAX_ADMIN_SESSION_MS));
  }
}

export function isSessionDeadlineExpired(): boolean {
  const raw = getAuthStorageBucket().getItem(SESSION_DEADLINE_KEY);
  if (!raw) return false;
  return Date.now() > parseInt(raw, 10);
}

function createSupabaseAuthStorage(): Storage {
  return {
    get length() {
      return getAuthStorageBucket().length;
    },
    clear() {
      clearAllSupabaseAuthStorage();
    },
    key(index: number) {
      return getAuthStorageBucket().key(index);
    },
    getItem(key: string) {
      return getAuthStorageBucket().getItem(key);
    },
    setItem(key: string, value: string) {
      getAuthStorageBucket().setItem(key, value);
    },
    removeItem(key: string) {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    },
  };
}

const supabaseAuthStorage =
  typeof window !== 'undefined' ? createSupabaseAuthStorage() : localStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storage: supabaseAuthStorage,
  },
});

if (typeof window !== 'undefined') {
  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) return;
    migrateLegacySessionDeadline();
    if (isSessionDeadlineExpired()) {
      clearSessionDeadline();
      void supabase.auth.signOut();
    }
  });
}

// ─── Database row types (snake_case from Supabase) ───────────────────────────

export interface MemberRow {
  id: string;
  full_name: string;
  role: string;
  committee: string;
  category: Person['category'];
  image_url: string;
  bio: string;
  display_order: number;
  is_active: boolean;
  color: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventRow {
  id: string;
  title: string;
  start_datetime: string;
  end_datetime: string;
  short_desc: string;
  full_desc: string;
  image_url: string;
  category_id: string;
  location: string;
  status_id: string;
  article_id: string | null;
  is_featured: boolean | null;
  reg_link: string | null;
  display_order: number | null;
  color: string | null;
  created_at: string;
  updated_at: string;
  event_categories?: { name: string } | { name: string }[] | null;
  event_status?: { name: string } | { name: string }[] | null;
}

const EVENT_SELECT = `
  *,
  event_categories!category_id ( name ),
  event_status!status_id ( name )
`;

/** Student org activity categories (HFHGC-style — not technology tracks) */
export const ACTIVITY_CATEGORY_NAMES = [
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
  'Other',
] as const;

/** @deprecated Use ACTIVITY_CATEGORY_NAMES — kept for legacy EventForm */
export const EVENT_CATEGORY_NAMES = ACTIVITY_CATEGORY_NAMES;
export const EVENT_STATUS_NAMES = ['Upcoming', 'Past'] as const;
/** @deprecated Use ACTIVITY_CATEGORY_NAMES */
export const PROJECT_CATEGORY_NAMES = ACTIVITY_CATEGORY_NAMES;

function embedName(rel: { name: string } | { name: string }[] | null | undefined): string {
  if (!rel) return '';
  if (Array.isArray(rel)) return rel[0]?.name ?? '';
  return rel.name ?? '';
}

function splitTimestamp(value: string | null | undefined): { date: string; time: string } {
  if (!value) return { date: '', time: '' };
  const normalized = value.replace('T', ' ');
  const [datePart, timePart = ''] = normalized.split(' ');
  return { date: (datePart || '').slice(0, 10), time: timePart.slice(0, 5) };
}

function toTimestamp(date: string, time: string): string {
  const d = date.trim() || new Date().toISOString().slice(0, 10);
  let t = time.trim() || '00:00';
  if (/^\d{1,2}:\d{2}$/.test(t)) {
    const [h, m] = t.split(':');
    t = `${h.padStart(2, '0')}:${m}:00`;
  } else if (!/^\d{2}:\d{2}:\d{2}/.test(t)) {
    t = '00:00:00';
  }
  return `${d} ${t}`;
}

async function resolveLookupId(
  table: 'event_categories' | 'event_status' | 'project_categories',
  name: string,
): Promise<string> {
  const trimmed = name.trim();
  if (trimmed) {
    const { data, error } = await supabase.from(table).select('id').eq('name', trimmed).maybeSingle();
    if (error) throw error;
    if (data?.id) return data.id as string;
  }
  const { data: fallback, error: fallbackError } = await supabase.from(table).select('id').limit(1).maybeSingle();
  if (fallbackError) throw fallbackError;
  if (!fallback?.id) throw new Error(`No rows in ${table}`);
  return fallback.id as string;
}

export function rowToEvent(row: EventRow): Event {
  const start = splitTimestamp(row.start_datetime);
  const statusName = embedName(row.event_status);
  return {
    id: row.id,
    title: row.title,
    date: start.date,
    time: start.time,
    shortDescription: row.short_desc ?? '',
    fullDescription: row.full_desc ?? '',
    imageUrl: row.image_url ?? '',
    category: embedName(row.event_categories),
    location: row.location ?? '',
    status: statusName === 'Past' ? 'Past' : 'Upcoming',
    isFeatured: Boolean(row.is_featured),
    registrationLink: row.reg_link ?? '',
    displayOrder: row.display_order ?? 0,
    color: row.color ?? undefined,
  };
}

// ─── Mappers: DB row → app type ───────────────────────────────────────────────

export function rowToPerson(row: MemberRow): Person {
  return {
    id: row.id,
    fullName: row.full_name,
    role: row.role,
    committee: row.committee,
    category: row.category,
    imageUrl: row.image_url,
    bio: row.bio,
    displayOrder: row.display_order,
    isActive: row.is_active,
    color: row.color ?? undefined,
  };
}

// ─── Mappers: app type → DB insert/update payload ────────────────────────────

export function personToRow(p: Partial<Person>): Partial<MemberRow> {
  const row: Partial<MemberRow> = {};
  if (p.fullName !== undefined) row.full_name = p.fullName;
  if (p.role !== undefined) row.role = p.role;
  if (p.committee !== undefined) row.committee = p.committee;
  if (p.category !== undefined) row.category = p.category;
  if (p.imageUrl !== undefined) row.image_url = p.imageUrl;
  if (p.bio !== undefined) row.bio = p.bio;
  if (p.displayOrder !== undefined) row.display_order = p.displayOrder;
  if (p.isActive !== undefined) row.is_active = p.isActive;
  if (p.color !== undefined) row.color = p.color ?? null;
  return row;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type NamedLookup = { id: string; name: string };

function isFkConflict(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  if (e.code === '23503') return true;
  return (e.message ?? '').toLowerCase().includes('foreign key');
}

async function ensureNamedLookup(
  table: 'roles' | 'committees',
  value: string,
  optional: boolean,
): Promise<NamedLookup | null> {
  const trimmed = value.trim();
  if (!trimmed) {
    if (optional) return null;
    throw new Error(table === 'roles' ? 'Role is required.' : 'Committee is required.');
  }

  const { data: rows, error } = await supabase.from(table).select('id, name');
  if (error) throw new Error(formatSupabaseError(error, `Could not load ${table}.`));
  const list = (rows ?? []) as NamedLookup[];
  const match = list.find((row) => row.name === trimmed || row.id === trimmed);
  if (match) return match;

  const { data: created, error: insertError } = await supabase
    .from(table)
    .insert({ name: trimmed })
    .select('id, name')
    .single();
  if (!insertError) return created as NamedLookup;

  if ((insertError as { code?: string }).code === '23505') {
    const { data: again } = await supabase.from(table).select('id, name').eq('name', trimmed).limit(1);
    if (again?.[0]) return again[0] as NamedLookup;
  }

  throw new Error(
    formatSupabaseError(
      insertError,
      `“${trimmed}” is not a known ${table === 'roles' ? 'role' : 'committee'}. Pick one from the list, or re-run schema.sql so admins can add new names.`,
    ),
  );
}

async function membersStoreLookupIds(): Promise<boolean> {
  const { data } = await supabase.from('members').select('role, committee').limit(40);
  return (data ?? []).some(
    (row) => UUID_RE.test(String(row.role ?? '')) || UUID_RE.test(String(row.committee ?? '')),
  );
}

async function hydratePersonLookups(people: Person[]): Promise<Person[]> {
  if (!people.some((p) => UUID_RE.test(p.role) || UUID_RE.test(p.committee))) return people;
  const [{ data: roles }, { data: committees }] = await Promise.all([
    supabase.from('roles').select('id, name'),
    supabase.from('committees').select('id, name'),
  ]);
  const roleMap = Object.fromEntries(((roles ?? []) as NamedLookup[]).map((r) => [r.id, r.name]));
  const committeeMap = Object.fromEntries(
    ((committees ?? []) as NamedLookup[]).map((c) => [c.id, c.name]),
  );
  return people.map((p) => ({
    ...p,
    role: roleMap[p.role] ?? p.role,
    committee: committeeMap[p.committee] ?? p.committee,
  }));
}

async function memberPayload(person: Partial<Person>, preferIds: boolean): Promise<Partial<MemberRow>[]> {
  const roleRef = person.role !== undefined
    ? await ensureNamedLookup('roles', person.role, false)
    : null;
  const committeeRef = person.committee !== undefined
    ? await ensureNamedLookup('committees', person.committee, true)
    : null;

  const base = personToRow(person);
  const asNames: Partial<MemberRow> = { ...base };
  const asIds: Partial<MemberRow> = { ...base };
  if (roleRef) {
    asNames.role = roleRef.name;
    asIds.role = roleRef.id;
  }
  if (person.committee !== undefined) {
    asNames.committee = committeeRef?.name ?? '';
    asIds.committee = committeeRef?.id ?? '';
  }
  return preferIds ? [asIds, asNames] : [asNames, asIds];
}

async function eventToLivePayload(e: Partial<Event>, existing?: EventRow): Promise<Record<string, unknown>> {
  const start = toTimestamp(e.date ?? splitTimestamp(existing?.start_datetime).date, e.time ?? splitTimestamp(existing?.start_datetime).time);
  const payload: Record<string, unknown> = {};
  if (e.title !== undefined) payload.title = e.title;
  if (e.date !== undefined || e.time !== undefined) {
    payload.start_datetime = start;
    payload.end_datetime = existing?.end_datetime || start;
  }
  if (e.shortDescription !== undefined) payload.short_desc = e.shortDescription;
  if (e.fullDescription !== undefined) payload.full_desc = e.fullDescription;
  if (e.imageUrl !== undefined) payload.image_url = e.imageUrl;
  if (e.location !== undefined) payload.location = e.location;
  if (e.isFeatured !== undefined) payload.is_featured = e.isFeatured;
  if (e.registrationLink !== undefined) payload.reg_link = e.registrationLink || '';
  if (e.displayOrder !== undefined) payload.display_order = e.displayOrder;
  if (e.color !== undefined) payload.color = e.color ?? null;
  if (e.category !== undefined) payload.category_id = await resolveLookupId('event_categories', e.category);
  if (e.status !== undefined) payload.status_id = await resolveLookupId('event_status', e.status);
  return payload;
}

// ─── Members API ─────────────────────────────────────────────────────────────

export const membersApi = {
  getAll: async (): Promise<Person[]> => {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) throw error;
    return hydratePersonLookups((data as MemberRow[]).map(rowToPerson));
  },

  getById: async (id: string): Promise<Person> => {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    const [person] = await hydratePersonLookups([rowToPerson(data as MemberRow)]);
    return person;
  },

  create: async (person: Omit<Person, 'id'>): Promise<Person> => {
    const preferIds = await membersStoreLookupIds();
    const attempts = await memberPayload(person, preferIds);
    let lastError: unknown;
    for (const payload of attempts) {
      const { data, error } = await supabase.from('members').insert(payload).select().single();
      if (!error) {
        ContentCache.removeAllForTable('members');
        const [saved] = await hydratePersonLookups([rowToPerson(data as MemberRow)]);
        return saved;
      }
      lastError = error;
      if (!isFkConflict(error)) break;
    }
    throw new Error(formatSupabaseError(lastError, 'Failed to save member.'));
  },

  update: async (id: string, person: Partial<Person>): Promise<Person> => {
    const preferIds = await membersStoreLookupIds();
    const attempts = await memberPayload(person, preferIds);
    let lastError: unknown;
    for (const payload of attempts) {
      const { data, error } = await supabase
        .from('members')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (!error) {
        ContentCache.removeAllForTable('members');
        const [saved] = await hydratePersonLookups([rowToPerson(data as MemberRow)]);
        return saved;
      }
      lastError = error;
      if (!isFkConflict(error)) break;
    }
    throw new Error(formatSupabaseError(lastError, 'Failed to save member.'));
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase.from('members').delete().eq('id', id);
    if (error) throw error;
    ContentCache.removeAllForTable('members');
  },

  /** Reclassify Executive Board vice presidents as Committee Heads (keeps committee when set). */
  moveVicePresidentsToCommitteeHeads: async (): Promise<{ moved: Person[] }> => {
    const all = await membersApi.getAll();
    const candidates = all.filter(
      (m) =>
        m.isActive &&
        m.category === 'Executive Board' &&
        isVicePresidentRole(m.role),
    );
    const moved: Person[] = [];

    for (const person of candidates) {
      const committee = committeeForReclassifiedVp(person);
      const patch: Partial<Person> = { category: 'Committee Head' };
      if (committee) patch.committee = committee;
      const updated = await membersApi.update(person.id, patch);
      moved.push(updated);
    }

    return { moved };
  },
};

// ─── Events API ──────────────────────────────────────────────────────────────

export const eventsApi = {
  getAll: async (): Promise<Event[]> => {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .order('display_order', { ascending: true });
    if (error) throw error;
    return (data as EventRow[]).map(rowToEvent);
  },

  getById: async (id: string): Promise<Event> => {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('id', id)
      .single();
    if (error) throw error;
    return rowToEvent(data as EventRow);
  },

  create: async (event: Omit<Event, 'id'>): Promise<Event> => {
    const payload = await eventToLivePayload(event);
    if (!payload.start_datetime) {
      payload.start_datetime = toTimestamp(event.date, event.time);
      payload.end_datetime = payload.start_datetime;
    }
    if (payload.is_featured === undefined) payload.is_featured = false;
    if (payload.display_order === undefined) payload.display_order = event.displayOrder ?? 0;
    if (payload.reg_link === undefined) payload.reg_link = event.registrationLink || '';
    const { data, error } = await supabase
      .from('events')
      .insert(payload)
      .select(EVENT_SELECT)
      .single();
    if (error) throw error;
    ContentCache.removeAllForTable('events');
    return rowToEvent(data as EventRow);
  },

  update: async (id: string, event: Partial<Event>): Promise<Event> => {
    const { data: existing, error: existingError } = await supabase
      .from('events')
      .select(EVENT_SELECT)
      .eq('id', id)
      .single();
    if (existingError) throw existingError;
    const payload = await eventToLivePayload(event, existing as EventRow);
    const { data, error } = await supabase
      .from('events')
      .update(payload)
      .eq('id', id)
      .select(EVENT_SELECT)
      .single();
    if (error) throw error;
    ContentCache.removeAllForTable('events');
    return rowToEvent(data as EventRow);
  },

  delete: async (id: string): Promise<void> => {
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw error;
    ContentCache.removeAllForTable('events');
  },
};

// ─── Storage / CDN helpers ───────────────────────────────────────────────────
//
//  Supabase Storage acts as a CDN automatically for public buckets.
//  Public CDN URL format:
//  https://<ref>.supabase.co/storage/v1/object/public/<bucket>/<path>

export type StorageBucket = 'members' | 'events';

/**
 * Upload a file to a Supabase Storage bucket and return its public CDN URL.
 * @param bucket  - 'members' or 'events'
 * @param file    - The File object from an <input type="file">
 * @param folder  - Optional sub-folder, e.g. the record id
 */
export async function uploadImage(
  bucket: StorageBucket,
  file: File,
  folder = '',
): Promise<string> {
  const ext = file.name.split('.').pop();
  const fileName = `${folder ? folder + '/' : ''}${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file, { upsert: true, cacheControl: '3600' });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
  return data.publicUrl;
}

/**
 * Delete a file from a Supabase Storage bucket by its full CDN URL.
 * Safe to call even if the URL is empty or not from this bucket.
 */
export async function deleteImage(
  bucket: StorageBucket,
  publicUrl: string,
): Promise<void> {
  if (!publicUrl) return;

  // Extract the path after "/public/<bucket>/"
  const marker = `/object/public/${bucket}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return; // not our CDN URL, skip

  const filePath = publicUrl.slice(idx + marker.length);
  const { error } = await supabase.storage.from(bucket).remove([filePath]);
  if (error) throw error;
}

/**
 * Build a public CDN URL without making a network request.
 * Useful for displaying an already-stored image.
 */
export function getPublicUrl(bucket: StorageBucket, filePath: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl;
}

// ─── Project row type ────────────────────────────────────────────────────────

export interface ProjectRow {
  id: string;
  title: string;
  start_date: string;
  complete_date: string | null;
  category_id: string;
  description: string;
  article_id: string | null;
  weblink: string | null;
  github: string | null;
  is_featured: boolean | null;
  display_order: number | null;
  color: string | null;
  image_url?: string | null;
  status?: string | null;
  excerpt?: string | null;
  cover_image_url?: string | null;
  content_json?: unknown;
  author?: string | null;
  published_at?: string | null;
  date_display?: string | null;
  time_display?: string | null;
  location?: string | null;
  registration_link?: string | null;
  completed_date?: string | null;
  is_visible?: boolean | null;
  legacy_event_id?: string | null;
  created_at: string;
  updated_at: string;
  project_categories?: { name: string } | { name: string }[] | null;
  projects_tags?: { tags: { name: string } | { name: string }[] | null }[] | null;
}

const PROJECT_SELECT = `
  *,
  project_categories!category_id ( name ),
  projects_tags ( tags ( name ) )
`;

function embedTagNames(
  rel: ProjectRow['projects_tags'],
): string[] {
  if (!rel) return [];
  return rel.flatMap((entry) => {
    const t = entry.tags;
    if (!t) return [];
    if (Array.isArray(t)) return t.map((x) => x.name);
    return [t.name];
  }).filter(Boolean);
}

export function rowToProject(row: ProjectRow): Project {
  const cover = (row.cover_image_url || row.image_url || '').trim();
  return {
    id: row.id,
    title: row.title,
    category: embedName(row.project_categories),
    status: row.status === 'upcoming' ? 'upcoming' : 'completed',
    imageUrl: row.image_url ?? '',
    coverImageUrl: cover,
    description: row.description ?? '',
    excerpt: row.excerpt ?? row.description ?? '',
    contentJson: normalizeTipTapDoc(row.content_json ?? row.description),
    tags: embedTagNames(row.projects_tags),
    link: row.weblink ?? '',
    github: row.github ?? '',
    author: row.author ?? '',
    publishedAt: row.published_at ?? row.start_date ?? '',
    dateDisplay: row.date_display ?? '',
    timeDisplay: row.time_display ?? '',
    location: row.location ?? '',
    registrationLink: row.registration_link ?? '',
    completedDate: row.completed_date ?? '',
    isFeatured: Boolean(row.is_featured),
    isVisible: row.is_visible !== false,
    displayOrder: row.display_order ?? 0,
    color: row.color ?? undefined,
  };
}

async function syncProjectTags(projectId: string, names: string[]): Promise<void> {
  const { error: delError } = await supabase.from('projects_tags').delete().eq('project_id', projectId);
  if (delError) throw delError;

  for (const raw of names) {
    const name = raw.trim();
    if (!name) continue;
    const { data: existing, error: findError } = await supabase
      .from('tags')
      .select('id')
      .eq('name', name)
      .maybeSingle();
    if (findError) throw findError;
    let tagId = existing?.id as string | undefined;
    if (!tagId) {
      const { data: created, error: createError } = await supabase
        .from('tags')
        .insert({ name })
        .select('id')
        .single();
      if (createError) throw createError;
      tagId = created.id as string;
    }
    const { error: linkError } = await supabase
      .from('projects_tags')
      .insert({ project_id: projectId, tag_id: tagId });
    if (linkError) throw linkError;
  }
}

async function projectToLivePayload(p: Partial<Project>, existing?: ProjectRow): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {};
  if (p.title !== undefined) payload.title = p.title;
  if (p.description !== undefined) payload.description = p.description;
  if (p.excerpt !== undefined) payload.excerpt = p.excerpt;
  if (p.imageUrl !== undefined) payload.image_url = p.imageUrl;
  if (p.coverImageUrl !== undefined) payload.cover_image_url = p.coverImageUrl;
  if (p.contentJson !== undefined) payload.content_json = normalizeTipTapDoc(p.contentJson);
  if (p.link !== undefined) payload.weblink = p.link || '';
  if (p.github !== undefined) payload.github = p.github || '';
  if (p.isFeatured !== undefined) payload.is_featured = p.isFeatured;
  if (p.isVisible !== undefined) payload.is_visible = p.isVisible;
  if (p.displayOrder !== undefined) payload.display_order = p.displayOrder;
  if (p.color !== undefined) payload.color = p.color ?? null;
  if (p.status !== undefined) payload.status = p.status;
  if (p.author !== undefined) payload.author = p.author;
  if (p.publishedAt !== undefined) {
    payload.published_at = p.publishedAt ? new Date(p.publishedAt).toISOString() : null;
  }
  if (p.dateDisplay !== undefined) payload.date_display = p.dateDisplay;
  if (p.timeDisplay !== undefined) payload.time_display = p.timeDisplay;
  if (p.location !== undefined) payload.location = p.location;
  if (p.registrationLink !== undefined) payload.registration_link = p.registrationLink || '';
  if (p.completedDate !== undefined) payload.completed_date = p.completedDate;
  if (p.category !== undefined) payload.category_id = await resolveLookupId('project_categories', p.category);
  if (!existing) {
    payload.start_date = new Date().toISOString().slice(0, 10);
    payload.article_id = null;
    if (payload.status === undefined) payload.status = 'upcoming';
    if (payload.is_visible === undefined) payload.is_visible = true;
    if (payload.content_json === undefined) {
      payload.content_json = normalizeTipTapDoc(null);
    }
  }
  return payload;
}

export const projectsApi = {
  getAll: async (): Promise<Project[]> => {
    const { data, error } = await supabase
      .from('projects')
      .select(PROJECT_SELECT)
      .order('display_order', { ascending: true });
    if (error) {
      throw new Error(formatSupabaseError(error, 'Failed to load projects.'));
    }
    return (data as ProjectRow[]).map(rowToProject);
  },

  getById: async (id: string): Promise<Project> => {
    const { data, error } = await supabase
      .from('projects')
      .select(PROJECT_SELECT)
      .eq('id', id)
      .single();
    if (error) throw error;
    return rowToProject(data as ProjectRow);
  },

  create: async (project: Omit<Project, 'id'>): Promise<Project> => {
    const payload = await projectToLivePayload(project);
    if (payload.is_featured === undefined) payload.is_featured = false;
    if (payload.display_order === undefined) payload.display_order = project.displayOrder ?? 0;
    const { data, error } = await supabase
      .from('projects')
      .insert(payload)
      .select(PROJECT_SELECT)
      .single();
    if (error) throw error;
    if (project.tags?.length) await syncProjectTags((data as ProjectRow).id, project.tags);
    ContentCache.removeAllForTable('projects');
    const created = await projectsApi.getById((data as ProjectRow).id);
    return created;
  },

  update: async (id: string, project: Partial<Project>): Promise<Project> => {
    const { data: existing, error: existingError } = await supabase
      .from('projects')
      .select(PROJECT_SELECT)
      .eq('id', id)
      .single();
    if (existingError) throw existingError;
    const payload = await projectToLivePayload(project, existing as ProjectRow);
    const { error } = await supabase.from('projects').update(payload).eq('id', id);
    if (error) throw error;
    if (project.tags !== undefined) await syncProjectTags(id, project.tags);
    ContentCache.removeAllForTable('projects');
    return projectsApi.getById(id);
  },

  delete: async (id: string): Promise<void> => {
    await supabase.from('projects_tags').delete().eq('project_id', id);
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw error;
    ContentCache.removeAllForTable('projects');
  },
};

// ─── Contact Messages ─────────────────────────────────────────────────────

export interface ContactMessageRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function rowToContactMessage(row: ContactMessageRow): ContactMessage {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

export interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
}

export const contactApi = {
  submit: async (form: ContactFormData): Promise<void> => {
    const { error } = await supabase.from('contact_messages').insert({
      first_name: form.firstName,
      last_name: form.lastName,
      email: form.email,
      subject: form.subject,
      message: form.message,
    });
    if (error) throw error;
  },
};
