import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

export async function fetchProfile(userId: string, retries = 3): Promise<Profile | null> {
  for (let attempt = 0; attempt < retries; attempt++) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
    if (data) return data as Profile;
    if (attempt < retries - 1) await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

export async function createProfile(
  user: User,
  role: Profile['role'],
  fullName: string,
  phone: string,
  preferredLanguage: Profile['preferred_language']
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      role,
      full_name: fullName,
      email: user.email ?? '',
      phone,
      preferred_language: preferredLanguage,
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error creating profile:', error);
    return null;
  }
  return data as Profile | null;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<Profile, 'full_name' | 'phone' | 'avatar_url' | 'preferred_language'>>
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error updating profile:', error);
    return null;
  }
  return data as Profile | null;
}
