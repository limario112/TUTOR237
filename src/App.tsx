import { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SplashScreen } from '@/components/SplashScreen';
import { FullPageLoader } from '@/components/ui/Spinner';
import { HomeScreen } from '@/components/home/HomeScreen';
import { AuthScreen } from '@/components/auth/AuthScreen';
import type { NavTab } from '@/components/navigation/BottomNav';
import type { BookingWithDetails } from '@/lib/types';
import { BottomNav } from '@/components/navigation/BottomNav';
import { ParentDashboard } from '@/components/parent/ParentDashboard';
import { ProfileScreen } from '@/components/parent/ProfileScreen';
import { MessagesScreen } from '@/components/parent/MessagesScreen';
import { ReportProblemModal } from '@/components/parent/ReportProblemModal';
import { TutorSearch } from '@/components/tutor/TutorSearch';
import { TutorProfile } from '@/components/tutor/TutorProfile';
import { BookingsList } from '@/components/booking/BookingsList';
import { QRAttendanceModal } from '@/components/booking/QRAttendanceModal';
import { ContractModal } from '@/components/booking/ContractModal';
import { PaymentModal } from '@/components/booking/PaymentModal';
import { TutorDashboard } from '@/components/tutor/TutorDashboard';
import { TutorProfileEdit } from '@/components/tutor/TutorProfileEdit';
import { TutorSchedule } from '@/components/tutor/TutorSchedule';
import { TutorReviews } from '@/components/tutor/TutorReviews';
import { AdminOverview } from '@/components/admin/AdminOverview';
import { AdminTutors } from '@/components/admin/AdminTutors';
import { AdminReports } from '@/components/admin/AdminReports';
import { AdminPayments } from '@/components/admin/AdminPayments';
import { AdminManagement } from '@/components/admin/AdminManagement';
import { FeedbackButton } from '@/components/ui/FeedbackButton';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ReviewModal } from '@/components/booking/ReviewModal';

type Screen =
  | { name: 'splash' }
  | { name: 'home' }
  | { name: 'auth'; mode: 'signin' | 'signup' }
  | { name: 'tutor-profile'; tutorId: string }
  | { name: 'tutor-edit' }
  | { name: 'main'; tab: NavTab };

function AppContent() {
  const { session, profile, loading } = useAuth();
  const [screen, setScreen] = useState<Screen>({ name: 'splash' });
  const [qrModal, setQrModal] = useState<{ bookingId: string; mode: 'generate' | 'scan' } | null>(null);
  const [contractBooking, setContractBooking] = useState<BookingWithDetails | null>(null);
  const [paymentBooking, setPaymentBooking] = useState<BookingWithDetails | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [reviewBooking, setReviewBooking] = useState<BookingWithDetails | null>(null);

  // Handle splash completion
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (!loading && splashDone) {
      if (session && profile) {
        setScreen({ name: 'main', tab: getDefaultTab(profile.role) });
      } else if (session && !profile) {
        // Handled below in render — no screen change needed
      } else {
        setScreen({ name: 'home' });
      }
    }
  }, [loading, session, profile, splashDone]);

  // While loading or splash active
  if (screen.name === 'splash' || !splashDone) {
    if (!splashDone) {
      return <SplashScreen onFinish={() => setSplashDone(true)} />;
    }
  }

  if (loading) {
    return <FullPageLoader />;
  }

  // Session exists but profile couldn't be loaded
  if (session && !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/30">
          <AlertCircle size={32} className="text-amber-500 dark:text-amber-400" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-navy-900 dark:text-white">
          {profile === null ? 'Account setup incomplete' : ''}
        </h1>
        <p className="mt-2 max-w-xs text-center text-sm text-navy-500 dark:text-navy-400">
          Your account exists but your profile could not be loaded. Try refreshing, or sign out and back in.
        </p>
        <button onClick={async () => { await supabase.auth.signOut(); window.location.reload(); }} className="btn-primary mt-6">
          Retry
        </button>
      </div>
    );
  }

  // Not authenticated
  if (!session || !profile) {
    if (screen.name === 'auth') {
      return (
        <AuthScreen
          mode={screen.mode}
          onToggleMode={() => setScreen({ name: 'auth', mode: screen.mode === 'signin' ? 'signup' : 'signin' })}
          onBack={() => setScreen({ name: 'home' })}
        />
      );
    }
    if (screen.name === 'tutor-profile') {
      return (
        <TutorProfile
          tutorProfileId={screen.tutorId}
          onBack={() => setScreen({ name: 'home' })}
        />
      );
    }
    if (screen.name === 'home') {
      return (
        <>
          <HomeScreen
            onSignIn={() => setScreen({ name: 'auth', mode: 'signin' })}
            onSignUp={() => setScreen({ name: 'auth', mode: 'signup' })}
            onTutorClick={(tutorId) => setScreen({ name: 'tutor-profile', tutorId })}
          />
          <FeedbackButton />
        </>
      );
    }
    // Default to home for unauthenticated
    return (
      <>
        <HomeScreen
          onSignIn={() => setScreen({ name: 'auth', mode: 'signin' })}
          onSignUp={() => setScreen({ name: 'auth', mode: 'signup' })}
          onTutorClick={(tutorId) => setScreen({ name: 'tutor-profile', tutorId })}
        />
        <FeedbackButton />
      </>
    );
  }

  // Authenticated — profile exists
  const navigateToTab = (tab: NavTab) => setScreen({ name: 'main', tab });
  const navigateToTutor = (tutorId: string) => setScreen({ name: 'tutor-profile', tutorId });
  const navigateToTutorEdit = () => setScreen({ name: 'tutor-edit' });

  // Tutor profile edit screen (full screen)
  if (screen.name === 'tutor-edit') {
    return <TutorProfileEdit onBack={() => setScreen({ name: 'main', tab: 'dashboard' })} />;
  }

  // Tutor public profile (full screen)
  if (screen.name === 'tutor-profile') {
    return (
      <TutorProfile
        tutorProfileId={screen.tutorId}
        onBack={() => setScreen({ name: 'main', tab: profile.role === 'parent' ? 'find-tutors' : 'dashboard' })}
      />
    );
  }

  // Main app with bottom nav
  const tab = screen.name === 'main' ? screen.tab : getDefaultTab(profile.role);

  return (
    <div>
      {/* Render the active tab content */}
      <div key={tab}>
        {renderTab(tab, profile.role, {
          navigateToTab,
          navigateToTutor,
          navigateToTutorEdit,
          onGenerateQR: (bookingId, mode) => setQrModal({ bookingId, mode }),
          onContract: (booking) => setContractBooking(booking),
          onPayment: (booking) => setPaymentBooking(booking),
          onReview: (booking) => setReviewBooking(booking),
          onReportProblem: () => setShowReport(true),
        })}
      </div>

      <BottomNav activeTab={tab} onTabChange={navigateToTab} />

      {/* QR modal */}
      {qrModal && (
        <QRAttendanceModal
          bookingId={qrModal.bookingId}
          mode={qrModal.mode}
          onClose={() => setQrModal(null)}
        />
      )}

      {/* Report problem modal */}
      {showReport && <ReportProblemModal onClose={() => setShowReport(false)} />}

      {/* Contract modal */}
      {contractBooking && (
        <ContractModal
          booking={contractBooking}
          onClose={() => setContractBooking(null)}
        />
      )}

      {/* Payment modal */}
      {paymentBooking && (
        <PaymentModal
          booking={paymentBooking}
          onClose={() => setPaymentBooking(null)}
        />
      )}

      {/* Review modal */}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={() => setReviewBooking(null)}
        />
      )}

      {/* Feedback button */}
      <FeedbackButton />
    </div>
  );
}

