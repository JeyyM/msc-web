import { useState, useEffect, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, X } from 'lucide-react';
import ImageGalleryModal from '../ImageGallery';
import { PAGE_ICONS, PAGE_ICON_NAMES, getPageIcon } from '../../lib/pageIcons';

export interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'date' | 'url' | 'email' | 'toggle' | 'gallery' | 'icon';
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  half?: boolean;
  rows?: number;
}

const inputClass =
  'w-full max-w-full min-w-0 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent transition-colors bg-gray-50 focus:bg-white';

function FieldHint({ text }: { text?: string }) {
  if (!text) return null;
  return <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">{text}</p>;
}

const ICONS_PER_PAGE = 25;

function IconPickerModal({
  isOpen,
  onClose,
  selectedIcon,
  onSelect,
}: {
  isOpen: boolean;
  onClose: () => void;
  selectedIcon: string;
  onSelect: (icon: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setCurrentPage(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredIcons = PAGE_ICON_NAMES.filter((icon) =>
    icon.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const totalPages = Math.max(1, Math.ceil(filteredIcons.length / ICONS_PER_PAGE));
  const page = Math.min(currentPage, totalPages - 1);
  const currentIcons = filteredIcons.slice(page * ICONS_PER_PAGE, (page + 1) * ICONS_PER_PAGE);

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-lg max-w-md w-full max-h-[70vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-display font-bold text-gray-900">Choose an icon</h3>
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 flex items-center justify-center rounded-xl bg-gray-100 text-gray-600 hover:text-red-500 hover:bg-red-50 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(0);
            }}
            placeholder="Search icons…"
            className={inputClass}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {currentIcons.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No icons match that search.</p>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {currentIcons.map((iconName) => {
                const IconComponent = PAGE_ICONS[iconName];
                const selected = selectedIcon === iconName;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => {
                      onSelect(iconName);
                      onClose();
                    }}
                    title={iconName}
                    className={`aspect-square rounded-xl border p-1 transition-all hover:scale-105 flex flex-col items-center justify-center gap-0.5 ${
                      selected
                        ? 'border-[#00A4EF] bg-[#00A4EF]/10 text-[#00A4EF]'
                        : 'border-gray-200 bg-white hover:border-[#00A4EF]/40 text-gray-600'
                    }`}
                  >
                    <IconComponent size={18} />
                    <span className="text-[8px] text-center truncate w-full leading-tight mt-0.5">
                      {iconName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500 font-medium">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function IconSelect({
  label,
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const name = value || 'Sparkles';
  const Icon = getPageIcon(name);

  return (
    <div className="min-w-0">
      {label && <label className="block text-sm font-semibold text-gray-700 mb-1.5">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm flex items-center gap-3 hover:bg-white hover:border-[#00A4EF] focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none transition-all"
      >
        <div className="w-8 h-8 rounded-xl bg-[#00A4EF]/10 flex items-center justify-center flex-shrink-0">
          <Icon size={18} className="text-[#00A4EF]" />
        </div>
        <span className="text-gray-900 font-medium flex-1 text-left truncate">{name}</span>
        <ChevronDown size={18} className="text-gray-400 flex-shrink-0" />
      </button>
      <IconPickerModal
        isOpen={open}
        onClose={() => setOpen(false)}
        selectedIcon={name}
        onSelect={onChange}
      />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-3xl font-display font-bold text-gray-900">{title}</h1>
          {description && <p className="text-gray-500 mt-1">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-3 min-w-0">{children}</div>}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  children,
  actions,
  collapsible = true,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  collapsible?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const showBody = !collapsible || !collapsed;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-8 overflow-hidden min-w-0">
      <div
        className={`flex items-center justify-between gap-4 px-6 py-5 border-b border-gray-100 ${collapsible ? 'cursor-pointer select-none hover:bg-gray-50/80 transition-colors' : ''}`}
        onClick={collapsible ? () => setCollapsed((c) => !c) : undefined}
        role={collapsible ? 'button' : undefined}
        aria-expanded={collapsible ? !collapsed : undefined}
      >
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-display font-bold text-gray-900">{title}</h2>
          {description && <p className="text-sm text-gray-500 mt-1 leading-relaxed">{description}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {actions && (
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              {actions}
            </div>
          )}
          {collapsible &&
            (collapsed ? (
              <ChevronDown size={18} className="text-gray-400" />
            ) : (
              <ChevronUp size={18} className="text-gray-400" />
            ))}
        </div>
      </div>
      {showBody && <div className="px-6 py-6 min-w-0">{children}</div>}
    </div>
  );
}

export function FormField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (key: string, val: unknown) => void;
}) {
  const [showImageGallery, setShowImageGallery] = useState(false);
  const isIconField = field.key === 'icon_name' || field.type === 'icon';
  const isImageUrlField =
    (field.key.includes('image') || field.key.includes('photo') || field.key.includes('logo')) &&
    (field.type === 'url' || field.type === 'gallery' || !field.type);

  if (isIconField) {
    return (
      <IconSelect
        label={`${field.label}${field.required ? ' *' : ''}`}
        value={typeof value === 'string' ? value : ''}
        onChange={(name) => onChange(field.key, name)}
      />
    );
  }

  if (isImageUrlField) {
    const url = typeof value === 'string' ? value : '';
    return (
      <>
        <div className="min-w-0">
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            {field.label}
            {field.required && ' *'}
          </label>
          <div className="flex flex-wrap items-start gap-3">
            <button
              type="button"
              onClick={() => setShowImageGallery(true)}
              className="px-4 py-2.5 bg-[#00A4EF] text-white rounded-xl hover:bg-[#0090d4] transition-colors flex items-center gap-2 flex-shrink-0 font-medium"
            >
              <ImageIcon size={18} />
              <span className="hidden sm:inline">Gallery</span>
            </button>
            {url && (
              <div className="flex-shrink-0">
                <img
                  src={url}
                  alt="Preview"
                  className="max-h-36 max-w-full w-auto rounded-xl object-cover border border-gray-200"
                />
              </div>
            )}
          </div>
          <FieldHint text={field.hint} />
        </div>
        <ImageGalleryModal
          isOpen={showImageGallery}
          onClose={() => setShowImageGallery(false)}
          currentImageUrl={url}
          onSelectImage={(next) => onChange(field.key, next)}
        />
      </>
    );
  }

  if (field.type === 'textarea') {
    return (
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          {field.label}
          {field.required && ' *'}
        </label>
        <textarea
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(field.key, e.target.value)}
          rows={field.rows ?? 4}
          placeholder={field.placeholder}
          className={`${inputClass} resize-none`}
        />
        <FieldHint text={field.hint} />
      </div>
    );
  }

  if (field.type === 'select') {
    return (
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          {field.label}
          {field.required && ' *'}
        </label>
        <select
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(field.key, e.target.value)}
          className={inputClass}
        >
          <option value="">Select...</option>
          {field.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <FieldHint text={field.hint} />
      </div>
    );
  }

  if (field.type === 'toggle') {
    return (
      <div className="min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onChange(field.key, !value)}
            className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-[#00A4EF]' : 'bg-gray-300'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : ''}`}
            />
          </button>
          <label className="text-sm font-semibold text-gray-700 min-w-0">{field.label}</label>
        </div>
        <FieldHint text={field.hint} />
      </div>
    );
  }

  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
        {field.label}
        {field.required && ' *'}
      </label>
      <input
        type={field.type || 'text'}
        value={value == null ? '' : String(value)}
        onChange={(e) =>
          onChange(field.key, field.type === 'number' ? Number(e.target.value) : e.target.value)
        }
        placeholder={field.placeholder}
        className={inputClass}
      />
      <FieldHint text={field.hint} />
    </div>
  );
}

export function DynamicForm({
  fields,
  data,
  onChange,
  className = '',
}: {
  fields: FieldDef[];
  data: Record<string, unknown>;
  onChange: (key: string, val: unknown) => void;
  className?: string;
}) {
  const rows: FieldDef[][] = [];
  let i = 0;
  while (i < fields.length) {
    if (fields[i].half && i + 1 < fields.length && fields[i + 1].half) {
      rows.push([fields[i], fields[i + 1]]);
      i += 2;
    } else {
      rows.push([fields[i]]);
      i++;
    }
  }

  return (
    <div className={`space-y-5 min-w-0 ${className}`}>
      {rows.map((row, idx) =>
        row.length === 2 ? (
          <div
            key={idx}
            className="grid min-w-0 grid-cols-1 md:grid-cols-2 gap-5 md:items-start [&>*]:min-w-0"
          >
            {row.map((f) => (
              <FormField key={f.key} field={f} value={data[f.key]} onChange={onChange} />
            ))}
          </div>
        ) : (
          <FormField key={row[0].key} field={row[0]} value={data[row[0].key]} onChange={onChange} />
        ),
      )}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-[#00A4EF] mx-auto" />
        <p className="mt-4 text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}
