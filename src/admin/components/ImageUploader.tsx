import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  bucket?: string;
  folder?: string;
  label?: string;
  accept?: string;
}

export default function ImageUploader({
  value, onChange, bucket = 'media', folder = 'uploads',
  label = 'Upload image', accept = 'image/*',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File) => {
    setError('');
    setUploading(true);
    try {
      // Cache-bust the filename to avoid collisions / stale CDN cache
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          upsert: false,
          contentType: file.type || 'image/jpeg',
          cacheControl: '3600',
        });
      if (upErr) throw upErr;

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      // Add a cache-busting query string so the browser always shows the new image
      const publicUrl = `${data.publicUrl}?v=${Date.now()}`;

      // Try to record in media table (best-effort; does not block the upload)
      try {
        await supabase.from('media').insert({
          filename: file.name,
          url: data.publicUrl,
          mime_type: file.type,
          size_bytes: file.size,
        });
      } catch (mediaErr) {
        // Non-fatal — the file is already in storage and we have its public URL
        console.warn('media table insert skipped:', mediaErr);
      }

      onChange(publicUrl);

      // Notify the storefront (and any other listeners) that media changed
      window.dispatchEvent(new CustomEvent('ux_products_changed'));
    } catch (e: any) {
      setError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">{label}</label>}
      <div className="flex items-start gap-3">
        {value ? (
          <div className="relative w-32 h-32 border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50 flex-shrink-0">
            <img src={value} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute top-1 right-1 p-1 bg-white/90 rounded-full text-zinc-600 hover:text-red-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex-1 border-2 border-dashed border-zinc-200 hover:border-amber-400 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 text-zinc-500 hover:text-amber-600 transition disabled:opacity-50"
        >
          <Upload className="w-5 h-5" />
          <span className="text-xs font-medium">
            {uploading ? 'Uploading...' : value ? 'Replace image' : 'Click to upload'}
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
