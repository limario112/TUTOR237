export type UserRole = 'parent' | 'tutor' | 'admin';
export type Language = 'en' | 'fr';
export type ThemeMode = 'light' | 'dark';
export type VerificationStatus = 'pending' | 'under_review' | 'approved' | 'rejected';
export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
export type TeachingMethod = 'home' | 'online';
export type SchoolLevel = 'nursery' | 'primary' | 'secondary' | 'university';
export type DocumentType = 'national_id' | 'passport' | 'degree' | 'certificate' | 'photo';
export type ProfileStatus = 'active' | 'suspended' | 'deactivated';

export type AdminRole = 'super_admin' | 'admin' | null;

export interface Profile {
  id: string;
  role: UserRole;
  admin_role: AdminRole;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  id_card_url: string | null;
  preferred_language: Language;
  status: ProfileStatus;
  created_at: string;
  updated_at: string;
}

export interface AdminPermission {
  id: string;
  user_id: string;
  permission: string;
  granted_by: string | null;
  granted_at: string;
}

export const ADMIN_PERMISSIONS = [
  'user_manage',
  'tutor_approve',
  'test_manage',
  'student_manage',
  'booking_manage',
  'contract_manage',
  'review_moderate',
  'notification_send',
  'settings_manage',
  'admin_manage',
] as const;

export type AdminPermissionKey = typeof ADMIN_PERMISSIONS[number];

export interface City {
  id: string;
  name: string;
  region: string;
  is_active: boolean;
  sort_order: number;
}

export interface Subject {
  id: string;
  name: string;
  name_fr: string | null;
  category: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface TutorProfile {
  id: string;
  user_id: string;
  bio: string | null;
  experience_years: number;
  teaching_methods: string[];
  teaching_languages: string[];
  service_area: string | null;
  city_id: string | null;
  hourly_rate_min: number;
  hourly_rate_max: number;
  verification_status: VerificationStatus;
  is_featured: boolean;
  rating_avg: number;
  rating_count: number;
  completed_sessions: number;
  created_at: string;
  updated_at: string;
}

export interface TutorWithDetails extends TutorProfile {
  profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
  city: Pick<City, 'id' | 'name'> | null;
  subjects: Pick<Subject, 'id' | 'name' | 'name_fr'>[];
  qualifications: Qualification[];
}

export interface Qualification {
  id: string;
  tutor_profile_id: string;
  degree: string;
  institution: string;
  year: number | null;
  description: string | null;
}

export interface VerificationDocument {
  id: string;
  tutor_profile_id: string;
  document_type: DocumentType;
  file_url: string;
  file_name: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface SubjectAssessment {
  id: string;
  tutor_profile_id: string;
  subject_id: string;
  score: number;
  max_score: number;
  status: 'pending' | 'passed' | 'failed';
  completed_at: string | null;
}

export interface SubjectQuestion {
  id: string;
  subject_id: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: 'a' | 'b' | 'c' | 'd';
  difficulty: 'easy' | 'medium' | 'hard';
  is_active: boolean;
}

export interface Student {
  id: string;
  parent_id: string;
  name: string;
  date_of_birth: string | null;
  school_level: SchoolLevel;
  school_name: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  parent_id: string;
  tutor_id: string;
  tutor_profile_id: string;
  student_id: string;
  subject_id: string;
  teaching_method: TeachingMethod;
  session_date: string;
  session_time: string;
  duration_hours: number;
  hourly_rate: number;
  city_id: string | null;
  location_address: string | null;
  notes: string | null;
  status: BookingStatus;
  parent_accepted: boolean;
  tutor_accepted: boolean;
  cancelled_by: string | null;
  cancelled_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingWithDetails extends Booking {
  parent: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'phone'>;
  tutor: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'phone'>;
  tutor_profile: Pick<TutorProfile, 'id' | 'verification_status' | 'hourly_rate_min'>;
  student: Pick<Student, 'id' | 'name' | 'school_level'>;
  subject: Pick<Subject, 'id' | 'name' | 'name_fr'>;
  city: Pick<City, 'id' | 'name'> | null;
  review?: Review | null;
}

export interface AttendanceSession {
  id: string;
  booking_id: string;
  checked_in_at: string | null;
  checked_in_by: string | null;
  parent_confirmed: boolean;
  parent_confirmed_at: string | null;
  session_duration_minutes: number | null;
  notes: string | null;
  created_at: string;
}

export interface QrToken {
  id: string;
  token: string;
  booking_id: string;
  parent_id: string;
  tutor_id: string;
  expires_at: string;
  used_at: string | null;
  used: boolean;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  parent_id: string;
  tutor_id: string;
  tutor_profile_id: string;
  rating: number;
  comment: string | null;
  is_public: boolean;
  created_at: string;
}

export interface ReviewWithDetails extends Review {
  parent: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
}

export interface Contract {
  id: string;
  booking_id: string;
  parent_id: string;
  tutor_id: string;
  terms_text: string;
  hourly_rate: number;
  cancellation_rules: string | null;
  parent_signed: boolean;
  tutor_signed: boolean;
  parent_signed_at: string | null;
  tutor_signed_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string | null;
  booking_id: string | null;
  type: 'complaint' | 'incident' | 'tutor_report' | 'parent_report' | 'other';
  subject: string;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export type PaymentMethod = 'mtn' | 'orange';
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'refunded';

export interface Payment {
  id: string;
  booking_id: string;
  parent_id: string;
  tutor_id: string;
  amount: number;
  tutor_amount: number;
  app_fee: number;
  payment_method: PaymentMethod;
  phone_number: string;
  status: PaymentStatus;
  transaction_ref: string | null;
  tutor_paid: boolean;
  tutor_paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}
