import { useState, useEffect } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import { PageHeader, SectionCard, DynamicForm, LoadingSpinner, type FieldDef } from '../../components/admin/AdminUI';
import { useFetch, useUpsert, useDelete } from '../../hooks/useSupabase';
import { SOCIAL_PLATFORMS, type SocialLink } from '../../lib/socialIcons';

const orgFields: FieldDef[] = [
  { key: 'org_name', label: 'Organization Name' },
  { key: 'org_email', label: 'Contact Email', type: 'email', half: true },
  { key: 'org_phone', label: 'Phone', half: true },
  { key: 'org_address', label: 'Address', type: 'textarea', rows: 3 },
  { key: 'org_tagline', label: 'Footer tagline', type: 'textarea', rows: 3 },
  { key: 'discord_url', label: 'Discord invite URL', type: 'url' },
  { key: 'logo_url', label: 'Logo', type: 'gallery' },
];

const inputClass =
  'w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent transition-colors bg-gray-50 focus:bg-white';

export default function SettingsPage() {
  const { data: settingsRows, loading: sL, refetch: refetchSettings } = useFetch<{
    id: string;
    key: string;
    value: string;
  }>('site_settings');
  const { data: socialLinks, loading: socL, refetch: refetchSocial } = useFetch<SocialLink>(
    'social_links',
    { order: { column: 'sort_order' } },
  );
  const { upsert: upsertSetting } = useUpsert<{ id?: string; key: string; value: string }>('site_settings');
  const { upsert: upsertSocial } = useUpsert<SocialLink>('social_links');
  const { remove: removeSocial } = useDelete('social_links');

  const [form, setForm] = useState<Record<string, string>>({});
  const [settingsMap, setSettingsMap] = useState<Record<string, { id: string; key: string; value: string }>>(
    {},
  );
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const map: Record<string, { id: string; key: string; value: string }> = {};
    const formData: Record<string, string> = {};
    for (const row of settingsRows) {
      map[row.key] = row;
      formData[row.key] = row.value;
    }
    setSettingsMap(map);
    setForm(formData);
  }, [settingsRows]);

  useEffect(() => {
    setSocials([...socialLinks]);
  }, [socialLinks]);

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      for (const field of orgFields) {
        const existing = settingsMap[field.key];
        const row = existing
          ? { ...existing, value: form[field.key] || '' }
          : { key: field.key, value: form[field.key] || '' };
        const saved = await upsertSetting(row, 'key');
        if (!saved) throw new Error(`Failed to save ${field.key}`);
      }

      for (let i = 0; i < socials.length; i++) {
        const s = socials[i];
        const isNew = typeof s.id === 'string' && s.id.startsWith('new-');
        const row = isNew
          ? { platform: s.platform, url: s.url, sort_order: i }
          : { id: s.id, platform: s.platform, url: s.url, sort_order: i };
        const saved = await upsertSocial(row as Partial<SocialLink>);
        if (!saved) throw new Error('Failed to save a social link');
      }

      await Promise.all([refetchSettings(true), refetchSocial(true)]);
      setMsg('Saved.');
    } catch {
      setMsg('Error saving. Make sure you are signed in as an admin and schema.sql has been applied.');
    }
    setSaving(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const addSocialLink = () => {
    const used = socials.map((s) => s.platform);
    const available = SOCIAL_PLATFORMS.find((p) => !used.includes(p.value));
    setSocials([
      ...socials,
      {
        id: 'new-' + Date.now(),
        platform: available?.value || 'facebook',
        url: '',
        sort_order: socials.length,
      },
    ]);
  };

  const handleDeleteSocial = async (index: number) => {
    const link = socials[index];
    const label = SOCIAL_PLATFORMS.find((p) => p.value === link.platform)?.label || link.platform;
    if (!window.confirm(`Remove ${label}?`)) return;
    if (link.id && !String(link.id).startsWith('new-')) {
      await removeSocial(link.id);
    }
    setSocials((prev) => prev.filter((_, i) => i !== index));
  };

  const updateSocial = (index: number, field: 'platform' | 'url', value: string) => {
    const updated = [...socials];
    updated[index] = { ...updated[index], [field]: value };
    setSocials(updated);
  };

  if (sL || socL) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 pb-16">
      <PageHeader
        title="Site Settings"
        description="Organization details and social links used in the footer and contact page."
      >
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white rounded-xl font-medium shadow-sm hover:bg-[#007A53] transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <Save size={18} />
          {saving ? 'Saving…' : 'Save all changes'}
        </button>
      </PageHeader>

      {msg && (
        <div
          role="status"
          className={
            'mb-6 px-4 py-3 rounded-xl text-sm font-semibold border ' +
            (msg.startsWith('Error')
              ? 'bg-red-50 text-red-800 border-red-100'
              : 'bg-green-50 text-green-800 border-green-100')
          }
        >
          {msg}
        </div>
      )}

      <SectionCard
        title="Organization"
        description="Name, email, phone, address, Discord, and logo shown across the public site."
        collapsible={false}
      >
        <DynamicForm
          fields={orgFields}
          data={form}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: String(v ?? '') }))}
        />
      </SectionCard>

      <SectionCard
        title="Social media"
        description="These links appear in the footer."
        collapsible={false}
      >
        {socials.length === 0 ? (
          <p className="text-gray-400 text-sm italic py-6 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 mb-5">
            No social links yet. Add one below.
          </p>
        ) : (
          <div className="space-y-4 mb-5">
            {socials.map((s, i) => (
              <div key={s.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-gray-100">
                  <span className="font-display font-semibold text-gray-900">
                    {SOCIAL_PLATFORMS.find((p) => p.value === s.platform)?.label ?? s.platform}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDeleteSocial(i)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                    title="Remove link"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Platform</label>
                    <select
                      value={s.platform}
                      onChange={(e) => updateSocial(i, 'platform', e.target.value)}
                      className={inputClass}
                    >
                      {SOCIAL_PLATFORMS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-0">
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Profile URL</label>
                    <input
                      type="url"
                      value={s.url}
                      onChange={(e) => updateSocial(i, 'url', e.target.value)}
                      placeholder="https://…"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={addSocialLink}
          className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#00A4EF] border-2 border-dashed border-[#00A4EF]/30 rounded-xl hover:bg-[#00A4EF]/5 transition-colors w-full"
        >
          <Plus size={18} />
          Add social link
        </button>
      </SectionCard>
    </div>
  );
}
