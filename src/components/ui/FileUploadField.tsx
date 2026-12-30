import { useState, useRef } from 'react';
import { Upload, FileCheck, Camera, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';

interface FileUploadFieldProps {
  label: string;
  description?: string;
  accept?: string;
  capture?: 'user' | 'environment';
  bucket: string;
  userId: string;
  onUploaded: (url: string) => void;
  icon?: typeof Upload;
}

export function FileUploadField({
  label,
  description,
  accept = 'image/*',
  capture,
  bucket,
  userId,
  onUploaded,
  icon: Icon = Upload,
}: FileUploadFieldProps) {
  const { t } = useLang();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    setError(null);
    setFileName(file.name);

    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    onUploaded(data.publicUrl);
    setUploaded(true);
    setUploading(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">
        {label}
      </label>
      {description && (
        <p className="mb-2 text-xs text-navy-400">{description}</p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        capture={capture}
        onChange={handleChange}
        className="hidden"
      />
      {uploaded ? (
        <div className="flex items-center justify-between rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-700 dark:bg-emerald-900/20">
          <div className="flex items-center gap-2">
            <FileCheck size={18} className="text-emerald-500" />
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {fileName}
            </span>
          </div>
          <button
            type="button"
            onClick={() => { setUploaded(false); setFileName(null); inputRef.current?.click(); }}
            className="text-xs text-navy-400 hover:text-navy-600"
          >
            Replace
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-navy-200 p-5 transition-colors hover:border-gold-400 hover:bg-gold-50/50 dark:border-navy-700 dark:hover:border-gold-500 dark:hover:bg-gold-900/10"
        >
          {uploading ? (
            <Spinner size={24} />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 dark:bg-navy-800">
              <Icon size={22} className="text-navy-400" />
            </div>
          )}
          <span className="text-sm font-medium text-navy-500 dark:text-navy-400">
            {uploading ? t('uploading') : t('clickToUpload')}
          </span>
        </button>
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
