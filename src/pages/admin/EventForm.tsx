import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Image as ImageIcon, Calendar, MapPin, Link as LinkIcon, Clock } from 'lucide-react';
import { eventsApi, EVENT_CATEGORY_NAMES, EVENT_STATUS_NAMES } from '../../lib/supabase';
import { Event } from '../../types';
import ImageGalleryModal from '../../components/ImageGallery';
import { LoadingSpinner } from '../../components/admin/AdminUI';

const MS_COLORS = ['#00A4EF', '#7FBA00', '#FFB900', '#F25022'];

const emptyEvent: Omit<Event, 'id'> = {
  title: '',
  date: '',
  time: '',
  shortDescription: '',
  fullDescription: '',
  imageUrl: '',
  category: 'Workshop',
  location: '',
  status: 'Upcoming',
  isFeatured: false,
  registrationLink: '',
  displayOrder: 0,
  color: '#00A4EF',
};

export default function EventForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [formData, setFormData] = useState<Omit<Event, 'id'>>(emptyEvent);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [galleryOpen, setGalleryOpen] = useState(false);

  useEffect(() => {
    if (!isEditing || !id) return;
    let cancelled = false;
    (async () => {
      try {
        const event = await eventsApi.getById(id);
        if (cancelled) return;
        setFormData({
          title: event.title,
          date: event.date,
          time: event.time,
          shortDescription: event.shortDescription,
          fullDescription: event.fullDescription,
          imageUrl: event.imageUrl,
          category: event.category,
          location: event.location,
          status: event.status,
          isFeatured: event.isFeatured,
          registrationLink: event.registrationLink,
          displayOrder: event.displayOrder,
          color: event.color || '#00A4EF',
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load this event.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isEditing]);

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
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isEditing && id) {
        await eventsApi.update(id, formData);
      } else {
        await eventsApi.create(formData);
      }
      navigate('/admin/events');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event…" />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/admin/events')}
          className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-500"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl font-display font-bold text-gray-900">
            {isEditing ? 'Edit Event' : 'Create New Event'}
          </h2>
          <p className="text-gray-500 mt-1">
            {isEditing ? 'Update event details below.' : 'Fill in the information for the new event.'}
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
              className="w-full sm:w-64 h-40 rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden shrink-0 relative group"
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
                    <span className="text-white text-sm font-medium">Change Image</span>
                  </div>
                </>
              ) : (
                <div className="text-center p-4">
                  <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <span className="text-sm text-gray-500 font-medium">Gallery</span>
                </div>
              )}
            </button>
            <div className="flex-1 w-full">
              <label className="block text-sm font-bold text-gray-700 mb-2">Event banner</label>
              <button
                type="button"
                onClick={() => setGalleryOpen(true)}
                className="px-4 py-2.5 bg-[#7FBA00] text-white rounded-xl hover:bg-[#659400] transition-colors font-medium text-sm"
              >
                Choose from gallery
              </button>
              <p className="text-xs text-gray-500 mt-2">Recommended size: 1200x630px (16:9).</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Event Title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white text-lg font-medium"
                placeholder="e.g., Intro to Azure Cloud"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Date</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Calendar className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Time</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Clock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Location</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                  placeholder="e.g., Velasco Hall 101 or Teams"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              >
                {formData.category &&
                  !(EVENT_CATEGORY_NAMES as readonly string[]).includes(formData.category) && (
                  <option value={formData.category}>{formData.category}</option>
                )}
                {EVENT_CATEGORY_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              >
                {EVENT_STATUS_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Accent color</label>
              <div className="flex gap-2">
                {MS_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, color: c }))}
                    className={`w-9 h-9 rounded-full border-2 ${formData.color === c ? 'border-gray-900 scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Short Description</label>
            <textarea
              name="shortDescription"
              value={formData.shortDescription}
              onChange={handleChange}
              rows={2}
              maxLength={200}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none"
              placeholder="A brief summary for the event card."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Full Description</label>
            <textarea
              name="fullDescription"
              value={formData.fullDescription}
              onChange={handleChange}
              rows={6}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none"
              placeholder="Detailed description of the event, speakers, agenda, etc."
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Registration Link (Optional)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <LinkIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="url"
                name="registrationLink"
                value={formData.registrationLink}
                onChange={handleChange}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
                placeholder="https://forms.office.com/..."
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-4 border-t border-gray-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                  className="sr-only"
                />
                <div
                  className={`w-11 h-6 rounded-full transition-colors ${formData.isFeatured ? 'bg-[#FFB900]' : 'bg-gray-300'}`}
                >
                  <div
                    className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform ${formData.isFeatured ? 'translate-x-5' : 'translate-x-0'}`}
                  />
                </div>
              </div>
              <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">
                Featured
              </span>
            </label>

            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-700 mb-2">Display Order</label>
              <input
                type="number"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleChange}
                className="w-32 px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#7FBA00] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/events')}
            className="px-6 py-2.5 rounded-xl font-medium text-gray-600 hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-medium bg-[#7FBA00] text-white hover:bg-[#659400] transition-colors flex items-center gap-2 shadow-sm disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Event'}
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
