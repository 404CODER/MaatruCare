import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Baby,
  CalendarCheck2,
  Droplets,
  HeartHandshake,
  Home,
  MessageCircleHeart,
  Plus,
  ShoppingBag,
  SmilePlus,
  Stethoscope,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { AppShell } from '@/shared/components/AppShell';
import { useUnifiedStore } from '@/shared/store/UnifiedStoreContext';
import { AppointmentsScreen } from './general/components/AppointmentsScreen';
import { AshaAppointmentsSection, isAshaAppointment } from './general/components/AshaAppointmentsSection';
import { DailyCheckInScreen } from './general/components/DailyCheckInScreen';
import { DailyNutritionScreen } from './general/components/DailyNutritionScreen';
import { FoodSummaryScreen } from './general/components/FoodSummaryScreen';
import { HomeDashboard } from './general/components/HomeDashboard';
import { MealPlanningHub, type MealHubSubTab } from './general/components/MealPlanningHub';
import { MyProgressScreen } from './general/components/MyProgressScreen';
import { OnboardingScreen } from './general/components/OnboardingScreen';
import { StageNutritionScreen } from './general/components/StageNutritionScreen';
import { UI_COPY } from './general/data/i18n';
import { SAMPLE_ASHA_WORKERS } from './general/data/mockData';
import type { NutritionLog, PortalTab } from './general/types/maternal';
import { getLocalIsoDate } from './general/utils/mealPlanner';
import { triggerWaterPushNotification } from './general/utils/waterReminders';
import { BabyTrackerView } from './baby-tracker/BabyTrackerView';
import { StressWellnessView } from './stress-mood/StressWellnessView';
import { ShoppingModule } from '@/shopping/ShoppingModule';
import { CommunityView } from '@/community/CommunityView';
import { EmergencyProvider } from '@/emergency/EmergencyContext';
import { EmergencyDashboard } from '@/emergency/components/EmergencyDashboard';
import { EmergencySosButton } from '@/emergency/components/EmergencySosButton';
import { EmergencyConfirmationModal } from '@/emergency/components/EmergencyConfirmationModal';

type CareSubTab = 'appointments' | 'asha' | 'progress';

