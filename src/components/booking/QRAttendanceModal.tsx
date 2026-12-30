import { useState, useEffect } from 'react';
import { X, QrCode, ScanLine, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';

interface QRAttendanceModalProps {
  bookingId: string;
  mode: 'generate' | 'scan';
  onClose: () => void;
}

export function QRAttendanceModal({ bookingId, mode, onClose }: QRAttendanceModalProps) {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<'idle' | 'success' | 'error' | 'expired'>('idle');
  const [manualToken, setManualToken] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'generate') {
      generateToken();
    } else {
      setLoading(false);
    }
  }, [bookingId, mode]);

  const generateToken = async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    // Fetch booking to get tutor_id
    const { data: booking } = await supabase
      .from('bookings')
      .select('tutor_id, status')
      .eq('id', bookingId)
      .maybeSingle();

    if (!booking) {
      setError(t('error'));
      setLoading(false);
      return;
    }

    const tokenStr = generateQRToken();
    const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    const { error: insertError } = await supabase.from('qr_tokens').insert({
      token: tokenStr,
      booking_id: bookingId,
      parent_id: profile.id,
      tutor_id: booking.tutor_id,
      expires_at: expires.toISOString(),
      used: false,
    });

    if (insertError) {
      setError(insertError.message);
    } else {
      setToken(tokenStr);
      setExpiresAt(expires.toISOString());
    }
    setLoading(false);
  };

  const validateToken = async () => {
    if (!manualToken.trim() || !profile) return;
    setActionLoading(true);
    setScanResult('idle');

    const { data: tokenData, error: tokenError } = await supabase
      .from('qr_tokens')
      .select('*')
      .eq('token', manualToken.trim())
      .maybeSingle();

    if (tokenError || !tokenData) {
      setScanResult('error');
      setActionLoading(false);
      return;
    }

    if (tokenData.used) {
      setScanResult('expired');
      setActionLoading(false);
      return;
    }

    if (new Date(tokenData.expires_at) < new Date()) {
      setScanResult('expired');
      setActionLoading(false);
      return;
    }

    if (tokenData.tutor_id !== profile.id) {
      setScanResult('error');
      setActionLoading(false);
      return;
    }

    // Mark token as used
    await supabase
      .from('qr_tokens')
      .update({ used: true, used_at: new Date().toISOString() })
      .eq('id', tokenData.id);

    // Create attendance record
    await supabase.from('attendance_sessions').insert({
      booking_id: tokenData.booking_id,
      checked_in_at: new Date().toISOString(),
      checked_in_by: profile.id,
    });

    // Update booking status to completed
    await supabase
      .from('bookings')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', tokenData.booking_id);

    // Notify parent
    await supabase.from('notifications').insert({
      user_id: tokenData.parent_id,
      type: 'attendance_confirmed',
      title: lang === 'en' ? 'Attendance recorded' : 'Présence enregistrée',
      body: lang === 'en' ? 'Your tutor has confirmed the session' : 'Votre tuteur a confirmé la séance',
      data: { booking_id: tokenData.booking_id },
    });

    setScanResult('success');
    setActionLoading(false);
  };

  // Generate a simple visual QR representation (not a real QR code library, but functional token)
  const generateQRToken = (): string => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'T237-';
    for (let i = 0; i < 16; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
      if (i === 3 || i === 7 || i === 11) result += '-';
    }
    return result;
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
        <div onClick={(e) => e.stopPropagation()}>
          <Spinner size={32} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-navy-900 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            {mode === 'generate' ? t('generateQR') : t('scanQR')}
          </h2>
          <button onClick={onClose} className="btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        {mode === 'generate' ? (
          error ? (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          ) : token ? (
            <div className="flex flex-col items-center">
              {/* Visual QR placeholder - grid pattern representing the token */}
              <div className="relative my-4">
                <div className="flex h-56 w-56 items-center justify-center rounded-2xl border-4 border-navy-900 bg-white p-4 dark:border-navy-100">
                  <QRVisual token={token} />
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-gold-400 px-3 py-0.5 text-xs font-bold text-navy-950">
                  TUTOR237
                </div>
              </div>

              <p className="mt-4 text-center text-sm text-navy-600 dark:text-navy-300">
                {lang === 'en' ? 'Show this code to your tutor at the start of the session.' : 'Montrez ce code à votre tuteur au début de la séance.'}
              </p>

              <div className="mt-4 w-full rounded-xl bg-navy-50 px-4 py-3 dark:bg-navy-800/50">
                <p className="text-xs font-semibold text-navy-400">{t('selectTime')}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-mono font-semibold text-navy-900 dark:text-white">
                  <Clock size={14} className="text-gold-500" />
                  {expiresAt && new Date(expiresAt).toLocaleTimeString()}
                </p>
              </div>

              <div className="mt-3 w-full break-all rounded-xl bg-navy-900 px-4 py-3 text-center text-sm font-mono font-bold text-gold-400">
                {token}
              </div>
            </div>
          ) : null
        ) : (
          /* Scan mode */
          <div className="flex flex-col items-center">
            {scanResult === 'idle' ? (
              <>
                <div className="my-4 flex h-48 w-48 items-center justify-center rounded-2xl border-4 border-dashed border-navy-300 dark:border-navy-700">
                  <ScanLine size={64} className="text-navy-300 dark:text-navy-600" />
                </div>
                <p className="text-center text-sm text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Enter the token shown on the parent\'s device:' : 'Saisissez le token affiché sur l\'appareil du parent:'}
                </p>
                <input
                  type="text"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  className="input-field mt-4 text-center font-mono"
                  placeholder="T237-XXXX-XXXX-XXXX-XXXX"
                />
                <button
                  onClick={validateToken}
                  disabled={!manualToken.trim() || actionLoading}
                  className="btn-primary mt-4 w-full"
                >
                  {actionLoading ? t('loading') : t('confirm')}
                </button>
              </>
            ) : scanResult === 'success' ? (
              <div className="flex flex-col items-center py-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <CheckCircle2 size={36} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
                  {t('attendanceConfirmed')}
                </h3>
                <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Session marked as completed' : 'Séance marquée comme terminée'}
                </p>
                <button onClick={onClose} className="btn-outline mt-4">{t('back')}</button>
              </div>
            ) : scanResult === 'expired' ? (
              <div className="flex flex-col items-center py-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
                  <Clock size={36} className="text-amber-600 dark:text-amber-400" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
                  {t('attendanceExpired')}
                </h3>
                <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Ask the parent to generate a new code' : 'Demandez au parent de générer un nouveau code'}
                </p>
                <button onClick={() => setScanResult('idle')} className="btn-outline mt-4">{t('retry')}</button>
              </div>
            ) : (
              <div className="flex flex-col items-center py-8">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                  <AlertCircle size={36} className="text-red-600 dark:text-red-400" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900 dark:text-white">
                  {t('attendanceUsed')}
                </h3>
                <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
                  {lang === 'en' ? 'Invalid or unauthorized token' : 'Token invalide ou non autorisé'}
                </p>
                <button onClick={() => setScanResult('idle')} className="btn-outline mt-4">{t('retry')}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Simple visual QR representation using a grid pattern derived from the token
function QRVisual({ token }: { token: string }) {
  const size = 21;
  const cells: boolean[] = [];

  // Derive a deterministic pattern from the token
  for (let i = 0; i < size * size; i++) {
    const charIdx = (i + token.charCodeAt(i % token.length)) % token.length;
    cells.push(token.charCodeAt(charIdx) % 2 === 0);
  }

  // Finder patterns (corner squares)
  const isFinder = (r: number, c: number) => {
    const inCorner = (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    if (!inCorner) return false;
    const localR = r < 7 ? r : r - (size - 7);
    const localC = c < 7 ? c : c - (size - 7);
    return (localR === 0 || localR === 6 || localC === 0 || localC === 6) ||
           (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4);
  };

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full">
      <rect width={size} height={size} fill="white" />
      {cells.map((cell, i) => {
        const r = Math.floor(i / size);
        const c = i % size;
        if (isFinder(r, c)) return <rect key={i} x={c} y={r} width={1} height={1} fill="#15294a" />;
        if (cell) return <rect key={i} x={c} y={r} width={1} height={1} fill="#15294a" />;
        return null;
      })}
      {/* Finder pattern borders */}
      {[[0, 0], [0, size - 7], [size - 7, 0]].map(([fr, fc], idx) => (
        <g key={idx}>
          <rect x={fc} y={fr} width={7} height={7} fill="none" stroke="#15294a" strokeWidth={1} />
          <rect x={fc + 2} y={fr + 2} width={3} height={3} fill="#15294a" />
        </g>
      ))}
    </svg>
  );
}