function getDefaultTab(role: string): NavTab {
  if (role === 'tutor') return 'dashboard';
  if (role === 'admin') return 'overview';
  return 'home';
}

interface TabProps {
  navigateToTab: (tab: NavTab) => void;
  navigateToTutor: (tutorId: string) => void;
  navigateToTutorEdit: () => void;
  onGenerateQR: (bookingId: string, mode: 'generate' | 'scan') => void;
  onContract: (booking: BookingWithDetails) => void;
  onPayment: (booking: BookingWithDetails) => void;
  onReview: (booking: BookingWithDetails) => void;
  onReportProblem: () => void;
}

function renderTab(
  tab: NavTab,
  role: string,
  props: TabProps
): React.ReactNode {
  // Shared screens
  if (tab === 'bookings') {
    return <BookingsList onGenerateQR={(id) => props.onGenerateQR(id, role === 'tutor' ? 'scan' : 'generate')} onContract={props.onContract} onPayment={props.onPayment} onReview={props.onReview} />;
  }
  if (tab === 'profile') {
    return <ProfileScreen onReportProblem={props.onReportProblem} />;
  }
  if (tab === 'messages') {
    return <MessagesScreen />;
  }

  // Parent screens
  if (role === 'parent') {
    if (tab === 'home') return <ParentDashboard onNavigate={props.navigateToTab} onTutorClick={props.navigateToTutor} onPayment={props.onPayment} />;
    if (tab === 'find-tutors') return <TutorSearch onTutorClick={props.navigateToTutor} />;
  }

  // Tutor screens
  if (role === 'tutor') {
    if (tab === 'dashboard') return <TutorDashboard onNavigate={props.navigateToTab} onEditProfile={props.navigateToTutorEdit} />;
    if (tab === 'schedule') return <TutorSchedule />;
    if (tab === 'reviews') return <TutorReviews />;
  }

  // Admin screens
  if (role === 'admin') {
    if (tab === 'overview') return <AdminOverview onNavigate={props.navigateToTab} />;
    if (tab === 'tutors') return <AdminTutors />;
    if (tab === 'payments') return <AdminPayments />;
    if (tab === 'reports') return <AdminReports />;
    if (tab === 'admins') return <AdminManagement />;
    if (tab === 'settings') return <ProfileScreen onReportProblem={props.onReportProblem} />;
  }

  // Fallback
  return <ParentDashboard onNavigate={props.navigateToTab} onTutorClick={props.navigateToTutor} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