export function PregnancyPortalApp() {
  const { session } = useAuth();
  const {
    state,
    isOnline,
    getPatientById,
    getMealPlanningForPatient,
    getLinkedAshaForPatient,
    getEffectiveDoctors,
    setWaterReminders,
    upsertNutritionForDate,
    quickAddWater,
    saveDailyCheckIn,
    savePatientProfile,
    markMealEaten,
    swapSlotRecipe,
    regenerateMealPlan,
    updateDietaryPreferences,
    bookAppointment,
    updateAppointment,
    retryCloudSync,
    setLinkedAshaDetails,
    clearLinkedAshaDetails,
    createVisitRequest,
    sendVoiceMessage,
    resetAllDemoData,
  } = useUnifiedStore();

  const navigate = useNavigate();
  const location = useLocation();

  const woman = getPatientById(session?.patientId);
  const lang = state.patientLang;

  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalIsoDate(new Date()));
  const [mealHubSubTab, setMealHubSubTab] = useState<MealHubSubTab>('today');
  const [careTab, setCareTab] = useState<CareSubTab>('appointments');
  const [waterAlert, setWaterAlert] = useState<{ title: string; body: string } | null>(null);
  const lastFiredSlotRef = useRef<string | null>(null);

  const todayIso = getLocalIsoDate(new Date());

  const patientMoodLogs = useMemo(
    () => state.moodLogs.filter((m) => m.patientId === woman.id),
    [state.moodLogs, woman.id],
  );

  const patientNutritionLogs = useMemo(
    () => state.nutritionLogs.filter((n) => n.patientId === woman.id),
    [state.nutritionLogs, woman.id],
  );

  const patientFlags = useMemo(
    () => state.riskFlags.filter((f) => f.patientId === woman.id && !f.resolved),
    [state.riskFlags, woman.id],
  );

  const patientAppointments = useMemo(
    () => state.appointments.filter((a) => a.patientId === woman.id),
    [state.appointments, woman.id],
  );

  const patientVisitRequests = useMemo(
    () => state.visitRequests.filter((r) => r.patientId === woman.id),
    [state.visitRequests, woman.id],
  );

  const patientVoiceMessages = useMemo(
    () => state.voiceMessages.filter((v) => v.patientId === woman.id),
    [state.voiceMessages, woman.id],
  );

  const todayMood = patientMoodLogs.find((m) => m.date === todayIso);
  const todayNutrition: NutritionLog =
    patientNutritionLogs.find((n) => n.date === todayIso) ?? {
      id: `nut_${woman.id}_${todayIso}`,
      patientId: woman.id,
      date: todayIso,
      fruits: 0,
      greens: 0,
      protein: 0,
      grains: 0,
      dairy: 0,
      nuts: 0,
      junkFood: 0,
      oilLevel: 'medium',
      waterGlasses: 0,
      ironTaken: false,
      calciumTaken: false,
      synced: isOnline,
    };

  const selectedDateMood = patientMoodLogs.find((m) => m.date === selectedDate);
  const selectedDateNutrition: NutritionLog =
    patientNutritionLogs.find((n) => n.date === selectedDate) ?? {
      id: `nut_${woman.id}_${selectedDate}`,
      patientId: woman.id,
      date: selectedDate,
      fruits: 0,
      greens: 0,
      protein: 0,
      grains: 0,
      dairy: 0,
      nuts: 0,
      junkFood: 0,
      oilLevel: 'medium',
      waterGlasses: 0,
      ironTaken: false,
      calciumTaken: false,
      synced: isOnline,
    };

  const linkedAsha = getLinkedAshaForPatient(woman);
  const ashaForDisplay = linkedAsha ?? {
    id: 'asha_unlinked',
    name: '',
    phone: '',
    village: woman.village || '',
    languages: ['Hindi', 'Kannada'],
    nextVisitDay: '',
    centerName: '',
    doctorName: '',
    doctorPhone: '',
    hospitalName: '',
    photoUrl: '',
  };

  const doctors = getEffectiveDoctors(woman);
  const linkedDoctor =
    state.linkedDoctorOverrides[woman.id] ?? doctors[0] ?? null;

  const mealPlanning = getMealPlanningForPatient(woman);

  // Sync Care Hub active tab when directly visiting /patient/appointments, /patient/asha, /patient/progress
  useEffect(() => {
    if (location.pathname.startsWith('/patient/appointments')) {
      setCareTab('appointments');
    } else if (location.pathname.startsWith('/patient/asha')) {
      setCareTab('asha');
    } else if (location.pathname.startsWith('/patient/progress')) {
      setCareTab('progress');
    }
  }, [location.pathname]);

  // Scheduled Water Reminder Interval
  useEffect(() => {
    if (!state.waterReminders.enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const slotKey = `${todayIso}_${hhmm}`;
      if (
        state.waterReminders.times.includes(hhmm) &&
        lastFiredSlotRef.current !== slotKey
      ) {
        lastFiredSlotRef.current = slotKey;
        const result = triggerWaterPushNotification(todayNutrition.waterGlasses, lang, () => {
          navigate('/patient/nutrition');
        });
        setWaterAlert({ title: result.title, body: result.body });
      }
    };

    const timer = window.setInterval(checkSchedule, 20000);
    return () => window.clearInterval(timer);
  }, [
    state.waterReminders.enabled,
    state.waterReminders.times,
    todayIso,
    todayNutrition.waterGlasses,
    lang,
    navigate,
  ]);

  const navigateTab = (tab: PortalTab) => {
    switch (tab) {
      case 'home':
        navigate('/patient');
        break;
      case 'checkin':
        navigate('/patient/checkin');
        break;
      case 'nutrition':
        navigate('/patient/nutrition');
        break;
      case 'food_summary':
        navigate('/patient/food-summary');
        break;
      case 'stage_nutrition':
        navigate('/patient/stage-nutrition');
        break;
      case 'meal_planning':
        navigate('/patient/meal-planning');
        break;
      case 'baby_tracker':
        navigate('/patient/baby-tracker');
        break;
      case 'wellness':
        navigate('/patient/wellness');
        break;
      case 'appointments':
        setCareTab('appointments');
        navigate('/patient/appointments');
        break;
      case 'asha':
        setCareTab('asha');
        navigate('/patient/asha');
        break;
      case 'progress':
        setCareTab('progress');
        navigate('/patient/progress');
        break;
      case 'onboarding':
      case 'profile':
        navigate('/patient/profile');
        break;
    }
  };

  const handleOpenMealPlanning = (subTab: MealHubSubTab) => {
    setMealHubSubTab(subTab);
    navigate('/patient/meal-planning');
  };

  const handleTestWaterReminder = () => {
    const result = triggerWaterPushNotification(todayNutrition.waterGlasses, lang, () => {
      navigate('/patient/nutrition');
    });
    setWaterAlert({ title: result.title, body: result.body });
  };

  const renderCareHub = (forcedTab?: CareSubTab) => {
    const currentCareTab = forcedTab ?? careTab;
    const doctorUpcomingCount = patientAppointments.filter(
      (a) => a.status === 'upcoming' && !isAshaAppointment(a),
    ).length;
    const ashaUpcomingCount = patientAppointments.filter(
      (a) => a.status === 'upcoming' && isAshaAppointment(a),
    ).length;

    return (
      <div className="space-y-6">
        {/* Two Dedicated Sections: Doctor Appointments vs ASHA Worker Appointments */}
        <div
          role="tablist"
          aria-label="Appointment sections"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={currentCareTab === 'appointments'}
            onClick={() => {
              setCareTab('appointments');
              navigate('/patient/appointments');
            }}
            className={`lg:col-span-5 p-4 rounded-[var(--radius-lg)] border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
              currentCareTab === 'appointments'
                ? 'bg-[var(--color-bg-brand-subtle)] border-[var(--color-border-brand)] ring-2 ring-[var(--color-berry-600)]/20 shadow-[var(--shadow-xs)]'
                : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-brand)]'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${
                  currentCareTab === 'appointments'
                    ? 'bg-[var(--color-berry-600)] text-[var(--color-text-inverse)]'
                    : 'bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)]'
                }`}
              >
                <Stethoscope className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-[var(--color-text-primary)]">
                  Doctor Appointments
                </div>
                <div className="text-xs text-[var(--color-text-secondary)] truncate">
                  Book hospital, PHC &amp; specialist visits
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-xs font-bold text-[var(--color-text-brand)] tabular-nums shrink-0">
              {doctorUpcomingCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={currentCareTab === 'asha'}
            onClick={() => {
              setCareTab('asha');
              navigate('/patient/asha');
            }}
            className={`lg:col-span-5 p-4 rounded-[var(--radius-lg)] border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
              currentCareTab === 'asha'
                ? 'bg-[var(--color-bg-brand-subtle)] border-[var(--color-border-brand)] ring-2 ring-[var(--color-berry-600)]/20 shadow-[var(--shadow-xs)]'
                : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-brand)]'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${
                  currentCareTab === 'asha'
                    ? 'bg-[var(--color-berry-600)] text-[var(--color-text-inverse)]'
                    : 'bg-[var(--color-bg-accent-subtle)] text-[var(--color-text-on-accent)]'
                }`}
              >
                <HeartHandshake className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-[var(--color-text-primary)]">
                  ASHA Worker Appointments
                </div>
                <div className="text-xs text-[var(--color-text-secondary)] truncate">
                  Schedule home visits &amp; Anganwadi checkups
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-xs font-bold text-[var(--color-text-brand)] tabular-nums shrink-0">
              {ashaUpcomingCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={currentCareTab === 'progress'}
            onClick={() => {
              setCareTab('progress');
              navigate('/patient/progress');
            }}
            className={`sm:col-span-2 lg:col-span-2 p-4 rounded-[var(--radius-lg)] border text-left lg:text-center flex lg:flex-col items-center justify-between lg:justify-center gap-2 transition-all cursor-pointer ${
              currentCareTab === 'progress'
                ? 'bg-[var(--color-bg-brand-subtle)] border-[var(--color-border-brand)] ring-2 ring-[var(--color-berry-600)]/20 shadow-[var(--shadow-xs)]'
                : 'bg-[var(--color-bg-surface)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-brand)]'
            }`}
          >
            <TrendingUp className="w-5 h-5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
              {UI_COPY.nav.progress[lang]}
            </span>
          </button>
        </div>

        {currentCareTab === 'appointments' && (
          <AppointmentsScreen
            woman={woman}
            asha={ashaForDisplay}
            doctors={doctors}
            appointments={patientAppointments}
            language={lang}
            isOnline={isOnline}
            onBookAppointment={bookAppointment}
            onUpdateAppointment={updateAppointment}
            onRetrySync={retryCloudSync}
            onNavigate={navigateTab}
          />
        )}

        {currentCareTab === 'asha' && (
          <AshaAppointmentsSection
            woman={woman}
            linkedAsha={linkedAsha}
            availableAshaWorkers={SAMPLE_ASHA_WORKERS}
            linkedDoctor={linkedDoctor}
            appointments={patientAppointments}
            language={lang}
            isOnline={isOnline}
            visitRequests={patientVisitRequests}
            voiceMessages={patientVoiceMessages}
            onBookAppointment={bookAppointment}
            onUpdateAppointment={updateAppointment}
            onRetrySync={retryCloudSync}
            onSaveAshaDetails={(nextAsha, nextDoctor) =>
              setLinkedAshaDetails(woman.id, nextAsha, nextDoctor)
            }
            onClearAshaDetails={() => clearLinkedAshaDetails(woman.id)}
            onRequestVisit={createVisitRequest}
            onSendVoiceMessage={sendVoiceMessage}
          />
        )}

        {currentCareTab === 'progress' && (
          <MyProgressScreen
            woman={woman}
            language={lang}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            moodLogs={patientMoodLogs}
            nutritionLogs={patientNutritionLogs}
            gentleFlags={patientFlags}
            onNavigate={navigateTab}
          />
        )}
      </div>
    );
  };

  const mobileNavItems = [
    {
      to: '/patient',
      label: UI_COPY.nav.home[lang],
      icon: Home,
      active: location.pathname === '/patient' || location.pathname === '/patient/',
    },
    {
      to: '/patient/checkin',
      label: UI_COPY.nav.checkin[lang],
      icon: SmilePlus,
      active: location.pathname.startsWith('/patient/checkin'),
    },
    {
      to: '/patient/nutrition',
      label: UI_COPY.nav.nutrition[lang],
      icon: Utensils,
      active:
        location.pathname.startsWith('/patient/nutrition') ||
        location.pathname.startsWith('/patient/food-summary') ||
        location.pathname.startsWith('/patient/stage-nutrition') ||
        location.pathname.startsWith('/patient/meal-planning'),
    },
    {
      to: '/patient/baby-tracker',
      label: 'Baby',
      icon: Baby,
      active: location.pathname.startsWith('/patient/baby-tracker'),
    },
    {
      to: '/patient/wellness',
      label: 'Yoga',
      icon: Activity,
      active: location.pathname.startsWith('/patient/wellness'),
    },
    {
      to: '/patient/appointments',
      label: 'Appointment',
      icon: CalendarCheck2,
      active:
        location.pathname.startsWith('/patient/appointments') ||
        location.pathname.startsWith('/patient/care') ||
        location.pathname.startsWith('/patient/asha') ||
        location.pathname.startsWith('/patient/progress'),
    },
    {
      to: '/patient/shopping',
      label: 'Shopping',
      icon: ShoppingBag,
      active: location.pathname.startsWith('/patient/shopping'),
    },
    {
      to: '/patient/community',
      label: 'Community',
      icon: MessageCircleHeart,
      active: location.pathname.startsWith('/patient/community'),
    },
  ];

  const isEmergencyPage = location.pathname.startsWith('/patient/emergency');

  return (
    <EmergencyProvider>
      <AppShell>
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-8 flex-1 space-y-5">
        {/* In-App Water Reminder Banner (§10.11 Info Inline Alert) */}
        {waterAlert && (
          <div
            role="status"
            className="nurture-alert-info p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-status-info-border)] text-[var(--color-status-info-icon)] flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--color-status-info-text)]">{waterAlert.title}</p>
                <p className="text-xs sm:text-sm text-[var(--color-text-primary)] mt-0.5">
                  {waterAlert.body}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  quickAddWater(woman.id);
                  setWaterAlert(null);
                }}
                className="mhc-btn-lime min-h-[40px] px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                +1 glass
              </button>
              <button
                type="button"
                onClick={() => setWaterAlert(null)}
                aria-label="Dismiss water reminder"
                className="p-2 rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <Routes>
          <Route
            index
            element={
              <HomeDashboard
                woman={woman}
                asha={ashaForDisplay}
                doctors={doctors}
                appointments={patientAppointments}
                language={lang}
                todayMood={todayMood}
                todayNutrition={todayNutrition}
                moodLogs={patientMoodLogs}
                nutritionLogs={patientNutritionLogs}
                gentleFlags={patientFlags}
                onSelectDate={setSelectedDate}
                onNavigate={navigateTab}
                onOpenMealPlanning={handleOpenMealPlanning}
                onQuickAddWater={() => quickAddWater(woman.id)}
              />
            }
          />
          <Route
            path="checkin"
            element={
              <DailyCheckInScreen
                patientId={woman.id}
                woman={woman}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                moodLogs={patientMoodLogs}
                nutritionLogs={patientNutritionLogs}
                language={lang}
                existingMood={selectedDateMood}
                existingNutrition={selectedDateNutrition}
                onSaveCheckIn={(mood, nutrition, flag) =>
                  saveDailyCheckIn(woman.id, mood, nutrition, flag)
                }
                onNavigate={navigateTab}
              />
            }
          />
          <Route
            path="nutrition"
            element={
              <DailyNutritionScreen
                woman={woman}
                log={selectedDateNutrition}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                nutritionLogs={patientNutritionLogs}
                moodLogs={patientMoodLogs}
                language={lang}
                isOnline={isOnline}
                onChange={(updated) => upsertNutritionForDate(woman.id, updated)}
                onNavigate={navigateTab}
              />
            }
          />
          <Route
            path="food-summary"
            element={
              <FoodSummaryScreen
                woman={woman}
                asha={ashaForDisplay}
                todayLog={selectedDateNutrition}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                moodLogs={patientMoodLogs}
                nutritionLogs={patientNutritionLogs}
                language={lang}
                onNavigate={navigateTab}
              />
            }
          />
          <Route
            path="stage-nutrition"
            element={
              <StageNutritionScreen
                woman={woman}
                todayLog={selectedDateNutrition}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                moodLogs={patientMoodLogs}
                nutritionLogs={patientNutritionLogs}
                language={lang}
                onNavigate={navigateTab}
              />
            }
          />
          <Route
            path="meal-planning"
            element={
              <MealPlanningHub
                woman={woman}
                mealPlanning={mealPlanning}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                moodLogs={patientMoodLogs}
                nutritionLogs={patientNutritionLogs}
                language={lang}
                initialSubTab={mealHubSubTab}
                onNavigate={navigateTab}
                onMarkMealEaten={(slot, recipe) =>
                  markMealEaten(woman.id, slot, recipe)
                }
                onSwapSlotRecipe={(slot, recipeId) =>
                  swapSlotRecipe(woman.id, slot, recipeId)
                }
                onRegeneratePlan={() => regenerateMealPlan(woman.id)}
                onUpdatePreferences={(allergies, dietaryRestrictions) =>
                  updateDietaryPreferences(woman.id, allergies, dietaryRestrictions)
                }
              />
            }
          />
          <Route path="baby-tracker" element={<BabyTrackerView />} />
          <Route path="wellness" element={<StressWellnessView />} />
          <Route path="care" element={renderCareHub()} />
          <Route path="appointments" element={renderCareHub('appointments')} />
          <Route path="asha" element={renderCareHub('asha')} />
          <Route path="progress" element={renderCareHub('progress')} />
          <Route path="shopping/*" element={<ShoppingModule />} />
          <Route path="community/*" element={<CommunityView />} />
          <Route
            path="emergency"
            element={
              <EmergencyDashboard
                woman={woman}
                linkedAsha={linkedAsha}
                linkedDoctor={linkedDoctor}
                language={lang}
              />
            }
          />
          <Route
            path="profile"
            element={
              <OnboardingScreen
                woman={woman}
                ashaDetails={linkedAsha}
                language={lang}
                waterReminders={state.waterReminders}
                onSaveProfile={(updated) => {
                  savePatientProfile(updated);
                  navigate('/patient');
                }}
                onUpdateWaterReminders={setWaterReminders}
                onTestWaterReminder={handleTestWaterReminder}
                onResetDemo={() => {
                  resetAllDemoData();
                  navigate('/patient');
                }}
                onCancel={() => navigate('/patient')}
              />
            }
          />
          <Route path="*" element={<Navigate to="/patient" replace />} />
        </Routes>
      </main>

      {!isEmergencyPage && <EmergencySosButton language={lang} variant="floating" />}
      <EmergencyConfirmationModal language={lang} />

      {/* Mobile Fixed Thumb Bottom Nav (§10.8: white surface, 32x4 berry pill above active icon) */}
      <nav
        aria-label="Mobile Pregnancy Portal Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--color-bg-surface)] border-t border-[var(--color-border-subtle)] shadow-[var(--shadow-lg)] px-0.5 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-8 gap-0.5"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              aria-current={item.active ? 'page' : undefined}
              onClick={() => navigate(item.to)}
              className={`relative min-h-[54px] rounded-[var(--radius-md)] flex flex-col items-center justify-center gap-1 px-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer ${
                item.active
                  ? 'text-[var(--color-text-brand)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="w-8 h-1 rounded-full bg-[var(--color-berry-600)] absolute top-0.5"
                />
              )}
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </AppShell>
    </EmergencyProvider>
  );
}
