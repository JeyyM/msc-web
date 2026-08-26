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
  FALLBACK_HOME_HERO,
  stripForUpsert,
  type HomeCard,
  type HomeHero,
} from '../../lib/pageContent';

const heroFields: FieldDef[] = [
  { key: 'badge_text', label: 'Badge text' },
  { key: 'heading_prefix', label: 'Heading (before accent)', half: true },
  { key: 'heading_accent', label: 'Heading accent', half: true },
  { key: 'subtext', label: 'Subtext', type: 'textarea', rows: 3 },
  { key: 'cta1_label', label: 'Primary button label', half: true },
  { key: 'cta1_link', label: 'Primary button link', half: true },
  { key: 'cta2_label', label: 'Secondary button label', half: true },
  { key: 'cta2_link', label: 'Secondary button link', half: true },
  {
    key: 'marquee_terms',
    label: 'Marquee terms',
    placeholder: 'INNOVATE,BUILD,CONNECT',
    hint: 'These words scroll in the ticker under the hero. Separate each term with a comma. Spaces around commas are ignored, so "AZURE, .NET, GITHUB" works the same as "AZURE,.NET,GITHUB".',
  },
];

const featuresFields: FieldDef[] = [
  { key: 'features_title', label: 'Section title', half: true },
  { key: 'features_title_accent', label: 'Title accent', half: true },
  { key: 'features_subtitle', label: 'Section subtitle', type: 'textarea', rows: 3 },
];

const bannerFields: FieldDef[] = [
  { key: 'banner_title', label: 'Banner title' },
  { key: 'banner_cta_label', label: 'Button label', half: true },
  { key: 'banner_cta_link', label: 'Button link', half: true },
];

const CARD_VARIANTS = ['large', 'dark', 'accent', 'light'];

const inputClass =
  'w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent transition-colors bg-gray-50 focus:bg-white';

const SAVE_ERROR =
  'Error saving. Make sure you are signed in as an admin and schema.sql has been applied.';

export default function EditHome() {
  const { data: hero, loading: hL, refetch: refetchHero } = useFetchSingle<HomeHero>('home_hero');
  const { data: cards, loading: cL, refetch: refetchCards } = useFetch<HomeCard>('home_cards', {
    order: { column: 'sort_order' },
  });
  const { upsert: upsertHero } = useUpsert<HomeHero>('home_hero');
  const { upsert: upsertCard } = useUpsert<HomeCard>('home_cards');
  const { remove: removeCard } = useDelete('home_cards');

  const [heroForm, setHeroForm] = useState<Record<string, unknown>>({ ...FALLBACK_HOME_HERO });
  const [cardList, setCardList] = useState<HomeCard[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (hero) setHeroForm({ ...hero });
    else if (!hL) setHeroForm({ ...FALLBACK_HOME_HERO });
  }, [hero, hL]);

  useEffect(() => {
    setCardList([...cards]);
  }, [cards]);

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const savedHero = await upsertHero(stripForUpsert(heroForm) as Partial<HomeHero>);
      if (!savedHero) throw new Error('hero');

      for (let i = 0; i < cardList.length; i++) {
        const c = cardList[i];
        const saved = await upsertCard(
          stripForUpsert({
            ...c,
            sort_order: i,
          }) as Partial<HomeCard>,
        );
        if (!saved) throw new Error('card');
      }

      await Promise.all([refetchHero(true), refetchCards(true)]);
      setMsg('Saved.');
    } catch {
      setMsg(SAVE_ERROR);
    }
    setSaving(false);
    setTimeout(() => setMsg(''), 4000);
  };

  const addCard = () => {
    setCardList((prev) => [
      ...prev,
      {
        id: 'new-' + Date.now(),
        title: '',
        description: '',
        icon_name: 'Sparkles',
        variant: 'light',
        sort_order: prev.length,
      },
    ]);
  };

  const handleDeleteCard = async (index: number) => {
    const card = cardList[index];
    if (!window.confirm(`Remove “${card.title || 'this card'}”?`)) return;
    if (card.id && !String(card.id).startsWith('new-')) {
      await removeCard(card.id);
    }
    setCardList((prev) => prev.filter((_, i) => i !== index));
  };

  const updateCard = (index: number, patch: Partial<HomeCard>) => {
    setCardList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  if (hL || cL) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto w-full min-w-0 pb-16">
      <PageHeader
        title="Edit Home"
        description="Hero, marquee, feature cards, and the bottom banner. Save all changes when you are ready to publish."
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
        title="Hero"
        description="Badge, headline, subtext, and the two buttons at the top of the home page. Links can be a path (/contact), an anchor (#join), or a full URL."
        collapsible={false}
      >
        <DynamicForm
          fields={heroFields}
          data={heroForm}
          onChange={(k, v) => setHeroForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>

      <SectionCard
        title="Features heading"
        description="Title and subtitle above the bento grid."
        collapsible={false}
      >
        <DynamicForm
          fields={featuresFields}
          data={heroForm}
          onChange={(k, v) => setHeroForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>

      <SectionCard
        title="Feature cards"
        description="Tiles in the bento grid. Variant controls layout: large spans two columns; dark and accent use the charcoal and gold treatments."
        collapsible={false}
      >
        {cardList.length === 0 ? (
          <p className="text-gray-400 text-sm italic py-6 text-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 mb-5">
            No feature cards yet. Add one below.
          </p>
        ) : (
          <div className="space-y-4 mb-5">
            {cardList.map((card, i) => {
              const Icon = getPageIcon(card.icon_name);
              return (
                <div key={card.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#00A4EF]/10 flex items-center justify-center flex-shrink-0">
                        <Icon size={20} className="text-[#00A4EF]" />
                      </div>
                      <span className="font-display font-semibold text-gray-900 truncate">
                        {card.title.trim() || 'Untitled card'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCard(i)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                      title="Remove card"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="md:col-span-2 min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title</label>
                      <input
                        value={card.title}
                        onChange={(e) => updateCard(i, { title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2 min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Description
                      </label>
                      <textarea
                        value={card.description}
                        onChange={(e) => updateCard(i, { description: e.target.value })}
                        rows={3}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                    <IconSelect
                      label="Icon"
                      value={card.icon_name}
                      onChange={(name) => updateCard(i, { icon_name: name })}
                    />
                    <div className="min-w-0">
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Variant
                      </label>
                      <select
                        value={card.variant}
                        onChange={(e) => updateCard(i, { variant: e.target.value })}
                        className={inputClass}
                      >
                        {CARD_VARIANTS.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={addCard}
          className="flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-[#00A4EF] border-2 border-dashed border-[#00A4EF]/30 rounded-xl hover:bg-[#00A4EF]/5 transition-colors w-full"
        >
          <Plus size={18} />
          Add card
        </button>
      </SectionCard>

      <SectionCard
        title="Banner"
        description="Wide call-to-action tile at the bottom of the bento grid (not a feature card)."
        collapsible={false}
      >
        <DynamicForm
          fields={bannerFields}
          data={heroForm}
          onChange={(k, v) => setHeroForm((prev) => ({ ...prev, [k]: v }))}
        />
      </SectionCard>
    </div>
  );
}
