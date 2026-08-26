import { useState, useEffect } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import {
  PageHeader,
  SectionCard,
  DynamicForm,
  LoadingSpinner,
  IconSelect,
  type FieldDef,
} from '../../components/admin/AdminUI';
import { useFetch, useFetchSingle, useUpsert, useDelete } from '../../hooks/useSupabase';
import { getPageIcon } from '../../lib/pageIcons';
import {
  FALLBACK_ABOUT,
  stripForUpsert,
  type AboutPage,
  type CoreValue,
} from '../../lib/pageContent';

const headerFields: FieldDef[] = [
  { key: 'heading_prefix', label: 'Heading (before accent)', half: true },
  { key: 'heading_accent', label: 'Heading accent', half: true },
  { key: 'subtitle', label: 'Subtitle', type: 'textarea', rows: 3 },
  { key: 'image_url', label: 'Story image', type: 'gallery' },
];

const missionFields: FieldDef[] = [
  { key: 'mission_title', label: 'Title' },
  { key: 'mission_body', label: 'Body', type: 'textarea', rows: 5 },
];

const visionFields: FieldDef[] = [
  { key: 'vision_title', label: 'Title' },
  { key: 'vision_body', label: 'Body', type: 'textarea', rows: 5 },
];

const creditsFields: FieldDef[] = [
  { key: 'credits_label', label: 'Label' },
  { key: 'credits_title', label: 'Committee title' },
  { key: 'credits_heads', label: 'Heads heading', half: true },
  { key: 'credits_devs', label: 'Developers heading', half: true },
];

const inputClass =
  'w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent transition-colors bg-gray-50 focus:bg-white';

const SAVE_ERROR =
  'Error saving. Make sure you are signed in as an admin and schema.sql has been applied.';

export default function EditAbout() {
  const { data: about, loading: aL, refetch: refetchAbout } =
    useFetchSingle<AboutPage>('about_page');
  const { data: values, loading: vL, refetch: refetchValues } = useFetch<CoreValue>(
    'core_values',
    { order: { column: 'sort_order' } },
  );
  const { upsert: upsertAbout } = useUpsert<AboutPage>('about_page');
  const { upsert: upsertValue } = useUpsert<CoreValue>('core_values');
  const { remove: removeValue } = useDelete('core_values');

  const [form, setForm] = useState<Record<string, unknown>>({ ...FALLBACK_ABOUT });
  const [valueList, setValueList] = useState<CoreValue[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (about) setForm({ ...about });
    else if (!aL) setForm({ ...FALLBACK_ABOUT });
  }, [about, aL]);

  useEffect(() => {
    setValueList([...values]);
  }, [values]);

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const savedAbout = await upsertAbout(stripForUpsert(form) as Partial<AboutPage>);
      if (!savedAbout) throw new Error('about');

      for (let i = 0; i < valueList.length; i++) {
        const v = valueList[i];
        const saved = await upsertValue(
          stripForUpsert({
            ...v,
            sort_order: i,
          }) as Partial<CoreValue>,
        );
        if (!saved) throw new Error('value');
      }

      await Promise.all([refetchAbout(true), refetchValues(true)]);
      setMsg('Saved.');
    } catch {
      setMsg(SAVE_ERROR);
    }
    setSaving(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const addValue = () => {
    setValueList((prev) => [
      ...prev,
      {
        id: 'new-' + Date.now(),
        title: '',
        description: '',
        icon_name: 'Sparkles',
        color: '#00A4EF',
        sort_order: prev.length,
      },
    ]);
  };

  const handleDeleteValue = async (index: number) => {
    const value = valueList[index];
    if (!window.confirm(`Remove “${value.title || 'this value'}”?`)) return;
    if (value.id && !String(value.id).startsWith('new-')) {
      await removeValue(value.id);
    }
    setValueList((prev) => prev.filter((_, i) => i !== index));
  };

  const updateValue = (index: number, patch: Partial<CoreValue>) => {
    setValueList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  if (aL || vL) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 pb-16">
      <PageHeader
        title="Edit About"
        description="Headline, story image, mission, vision, core values, and credits. Save all changes when you are ready to publish."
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
        title="Header & story"
        description="Headline, introduction, and the photo on the About page."
        collapsible={false}
      >
        <DynamicForm
          fields={headerFields}
          data={form}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>

      <SectionCard title="Mission" description="Mission block on the About page." collapsible={false}>
        <DynamicForm
          fields={missionFields}
          data={form}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>

      <SectionCard title="Vision" description="Vision block on the About page." collapsible={false}>
        <DynamicForm
          fields={visionFields}
          data={form}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>

      <SectionCard
        title="Core values"
        description="Value cards shown in a two-column grid. Color is a hex value used for the icon."
        collapsible={false}
      >
        {valueList.length === 0 ? (
          <p className="text-gray-400 text-sm italic py-6 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 mb-5">
            No core values yet. Add one below.
          </p>
        ) : (
          <div className="space-y-4 mb-5">
            {valueList.map((value, i) => {
              const Icon = getPageIcon(value.icon_name);
              return (
                <div key={value.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${value.color || '#00A4EF'}1A` }}
                      >
                        <Icon size={20} style={{ color: value.color || '#00A4EF' }} />
                      </div>
                      <span className="font-display font-semibold text-gray-900 truncate">
                        {value.title.trim() || 'Untitled value'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteValue(i)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                      title="Remove value"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="md:col-span-2 min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title</label>
                      <input
                        value={value.title}
                        onChange={(e) => updateValue(i, { title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2 min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Description
                      </label>
                      <textarea
                        value={value.description}
                        onChange={(e) => updateValue(i, { description: e.target.value })}
                        rows={3}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                    <IconSelect
                      label="Icon"
                      value={value.icon_name}
                      onChange={(name) => updateValue(i, { icon_name: name })}
                    />
                    <div className="min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Color (hex)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={/^#[0-9A-Fa-f]{6}$/.test(value.color) ? value.color : '#00A4EF'}
                          onChange={(e) => updateValue(i, { color: e.target.value })}
                          className="h-10 w-12 rounded-lg border border-gray-200 cursor-pointer bg-white p-1"
                        />
                        <input
                          value={value.color}
                          onChange={(e) => updateValue(i, { color: e.target.value })}
                          placeholder="#00A4EF"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={addValue}
          className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#00A4EF] border-2 border-dashed border-[#00A4EF]/30 rounded-xl hover:bg-[#00A4EF]/5 transition-colors w-full"
        >
          <Plus size={18} />
          Add core value
        </button>
      </SectionCard>

      <SectionCard
        title="Credits"
        description="Developed-by block at the bottom of the About page."
        collapsible={false}
      >
        <DynamicForm
          fields={creditsFields}
          data={form}
          onChange={(k, v) => setForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>
    </div>
  );
}
