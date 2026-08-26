import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { membersApi } from '../../lib/supabase';
import { Person } from '../../types';
import ImageGalleryModal from '../../components/ImageGallery';
import { LoadingSpinner } from '../../components/admin/AdminUI';
import { useFetch } from '../../hooks/useSupabase';
import { useMembers } from '../../hooks/useSupabaseData';
import { committeeMembersFor, CORE_COMMITTEE, sameCommittee, sortByPriority } from '../../lib/officers';

const emptyMember: Omit<Person, 'id'> = {
  fullName: '',
  role: '',
  committee: '',
  category: 'Executive Board',
  imageUrl: '',
  bio: '',
  displayOrder: 0,
  isActive: true,
};

type CommitteeMemberDraft = {
  id: string;
  fullName: string;
  role: string;
};

export default function MemberForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [formData, setFormData] = useState<Omit<Person, 'id'>>(emptyMember);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [committeeMembers, setCommitteeMembers] = useState<CommitteeMemberDraft[]>([]);
  const { members } = useMembers();
  const { data: roles, error: rolesError } = useFetch<{ id: string; name: string }>('roles', {
    order: { column: 'name' },
  });
  const { data: committees, error: committeesError } = useFetch<{ id: string; name: string }>(
    'committees',
    { order: { column: 'name' } },
  );

  useEffect(() => {
    if (!isEditing || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const member = await membersApi.getById(id);
        if (cancelled) return;
        setFormData({
          fullName: member.fullName,
          role: member.role,
          committee: member.committee,
          category:
            member.category === 'Committee Head'
              ? 'Committee Head'
              : member.category === 'Member'
                ? 'Member'
                : 'Executive Board',
          imageUrl: member.imageUrl,
          bio: member.bio,
          displayOrder: member.displayOrder,
          isActive: member.isActive,
          color: member.color,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load this member.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

  useEffect(() => {
    if (formData.category !== 'Executive Board' && formData.category !== 'Committee Head') {
      setCommitteeMembers([]);
      return;
    }
    const committee =
      formData.category === 'Executive Board' ? CORE_COMMITTEE : formData.committee.trim();
    if (formData.category === 'Committee Head' && !committee) {
      setCommitteeMembers([]);
      return;
    }
    const leader = {
      id: id ?? '',
      category: formData.category,
      committee,
      fullName: '',
      role: '',
      imageUrl: '',
      bio: '',
      displayOrder: 0,
      isActive: true,
    };
    setCommitteeMembers((prev) => {
      if (prev.some((row) => row.id.startsWith('new-'))) return prev;
      return committeeMembersFor(leader, members).map((m) => ({
        id: m.id,
        fullName: m.fullName,
        role: m.role,
      }));
    });
  }, [members, formData.category, formData.committee, id]);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
      return;
    }
    if (name === 'displayOrder') {
      setFormData((prev) => ({ ...prev, displayOrder: Number(value) }));
      return;
    }
    if (name === 'category' && value === 'Executive Board') {
      setFormData((prev) => ({ ...prev, category: value as Person['category'], committee: '' }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = isEditing && id
        ? await membersApi.update(id, formData)
        : await membersApi.create(formData);

      if (
        formData.category === 'Executive Board' ||
        (formData.category === 'Committee Head' && formData.committee.trim())
      ) {
        const committeeName =
          formData.category === 'Executive Board' ? CORE_COMMITTEE : formData.committee.trim();
        const existing = members
          .filter(
            (m) =>
              m.id !== saved.id &&
              m.category === 'Member' &&
              sameCommittee(m.committee, committeeName),
          )
          .sort(sortByPriority);
        const keptIds = new Set(
          committeeMembers.filter((row) => !row.id.startsWith('new-')).map((row) => row.id),
        );

        await Promise.all([
          ...existing
            .filter((m) => !keptIds.has(m.id))
            .map((m) => membersApi.delete(m.id)),
          ...committeeMembers.map((row, index) => {
            const payload = {
              fullName: row.fullName.trim(),
              role: row.role.trim(),
              committee: committeeName,
              category: 'Member' as const,
              imageUrl: '',
              bio: '',
              displayOrder: index,
              isActive: true,
            };
            if (!payload.fullName) return Promise.resolve();
            if (row.id.startsWith('new-')) return membersApi.create(payload);
            return membersApi.update(row.id, payload);
          }),
        ]);
      }

      navigate('/admin/members');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save member.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading member…" />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/admin/members')}
          className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-display font-bold text-gray-900">
            {isEditing ? 'Edit Member' : 'Add New Member'}
          </h2>
          <p className="text-gray-500 mt-1">
            {isEditing ? 'Update member details below.' : 'Fill in the information for the new member.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl text-sm font-medium bg-red-50 text-red-800 border border-red-100">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
      >
        <div className="p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row gap-8 items-start">
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="w-32 h-32 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden shrink-0 relative group"
            >
              {formData.imageUrl ? (
                <>
                  <img
                    src={formData.imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-white text-xs font-medium">Change</span>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                  <span className="text-xs text-gray-500 font-medium">Gallery</span>
                </div>
              )}
            </button>
            <div className="flex-1 w-full">
              <label className="block text-sm font-bold text-gray-700 mb-2">Profile photo</label>
              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="px-4 py-2.5 bg-[#00A4EF] text-white rounded-xl hover:bg-[#0082be] transition-colors font-medium text-sm"
              >
                Choose from gallery
              </button>
              <p className="text-xs text-gray-500 mt-2">
                Pick an existing image or upload a new one. Shown on the Officers page.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Role / Position</label>
              <input
                type="text"
                name="role"
                list="member-roles"
                value={formData.role}
                onChange={handleChange}
                placeholder={roles.length > 0 ? 'Pick a role or type a new one' : 'e.g. President'}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                required
              />
              <datalist id="member-roles">
                {roles.map((r) => (
                  <option key={r.id} value={r.name} />
                ))}
              </datalist>
              <p className="text-xs text-gray-500 mt-2">
                Use an existing role, or type a new name — it will be added to the list on save.
              </p>
              {rolesError && <p className="text-xs text-red-600 mt-1">{rolesError}</p>}
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Page role</label>
              {formData.category === 'Member' ? (
                <p className="px-4 py-3 rounded-xl bg-gray-50 text-sm text-gray-600">
                  Committee member — listed under the committee head, not as a photo card.
                </p>
              ) : (
                <>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              >
                <option value="Executive Board">Executive Board</option>
                <option value="Committee Head">Committee Head</option>
              </select>
              <p className="text-xs text-gray-500 mt-2">
                Executive Board shows as Core. Committee Heads appear below Core on their own rows.
              </p>
                </>
              )}
            </div>
            {formData.category === 'Executive Board' ? (
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Committee</label>
                <p className="px-4 py-3 rounded-xl bg-gray-50 text-sm text-gray-600">{CORE_COMMITTEE}</p>
                <p className="text-xs text-gray-500 mt-2">
                  Core members you add below are listed under the Executive Board section.
                </p>
              </div>
            ) : (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Committee</label>
              <input
                type="text"
                name="committee"
                list="member-committees"
                value={formData.category === 'Member' ? formData.committee : formData.committee}
                onChange={handleChange}
                required={formData.category === 'Committee Head'}
                placeholder={committees.length > 0 ? 'Pick a committee or type a new one' : 'e.g. Technology Development'}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              />
              <datalist id="member-committees">
                {committees.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
              {formData.category === 'Committee Head' && (
                <p className="text-xs text-gray-500 mt-2">
                  Members you add below are listed under this committee on the Officers page.
                </p>
              )}
              {committeesError && <p className="text-xs text-red-600 mt-1">{committeesError}</p>}
            </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Bio (Optional)</label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none"
            />
          </div>

          {(formData.category === 'Executive Board' || formData.category === 'Committee Head') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-bold text-gray-700">
                  {formData.category === 'Executive Board' ? 'Core members' : 'Committee members'}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setCommitteeMembers((prev) => [
                      ...prev,
                      { id: 'new-' + Date.now(), fullName: '', role: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#00A4EF] hover:text-[#0082be]"
                >
                  <Plus className="w-4 h-4" />
                  Add member
                </button>
              </div>
              {formData.category === 'Committee Head' && !formData.committee.trim() ? (
                <p className="text-sm text-gray-500">Pick a committee first, then add members.</p>
              ) : committeeMembers.length === 0 ? (
                <p className="text-sm text-gray-500">
                  {formData.category === 'Executive Board'
                    ? 'No Core members yet. Add the people listed under the Executive Board section.'
                    : 'No members yet. Add the people who sit under this committee head.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {committeeMembers.map((row) => (
                    <div key={row.id} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        type="text"
                        value={row.fullName}
                        onChange={(e) =>
                          setCommitteeMembers((prev) =>
                            prev.map((m) => (m.id === row.id ? { ...m, fullName: e.target.value } : m)),
                          )
                        }
                        placeholder="Full name"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none bg-gray-50 focus:bg-white text-sm"
                      />
                      <input
                        type="text"
                        value={row.role}
                        onChange={(e) =>
                          setCommitteeMembers((prev) =>
                            prev.map((m) => (m.id === row.id ? { ...m, role: e.target.value } : m)),
                          )
                        }
                        placeholder="Role / position"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none bg-gray-50 focus:bg-white text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setCommitteeMembers((prev) => prev.filter((m) => m.id !== row.id))}
                        className="p-2.5 rounded-xl text-red-600 hover:bg-red-50 self-end sm:self-auto"
                        aria-label="Remove member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-6 pt-4 border-t border-gray-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="sr-only"
                />
                <div
                  className={`w-11 h-6 rounded-full transition-colors ${formData.isActive ? 'bg-[#7FBA00]' : 'bg-gray-300'}`}
                >
                  <div
                    className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.isActive ? 'translate-x-5' : 'translate-x-0'}`}
                  />
                </div>
              </div>
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                Active Member
              </span>
            </label>

            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-700 mb-2">Priority</label>
              <input
                type="number"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleChange}
                className="w-32 px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              />
              <p className="text-xs text-gray-500 mt-1">Lower numbers appear first. You can also reorder from the Officers list.</p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/members')}
            className="px-6 py-2.5 rounded-xl font-medium text-gray-600 hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-medium bg-[#00A4EF] text-white hover:bg-[#0082be] transition-colors flex items-center gap-2 shadow-sm disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Member'}
          </button>
        </div>
      </form>

      <ImageGalleryModal
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        currentImageUrl={formData.imageUrl}
        onSelectImage={(url) => setFormData((prev) => ({ ...prev, imageUrl: url }))}
      />
    </div>
  );
}
