import { Home, Search, Calendar, MessageSquare, User, LayoutDashboard, Clock, Star, Users, FileWarning, Settings, BarChart3, Wallet, Bell, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLang } from '@/contexts/LanguageContext';
import type { UserRole } from '@/lib/types';
import type { TranslationKey } from '@/contexts/LanguageContext';

export type NavTab =
  | 'home' | 'find-tutors' | 'bookings' | 'messages' | 'profile' | 'notifications'
  | 'dashboard' | 'schedule' | 'reviews'
  | 'overview' | 'tutors' | 'reports' | 'payments' | 'settings' | 'admins';

interface NavItem {
  id: NavTab;
  labelKey: TranslationKey;
  icon: typeof Home;
}

const navByRole: Record<UserRole, NavItem[]> = {
  parent: [
    { id: 'home', labelKey: 'home', icon: Home },
    { id: 'find-tutors', labelKey: 'findTutors', icon: Search },
    { id: 'bookings', labelKey: 'bookings', icon: Calendar },
    { id: 'messages', labelKey: 'messages', icon: MessageSquare },
    { id: 'profile', labelKey: 'profile', icon: User },
  ],
  tutor: [
    { id: 'dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
    { id: 'bookings', labelKey: 'bookings', icon: Calendar },
    { id: 'schedule', labelKey: 'schedule', icon: Clock },
    { id: 'reviews', labelKey: 'reviews', icon: Star },
    { id: 'profile', labelKey: 'profile', icon: User },
  ],
  admin: [
    { id: 'overview', labelKey: 'overview', icon: BarChart3 },
    { id: 'tutors', labelKey: 'tutors', icon: Users },
    { id: 'payments', labelKey: 'adminPayments', icon: Wallet },
    { id: 'reports', labelKey: 'reports', icon: FileWarning },
    { id: 'admins', labelKey: 'adminManagement', icon: ShieldCheck },
    { id: 'settings', labelKey: 'settings', icon: Settings },
  ],
};

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const { profile } = useAuth();
  const { t } = useLang();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!profile) return;
    loadUnread();
  }, [profile?.id, activeTab]);

  const loadUnread = async () => {
    if (!profile) return;
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', profile.id)
      .eq('is_read', false);
    setUnread(count ?? 0);
  };

  if (!profile) return null;
  const items = navByRole[profile.role] ?? navByRole.parent;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 glass border-t border-navy-100/80 dark:border-navy-800/80">
      <div className="mx-auto flex max-w-md items-center justify-between px-2 py-1.5">
        <div className="flex flex-1 items-center justify-around">
          {items.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
              className={`relative flex flex-1 flex-col items-center gap-1 py-2 transition-colors ${
                  active ? 'text-navy-800 dark:text-gold-400' : 'text-navy-400 dark:text-navy-500'
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-gold-400" />
                )}
                <Icon
                  size={22}
                  className={active ? 'scale-110 transition-transform' : 'transition-transform'}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span className="text-[10px] font-semibold leading-none">{t(item.labelKey)}</span>
              </button>
            );
          })}
        </div>

        {/* Notifications bell */}
        <button
          onClick={() => onTabChange('notifications')}
          className={`relative flex flex-col items-center gap-1 py-2 pl-2 transition-colors ${
            activeTab === 'notifications' ? 'text-navy-800 dark:text-gold-400' : 'text-navy-400 dark:text-navy-500'
          }`}
        >
          <div className="relative">
            <Bell size={22} strokeWidth={activeTab === 'notifications' ? 2.5 : 2} />
            {unread > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold leading-none">{t('notifications')}</span>
        </button>
      </div>
    </nav>
  );
}

export function getNavItems(role: UserRole): NavItem[] {
  return navByRole[role] ?? navByRole.parent;
}
