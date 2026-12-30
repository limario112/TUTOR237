import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Inbox } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import { Spinner } from '@/components/ui/Spinner';
import type { Notification } from '@/lib/types';

export function MessagesScreen() {
  const { profile } = useAuth();
  const { t, lang } = useLang();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, [profile]);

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

  const markAllRead = async () => {
    if (!profile) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile.id).eq('is_read', false);
    loadNotifications();
  };

  const formatTime = (iso: string) => {
    const date = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = diff / (1000 * 60 * 60);
    const days = hours / 24;

    if (lang === 'fr') {
      if (hours < 1) return 'À l\'instant';
      if (hours < 24) return `Il y a ${Math.floor(hours)}h`;
      if (days < 7) return `Il y a ${Math.floor(days)}j`;
    }
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${Math.floor(hours)}h ago`;
    if (days < 7) return `${Math.floor(days)}d ago`;
    return date.toLocaleDateString();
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
              {unreadCount > 0 ? `${unreadCount} ${lang === 'en' ? 'unread' : 'non lus'}` : t('noNotifications')}
            </p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20">
              <CheckCheck size={16} />
              {t('markAllRead')}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-md px-4 py-4">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Inbox size={48} className="text-navy-200 dark:text-navy-700" />
            <p className="mt-4 text-sm text-navy-500 dark:text-navy-400">{t('noNotifications')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`card flex items-start gap-3 p-4 ${
                  !n.is_read ? 'ring-1 ring-gold-300/50 dark:ring-gold-700/30' : ''
                }`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  n.is_read ? 'bg-navy-100 text-navy-400 dark:bg-navy-800' : 'bg-gold-100 text-gold-600 dark:bg-gold-900/30 dark:text-gold-400'
                }`}>
                  <Bell size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-navy-900 dark:text-white">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-navy-600 dark:text-navy-300">{n.body}</p>}
                  <p className="mt-1 text-xs text-navy-400">{formatTime(n.created_at)}</p>
                </div>
                {!n.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold-400" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
