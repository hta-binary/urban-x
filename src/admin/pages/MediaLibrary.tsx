import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Copy, Check, Loader2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/Toast';
import { mediaService, MediaItem } from '../services/mediaService';
import { supabase } from '../../lib/supabase';

export default function MediaLibrary() {
  const toast = useToast();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    mediaService.list().then(setItems).catch((e: any) => toast.error('Failed to load media: ' + e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const handleFiles = async (files: FileList) => {
    setError('');
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop();
        const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('media')
          .upload(path, file, { upsert: false, contentType: file.type });
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('media').getPublicUrl(path);
        const { error: insErr } = await supabase.from('media').insert({
          filename: file.name,
          url: data.publicUrl,
          mime_type: file.type,
          size_bytes: file.size,
        });
        if (insErr) throw insErr;
      }
      toast.success('Upload complete');
      load();
    } catch (e: any) {
      setError(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (m: MediaItem) => {
    if (!confirm(`Delete "${m.filename}"?`)) return;
    try { await mediaService.remove(m); } catch (e: any) { alert(e.message); }
    load();
  };

  const copy = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(url);
    setTimeout(() => setCopied(null), 1500);
  };

  const filtered = items.filter(m => !filter || m.filename.toLowerCase().includes(filter.toLowerCase()));
  const fmtSize = (b?: number) => {
    if (!b) return '';
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <div className="p-8">
      <PageHeader
        title="Media Library"
        description={`${items.length} files in Supabase Storage`}
        action={
          <div className="flex items-center gap-2">
            <input
              type="text" placeholder="Filter by filename…"
              value={filter} onChange={e => setFilter(e.target.value)}
              className="px-3 py-2 border border-zinc-200 rounded-lg text-sm w-56"
            />
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg disabled:opacity-50"
            >
              <Upload className="w-4 h-4" /> {uploading ? 'Uploading…' : 'Upload'}
            </button>
            <input
              ref={inputRef} type="file" multiple hidden
              onChange={e => { if (e.target.files) handleFiles(e.target.files); e.target.value = ''; }}
            />
          </div>
        }
      />

      {error && <div className="mb-4 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {loading ? (
        <div className="p-8 text-sm text-zinc-400 text-center">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
          <Upload className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">{filter ? 'No files match your filter.' : 'No files uploaded yet. Click "Upload" to add some.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map(m => (
            <div key={m.id} className="bg-white border border-zinc-200 rounded-2xl overflow-hidden group">
              <div className="aspect-square bg-zinc-50 relative">
                {m.mime_type?.startsWith('image/') ? (
                  <img src={m.url} alt={m.alt_text ?? m.filename} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs font-mono p-2 text-center break-all">
                    {m.mime_type ?? 'file'}
                  </div>
                )}
              </div>
              <div className="p-3">
                <div className="text-xs font-medium text-zinc-900 truncate" title={m.filename}>{m.filename}</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">{fmtSize(m.size_bytes)}</div>
                <div className="flex items-center gap-1 mt-2">
                  <button
                    onClick={() => copy(m.url)}
                    className="flex-1 inline-flex items-center justify-center gap-1 text-[10px] font-semibold px-2 py-1.5 bg-zinc-100 hover:bg-zinc-200 rounded-md text-zinc-700"
                  >
                    {copied === m.url ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy URL</>}
                  </button>
                  <button onClick={() => remove(m)} className="p-1.5 rounded-md hover:bg-red-50 text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
