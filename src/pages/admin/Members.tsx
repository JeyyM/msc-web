import { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, ChevronUp, ChevronDown, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { membersApi } from '../../lib/supabase';
import { useMembers } from '../../hooks/useSupabaseData';
import { useFetchSingle, useUpsert } from '../../hooks/useSupabase';
import {
  DynamicForm,
  LoadingSpinner,
  PageHeader,
  SectionCard,
  type FieldDef,
} from '../../components/admin/AdminUI';
import {
  FALLBACK_OFFICERS,
  stripForUpsert,
  type OfficersPage,
} from '../../lib/pageContent';
import {
  committeeKey,
  coreMembersList,
  isLeaderCategory,
  isVicePresidentRole,
  leaderMemberCommittee,
  sortByPriority,
  sortLeaders,
} from '../../lib/officers';
import type { Person } from '../../types';

const headingFields: FieldDef[] = [
  { key: 'heading_prefix', label: 'Heading (before accent)', half: true },
  { key: 'heading_accent', label: 'Heading accent', half: true },
  { key: 'subtitle', label: 'Subtitle', type: 'textarea', rows: 3 },
];

const SAVE_ERROR =
  'Could not save. Sign in as an admin and re-run schema.sql if the officers_page table is missing.';

function PersonRow({
  person,
  badge,
  canMoveUp,
  canMoveDown,
  moving,
  onMove,
  onDelete,
  deleting,
}: {
  person: Person;
  badge: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  moving: boolean;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors">
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          disabled={!canMoveUp || moving}
          onClick={() => onMove(-1)}
          className="p-0.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Move up"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={!canMoveDown || moving}
          onClick={() => onMove(1)}
          className="p-0.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
          aria-label="Move down"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-100 overflow-hidden">
        {person.imageUrl ? (
          <img
            className="h-10 w-10 rounded-full object-cover"
            src={person.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="h-10 w-10 flex items-center justify-center text-xs font-bold text-gray-400">
            {person.fullName.slice(0, 1)}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-gray-900 truncate">{person.fullName}</div>
        <div className="text-sm text-gray-500 truncate">{person.role}</div>
      </div>
      <span className="hidden sm:inline-flex px-2.5 py-1 text-[11px] font-semibold rounded-full bg-gray-100 text-gray-600">
        {badge}
      </span>
      <div className="flex gap-2">
        <Link
          to={`/admin/members/${person.id}/edit`}
          className="p-2 rounded-lg text-[#00A4EF] hover:bg-[#00A4EF]/10"
        >
          <Edit2 className="w-4 h-4" />
        </Link>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="p-2 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-40"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function Members() {
  const { members, loading, error, refetch } = useMembers();
  const { data: officersRow, loading: headingLoading, refetch: refetchHeading } =
    useFetchSingle<OfficersPage>('officers_page');
  const { upsert: upsertHeading } = useUpsert<OfficersPage>('officers_page');

  const [heading, setHeading] = useState<Record<string, unknown>>({ ...FALLBACK_OFFICERS });
  const [savingHeading, setSavingHeading] = useState(false);
  const [headingMsg, setHeadingMsg] = useState('');
  const [migrationMsg, setMigrationMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const vpMigrationStarted = useRef(false);

  useEffect(() => {
    if (officersRow) setHeading({ ...officersRow });
    else if (!headingLoading) setHeading({ ...FALLBACK_OFFICERS });
  }, [officersRow, headingLoading]);

  useEffect(() => {
    if (loading || error || vpMigrationStarted.current) return;
    const vpsOnBoard = members.filter(
      (m) => m.isActive && m.category === 'Executive Board' && isVicePresidentRole(m.role),
    );
    if (vpsOnBoard.length === 0) return;

    vpMigrationStarted.current = true;
    void (async () => {
      setMoving(true);
      try {
        const { moved } = await membersApi.moveVicePresidentsToCommitteeHeads();
        if (moved.length > 0) await refetch();
        if (moved.length > 0) {
          setMigrationMsg(
            `Moved ${moved.length} vice president${moved.length === 1 ? '' : 's'} to Committee Heads.`,
          );
          setTimeout(() => setMigrationMsg(''), 8000);
        }
      } catch (err) {
        setMigrationMsg(
          err instanceof Error ? err.message : 'Could not move vice presidents to Committee Heads.',
        );
      } finally {
        setMoving(false);
      }
    })();
  }, [loading, error, members, refetch]);

  const matchesSearch = (person: Person) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      person.fullName.toLowerCase().includes(q) ||
      person.role.toLowerCase().includes(q) ||
      person.committee.toLowerCase().includes(q)
    );
  };

  const leaders = useMemo(
    () => members.filter((m) => m.isActive && isLeaderCategory(m.category)).sort(sortLeaders),
    [members],
  );

  const boardLeaders = useMemo(
    () => leaders.filter((m) => m.category === 'Executive Board'),
    [leaders],
  );
  const committeeLeaders = useMemo(
    () => leaders.filter((m) => m.category === 'Committee Head'),
    [leaders],
  );

  const groups = useMemo(() => {
    return leaders.filter(matchesSearch).map((leader) => ({
      leader,
      executives: members
        .filter(
          (m) =>
            m.isActive &&
            m.category === 'Member' &&
            committeeKey(m.committee) === committeeKey(leaderMemberCommittee(leader)),
        )
        .sort(sortByPriority)
        .filter(matchesSearch),
    }));
  }, [leaders, members, searchTerm]);

  const coreMembers = useMemo(
    () => coreMembersList(members).filter(matchesSearch),
    [members, searchTerm],
  );

  const unassigned = useMemo(
    () =>
      members
        .filter(
          (m) =>
            m.isActive &&
            m.category === 'Member' &&
            !leaders.some(
              (l) =>
                committeeKey(leaderMemberCommittee(l)) === committeeKey(m.committee),
            ),
        )
        .sort(sortByPriority)
        .filter(matchesSearch),
    [members, leaders, searchTerm],
  );

  const hidden = useMemo(
    () => members.filter((m) => !m.isActive || m.category === 'Alumni').filter(matchesSearch),
    [members, searchTerm],
  );

  const boardGroups = useMemo(
    () => groups.filter((g) => g.leader.category === 'Executive Board'),
    [groups],
  );
  const committeeGroups = useMemo(
    () => groups.filter((g) => g.leader.category === 'Committee Head'),
    [groups],
  );

  const handleSaveHeading = async () => {
    setSavingHeading(true);
    setHeadingMsg('');
    const saved = await upsertHeading(stripForUpsert(heading) as Partial<OfficersPage>);
    setSavingHeading(false);
    if (!saved) {
      setHeadingMsg(SAVE_ERROR);
      return;
    }
    await refetchHeading(true);
    setHeadingMsg('Saved.');
    setTimeout(() => setHeadingMsg(''), 4000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this member?')) return;
    setDeletingId(id);
    try {
      await membersApi.delete(id);
      await refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete member.');
    } finally {
      setDeletingId(null);
    }
  };

  const moveInList = async (list: Person[], index: number, dir: -1 | 1) => {
    const nextIndex = index + dir;
    if (nextIndex < 0 || nextIndex >= list.length) return;
    const next = [...list];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    setMoving(true);
    try {
      await Promise.all(next.map((person, i) => membersApi.update(person.id, { displayOrder: i })));
      await refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setMoving(false);
    }
  };

  const renderLeaderBlock = (
    group: (typeof groups)[number],
    leaderIndex: number,
    tierGroups: typeof groups,
    siblings: Person[],
  ) => (
    <div key={group.leader.id} className="py-2">
      {group.leader.category === 'Committee Head' && group.leader.committee.trim() && (
        <div className="px-4 sm:px-6 pt-3 pb-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F25022]">
            {group.leader.committee.trim()}
          </p>
        </div>
      )}
      <PersonRow
        person={group.leader}
        badge={group.leader.category}
        canMoveUp={!searchTerm && leaderIndex > 0}
        canMoveDown={!searchTerm && leaderIndex < tierGroups.length - 1}
        moving={moving}
        onMove={(dir) => {
          const idx = siblings.findIndex((l) => l.id === group.leader.id);
          if (idx >= 0) void moveInList(siblings, idx, dir);
        }}
        onDelete={() => void handleDelete(group.leader.id)}
        deleting={deletingId === group.leader.id}
      />
      {group.leader.category === 'Committee Head' && (
        <div className="ml-6 sm:ml-12 mr-4 mb-3 rounded-xl border border-gray-100 bg-gray-50/80 overflow-hidden">
          <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">
            Members
          </p>
          {group.executives.length === 0 ? (
            <p className="px-4 pb-3 text-sm text-gray-400">
              None yet. Edit this committee head to add members.
            </p>
          ) : (
            group.executives.map((exec, execIndex) => (
              <PersonRow
                key={exec.id}
                person={exec}
                badge="Member"
                canMoveUp={!searchTerm && execIndex > 0}
                canMoveDown={!searchTerm && execIndex < group.executives.length - 1}
                moving={moving}
                onMove={(dir) => void moveInList(group.executives, execIndex, dir)}
                onDelete={() => void handleDelete(exec.id)}
                deleting={deletingId === exec.id}
              />
            ))
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Officers"
        description="Edit the public Officers heading, then rank leaders and attach executives under each committee."
      >
        <Link
          to="/officers"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center px-4 py-2 rounded-xl font-medium text-gray-600 hover:bg-gray-100 transition-colors"
        >
          View page
        </Link>
        <Link
          to="/admin/members/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#00A4EF] text-white rounded-xl font-medium hover:bg-[#0082be] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Member
        </Link>
      </PageHeader>

      <SectionCard
        title="Page heading"
        description="This is the title and subtitle at the top of /officers."
        actions={
          <button
            type="button"
            onClick={() => void handleSaveHeading()}
            disabled={savingHeading}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#00A4EF] text-white rounded-xl font-medium hover:bg-[#0082be] transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingHeading ? 'Saving…' : 'Save heading'}
          </button>
        }
      >
        {headingLoading ? (
          <LoadingSpinner label="Loading heading…" />
        ) : (
          <div className="space-y-4">
            {headingMsg && (
              <p className={`text-sm font-medium ${headingMsg === 'Saved.' ? 'text-[#7FBA00]' : 'text-red-600'}`}>
                {headingMsg}
              </p>
            )}
            <DynamicForm
              fields={headingFields}
              data={heading}
              onChange={(key, val) => setHeading((prev) => ({ ...prev, [key]: val }))}
            />
          </div>
        )}
      </SectionCard>

      {error && (
        <div className="px-4 py-3 rounded-xl text-sm font-medium bg-red-50 text-red-800 border border-red-100">
          Could not load members: {error}
        </div>
      )}

      {migrationMsg && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            migrationMsg.includes('Moved')
              ? 'bg-green-50 text-green-800 border-green-100'
              : 'bg-amber-50 text-amber-900 border-amber-100'
          }`}
        >
          {migrationMsg}
        </div>
      )}

      <div className="relative max-w-md">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Search members..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent sm:text-sm transition-colors shadow-sm"
        />
      </div>

      <SectionCard
        title="Executive Board"
        description="Photo cards shown first on the Officers page (4 per row). Reorder with the arrows."
        collapsible={false}
      >
        {loading ? (
          <LoadingSpinner label="Loading members…" />
        ) : boardGroups.length === 0 && coreMembers.length === 0 ? (
          <p className="text-sm text-gray-500 py-4">No executive board members yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {boardGroups.map((group, i) => renderLeaderBlock(group, i, boardGroups, boardLeaders))}
            {coreMembers.length > 0 && (
              <div className="rounded-xl border border-gray-100 bg-gray-50/80 overflow-hidden">
                <p className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Members
                </p>
                {coreMembers.map((person, index) => (
                  <PersonRow
                    key={person.id}
                    person={person}
                    badge="Member"
                    canMoveUp={!searchTerm && index > 0}
                    canMoveDown={!searchTerm && index < coreMembers.length - 1}
                    moving={moving}
                    onMove={(dir) => void moveInList(coreMembers, index, dir)}
                    onDelete={() => void handleDelete(person.id)}
                    deleting={deletingId === person.id}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Committee Heads"
        description="Each head appears on its own row below Executive Board. Add committee members from their edit form."
        collapsible={false}
      >
        {loading ? (
          <LoadingSpinner label="Loading members…" />
        ) : committeeGroups.length === 0 ? (
          <p className="text-sm text-gray-500 py-4">
            No committee heads yet. Add a member and set page role to Committee Head.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {committeeGroups.map((group, i) =>
              renderLeaderBlock(group, i, committeeGroups, committeeLeaders),
            )}
          </div>
        )}
      </SectionCard>

      {!loading && unassigned.length > 0 && (
        <SectionCard title="Unassigned members" description="Committee members with no matching head." collapsible={false}>
          <div className="divide-y divide-gray-100">
            {unassigned.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                badge="Member"
                canMoveUp={false}
                canMoveDown={false}
                moving={moving}
                onMove={() => undefined}
                onDelete={() => void handleDelete(person.id)}
                deleting={deletingId === person.id}
              />
            ))}
          </div>
        </SectionCard>
      )}

      {!loading && hidden.length > 0 && !searchTerm && (
        <SectionCard title="Hidden on Officers" description="Inactive or alumni members." collapsible={false}>
          <div className="divide-y divide-gray-100">
            {hidden.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                badge={person.category === 'Alumni' ? 'Alumni' : 'Inactive'}
                canMoveUp={false}
                canMoveDown={false}
                moving={moving}
                onMove={() => undefined}
                onDelete={() => void handleDelete(person.id)}
                deleting={deletingId === person.id}
              />
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
