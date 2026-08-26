import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { formatFileSize, optimizeImageForWeb } from '../lib/imageOptimize';
import { X, Search, Upload, Image as ImageIcon, Check, ChevronLeft, ChevronRight } from 'lucide-react';

interface ImageGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImage: (imageUrl: string) => void;
  currentImageUrl?: string;
}

interface StorageImage {
  name: string;
  url: string;
  created_at: string;
  size: number;
}

const imageCache: { images: StorageImage[] | null; timestamp: number } = {
  images: null,
  timestamp: 0,
};
const CACHE_DURATION = 5 * 60 * 1000;
const MAX_UPLOAD_BEFORE_OPTIMIZE = 25 * 1024 * 1024;
const MAX_UPLOAD_AFTER_OPTIMIZE = 8 * 1024 * 1024;
const IMAGES_PER_PAGE = 20;
const BUCKET = 'website-images';

function extensionForUpload(file: File): string {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.webp')) return 'webp';
  if (lower.endsWith('.png')) return 'png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'jpg';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/png') return 'png';
  return 'jpg';
}

export default function ImageGalleryModal({
  isOpen,
  onClose,
  onSelectImage,
  currentImageUrl,
}: ImageGalleryModalProps) {
  const [images, setImages] = useState<StorageImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(currentImageUrl || null);
  const [uploadPhase, setUploadPhase] = useState<'idle' | 'optimizing' | 'uploading'>('idle');
  const [lastOptimize, setLastOptimize] = useState<{
    beforeLabel: string;
    afterLabel: string;
    reductionPercent: number;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setSelectedImage(currentImageUrl || null);
      setPage(0);
      setLastOptimize(null);
      void loadImages();
    }
  }, [isOpen, currentImageUrl]);

  const loadImages = async () => {
    try {
      setLoading(true);
      const now = Date.now();
      if (imageCache.images && now - imageCache.timestamp < CACHE_DURATION) {
        setImages(imageCache.images);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.storage.from(BUCKET).list('', {
        limit: 200,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' },
      });

      if (error) throw error;

      const imagesWithUrls = (data ?? [])
        .filter((file) => file.name !== '.emptyFolderPlaceholder')
        .map((file) => {
          const {
            data: { publicUrl },
          } = supabase.storage.from(BUCKET).getPublicUrl(file.name);
          return {
            name: file.name,
            url: publicUrl,
            created_at: file.created_at || new Date().toISOString(),
            size: file.metadata?.size || 0,
          };
        });

      imageCache.images = imagesWithUrls;
      imageCache.timestamp = now;
      setImages(imagesWithUrls);
    } catch (error) {
      console.error('Error loading images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/jpg,image/png,image/webp';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        alert('Please select an image file (JPEG, PNG, WebP)');
        return;
      }

      if (file.size > MAX_UPLOAD_BEFORE_OPTIMIZE) {
        alert(
          `Please choose an image under ${formatFileSize(MAX_UPLOAD_BEFORE_OPTIMIZE)}. It will be optimized before upload.`,
        );
        return;
      }

      try {
        setUploadPhase('optimizing');
        const result = await optimizeImageForWeb(file);

        if (result.file.size > MAX_UPLOAD_AFTER_OPTIMIZE) {
          alert(
            `After optimization this file is still ${formatFileSize(result.file.size)} (max ${formatFileSize(MAX_UPLOAD_AFTER_OPTIMIZE)}). Try a smaller image.`,
          );
          setUploadPhase('idle');
          return;
        }

        setLastOptimize({
          beforeLabel: formatFileSize(result.originalBytes),
          afterLabel: formatFileSize(result.outputBytes),
          reductionPercent: result.reductionPercent,
        });

        setUploadPhase('uploading');

        const ext = extensionForUpload(result.file);
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;

        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(fileName, result.file, {
          cacheControl: '3600',
          upsert: false,
          contentType: result.file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        });

        if (uploadError) throw uploadError;

        imageCache.images = null;
        await loadImages();

        const {
          data: { publicUrl },
        } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
        setSelectedImage(publicUrl);
      } catch (error) {
        console.error('Upload error:', error);
        alert('Failed to upload image. Please try again.');
        setLastOptimize(null);
      } finally {
        setUploadPhase('idle');
      }
    };
    input.click();
  };

  const { paginatedImages, totalPages, filteredCount } = useMemo(() => {
    const filtered = images.filter((img) =>
      img.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
    const start = page * IMAGES_PER_PAGE;
    return {
      paginatedImages: filtered.slice(start, start + IMAGES_PER_PAGE),
      totalPages: Math.ceil(filtered.length / IMAGES_PER_PAGE),
      filteredCount: filtered.length,
    };
  }, [images, searchQuery, page]);

  useEffect(() => {
    setPage(0);
  }, [searchQuery]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-display font-bold text-gray-900">Image Gallery</h2>
              <p className="text-sm text-gray-500">Select an existing image or upload a new one</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-10 w-10 rounded-xl hover:bg-gray-100 flex items-center justify-center text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {lastOptimize && (
            <p
              className="text-sm font-medium text-center mb-3 px-3 py-2 rounded-xl bg-[#00A4EF]/10 text-[#007A53] border border-[#00A4EF]/20"
              role="status"
            >
              {lastOptimize.reductionPercent > 0 ? (
                <>
                  Optimized: {lastOptimize.beforeLabel} → {lastOptimize.afterLabel}{' '}
                  <span className="whitespace-nowrap">(−{lastOptimize.reductionPercent}%)</span>
                </>
              ) : (
                <>Uploaded at {lastOptimize.afterLabel} — already compact.</>
              )}
            </p>
          )}

          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search images..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-[#00A4EF] focus:border-transparent outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void handleFileSelect()}
              disabled={uploadPhase !== 'idle'}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-900 text-white rounded-xl font-medium hover:bg-[#007A53] transition-all disabled:opacity-50"
            >
              <Upload size={18} />
              {uploadPhase === 'optimizing'
                ? 'Optimizing…'
                : uploadPhase === 'uploading'
                  ? 'Uploading…'
                  : 'Upload New'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-[#00A4EF] mx-auto" />
                <p className="mt-4 text-gray-500">Loading images...</p>
              </div>
            </div>
          ) : filteredCount === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <ImageIcon size={64} className="text-gray-300 mb-4" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">
                {searchQuery ? 'No images found' : 'No images yet'}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery ? 'Try a different search term' : 'Upload your first image to get started'}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={() => void handleFileSelect()}
                  disabled={uploadPhase !== 'idle'}
                  className="flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-xl font-medium hover:bg-[#007A53] transition-all disabled:opacity-50"
                >
                  <Upload size={18} />
                  Upload image
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {paginatedImages.map((image) => {
                  const isSelected = selectedImage === image.url;
                  const isCurrent = currentImageUrl === image.url;
                  return (
                    <button
                      type="button"
                      key={image.name}
                      onClick={() => setSelectedImage(image.url)}
                      className={`group relative aspect-square rounded-xl overflow-hidden cursor-pointer transition-all text-left ${
                        isSelected
                          ? 'ring-4 ring-[#00A4EF] shadow-lg'
                          : 'ring-2 ring-gray-100 hover:ring-[#00A4EF]/40'
                      }`}
                    >
                      <img
                        src={image.url}
                        alt={image.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white text-xs font-medium truncate px-2">{image.name}</p>
                      </div>
                      {isSelected && (
                        <div className="absolute top-2 right-2 h-8 w-8 bg-[#00A4EF] rounded-full flex items-center justify-center shadow-lg">
                          <Check className="text-white" size={16} />
                        </div>
                      )}
                      {isCurrent && (
                        <div className="absolute top-2 left-2 px-2 py-1 bg-[#007A53] rounded-md text-white text-xs font-semibold">
                          Current
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-6">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm font-medium text-gray-700">
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                    className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50 flex items-center justify-between rounded-b-2xl">
          <div className="text-sm text-gray-500">
            {images.length} {images.length === 1 ? 'image' : 'images'}
            {selectedImage && (
              <span className="ml-2 text-[#00A4EF] font-semibold">• 1 selected</span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white font-medium text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedImage) {
                  onSelectImage(selectedImage);
                  onClose();
                }
              }}
              disabled={!selectedImage}
              className="px-5 py-2.5 bg-gray-900 text-white rounded-xl font-medium hover:bg-[#007A53] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Use Selected Image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
