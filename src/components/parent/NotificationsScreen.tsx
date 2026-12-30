import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Calendar, CreditCard, Star, FileText, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { Notification } from '@/lib/types';

function iconForType(type: string) {
  switch (type) {
    case 'booking':
    case 'booking_request':
    case 'booking_accepted':
    case 'booking_rejected':
      return Calendar;
    case 'payment':
    case 'payment_confirmed':
      return CreditCard;
    case 'review':
      return Star;
    case 'contract':
      return FileText;
    case 'report':
    case 'alert':
      return AlertCircle;
    default:
      return Bell;
  }
}

function timeAgo(iso: string, lang: 'en' | 'fr'): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) return lang === 'en' ? `${days}d ago` : `il y a ${days}j`;
  if (hrs > 0) return lang === 'en' ? `${hrs}h ago` : `il y a ${hrs}h`;
  if (mins > 0) return lang === 'en' ? `${mins}m ago` : `il y a ${mins}min`;
  return lang === 'en' ? 'just now' : 'à l\u2019instant';
}

export function NotificationsScreen() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, [profile?.id]);

  const loadNotifications = async () => {
    if (!profile) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setNotifications(data as Notification[]);
    setLoading(false);
  };

  const handleMarkAllRead = async () => {
    if (!profile) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', profile.id)
      .eq('is_read', false);
    loadNotifications();
  };

  const handleMarkRead = async (id: string) => {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    loadNotifications();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="min-h-screen pb-24">
      <div className="bg-gradient-to-br from-navy-900 to-navy-950 px-4 pt-8 pb-6">
        <div className="mx-auto max-w-md flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{t('notifications')}</h1>
            <p className="mt-1 text-sm text-navy-300">
              {unreadCount > 0 ? `${unreadCount} ${lang === 'en' ? 'unread' : 'non lues'}` : t('noNotifications')}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <CheckCheck size={14} />
              {t('markAllRead')}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Bell size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">{t('noNotifications')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => {
              const Icon = iconForType(n.type);
              return (
                <button
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`card w-full p-4 text-left transition-all ${
                    !n.is_read ? 'ring-1 ring-gold-300/40 dark:ring-gold-700/30' : 'opacity-70'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      !n.is_read ? 'bg-gold-100 dark:bg-gold-900/30' : 'bg-navy-100 dark:bg-navy-800'
                    }`}>
                      <Icon size={18} className={!n.is_read ? 'text-gold-600 dark:text-gold-400' : 'text-navy-400'} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-navy-900 dark:text-white">{n.title}</h3>
                        {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-400" />}
                      </div>
                      {n.body && <p className="mt-0.5 text-xs text-navy-500 dark:text-navy-400">{n.body}</p>}
                      <p className="mt-1 text-[10px] text-navy-300 dark:text-navy-600">{timeAgo(n.created_at, lang)}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
