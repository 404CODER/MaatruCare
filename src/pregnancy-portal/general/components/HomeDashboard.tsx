import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Baby,
  CalendarCheck2,
  Droplets,
  HeartHandshake,
  MessageCircleHeart,
  Plus,
  QrCode,
  ShoppingBag,
  Smartphone,
  SmilePlus,
  Utensils,
  X,
} from "lucide-react";
import { InstallAppButton } from "@/pwa/components/InstallAppButton";
import { OfflineSyncStatusCard } from "@/pwa/components/OfflineSyncStatusCard";
import { usePwa } from "@/pwa/PwaContext";
import { EmergencySosButton } from "@/emergency/components/EmergencySosButton";
import heroMaternalImg from "@/assets/images/hero_maternal_care_1796472423937.jpg";
import { UI_COPY } from "../data/i18n";
import type {
  AppLanguage,
  Appointment,
  AshaWorker,
  DoctorProfile,
  MoodCheckIn,
  NutritionLog,
  PortalTab,
  PregnantWoman,
  RiskFlag,
} from "../types/maternal";
import { getStageTargets } from "../utils/stageNutrition";
import type { MealHubSubTab } from "./MealPlanningHub";

const PRIMARY_PORTRAIT_URL =
  "/assets/aistudio/Retrato_de_uma_mulher_gra_vida_feliz_tocando_sua_barriga___Foto_Gra_tis_19ce448a.jpeg";

const INSTALL_DISMISS_STORAGE_KEY = "maatrucare_install_prompt_dismissed_v1";

interface HomeDashboardProps {
  woman: PregnantWoman;
  asha: AshaWorker;
  doctors: DoctorProfile[];
  appointments: Appointment[];
  language: AppLanguage;
  todayMood?: MoodCheckIn;
  todayNutrition?: NutritionLog;
  moodLogs: MoodCheckIn[];
  nutritionLogs: NutritionLog[];
  gentleFlags: RiskFlag[];
  onSelectDate: (isoDate: string) => void;
  onNavigate: (tab: PortalTab) => void;
  onOpenMealPlanning?: (subTab: MealHubSubTab) => void;
  onQuickAddWater: () => void;
}

const MOOD_LABELS: Record<MoodCheckIn["moodEmoji"], Record<AppLanguage, string>> = {
  "😊": { en: "Feeling good", hi: "अच्छा महसूस", kn: "ಚೆನ್ನಾಗಿದೆ" },
  "😌": { en: "Calm & rested", hi: "शांत और आरामदायक", kn: "ಶಾಂತವಾಗಿದೆ" },
  "😴": { en: "Feeling tired", hi: "थकान महसूस", kn: "ದಣಿದಿದೆ" },
  "😟": { en: "A little worried", hi: "थोड़ी चिंता", kn: "ಸ್ವಲ್ಪ ಚಿಂತೆ" },
  "😢": { en: "Feeling low", hi: "उदास महसूस", kn: "ಬೇಸರವಾಗಿದೆ" },
};

function readInstallDismissed(): boolean {
  try {
    return window.localStorage.getItem(INSTALL_DISMISS_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function formatAppointmentDate(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    weekday: "short",
  });
}

function countLoggedFoodGroups(log?: NutritionLog): number {
  if (!log) return 0;
  const groups = [
    log.fruits,
    log.greens,
    log.protein,
    log.grains,
    log.dairy,
    log.nuts,
  ];
  return groups.filter(Boolean).length;
}

export function HomeDashboard({
  woman,
  asha,
  doctors,
  appointments,
  language,
  todayMood,
  todayNutrition,
  gentleFlags,
  onNavigate,
  onQuickAddWater,
}: HomeDashboardProps) {
  const navigate = useNavigate();
  const { isInstalled } = usePwa();

  const [imageStage, setImageStage] = useState<"primary" | "fallback" | "icon">("primary");
  const [installDismissed, setInstallDismissed] = useState<boolean>(readInstallDismissed);

  const hasValidWeek =
    typeof woman.pregnancyWeek === "number" &&
    Number.isFinite(woman.pregnancyWeek) &&
    woman.pregnancyWeek > 0;

  const targets = getStageTargets(hasValidWeek ? woman.pregnancyWeek : 1, woman.stage);

  const rawName = (woman.firstName || woman.name || "").trim();
  const firstName = rawName.split(/\s+/)[0] || (language === "hi" ? "माँ" : language === "kn" ? "ತಾಯಿ" : "Mother");

  const stageText = hasValidWeek ? targets.stageLabel[language] : null;
  const isPostpartum = woman.stage === "postpartum";
  const weekLine = hasValidWeek
    ? isPostpartum
      ? `${UI_COPY.postpartumWeek[language]} ${woman.pregnancyWeek}`
      : `${UI_COPY.weekLabel[language]} ${woman.pregnancyWeek} ${UI_COPY.of40[language]}`
    : null;

  const progressPercent =
    hasValidWeek && !isPostpartum
      ? Math.min(100, Math.max(2, Math.round((woman.pregnancyWeek / 40) * 100)))
      : null;

  const nextAppointment = useMemo(() => {
    const upcoming = appointments
      .filter((apt) => apt.status === "upcoming")
      .slice()
      .sort((a, b) => {
        const keyA = `${a.date || "9999-99-99"} ${a.time || "99:99"}`;
        const keyB = `${b.date || "9999-99-99"} ${b.time || "99:99"}`;
        return keyA.localeCompare(keyB);
      });
    return upcoming[0] ?? null;
  }, [appointments]);

  const nextAppointmentDoctor = useMemo(() => {
    if (!nextAppointment?.doctorId) return null;
    return doctors.find((doc) => doc.id === nextAppointment.doctorId) ?? null;
  }, [doctors, nextAppointment]);

  const waterGlasses = todayNutrition?.waterGlasses ?? 0;
  const foodGroupsLogged = countLoggedFoodGroups(todayNutrition);
  const supplementsLogged: string[] = [];
  if (todayNutrition?.ironTaken) supplementsLogged.push("Iron");
  if (todayNutrition?.calciumTaken) supplementsLogged.push("Calcium");

  const hasLinkedAsha = Boolean(asha?.name && asha.name.trim().length > 0);

  const handleDismissInstall = () => {
    setInstallDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISS_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures in private browsing modes.
    }
  };

  const welcomeSubtitle =
    language === "hi"
      ? "दैनिक जाँच, पोषण, शिशु विकास, अपॉइंटमेंट और आशा सहायता एक शांत स्थान पर।"
      : language === "kn"
        ? "ದೈನಂದಿನ ಪರಿಶೀಲನೆ, ಪೋಷಣೆ, ಮಗುವಿನ ಬೆಳವಣಿಗೆ, ಭೇಟಿಗಳು ಮತ್ತು ಆಶಾ ನೆರವು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ."
        : "Your daily check-ins, nutrition, baby growth milestones, appointments, and ASHA support in one calm place.";

  const quickAccessItems: Array<{
    id: string;
    label: string;
    caption: string;
    icon: typeof SmilePlus;
    to: string;
    spanClass: string;
  }> = [
    {
      id: "checkin",
      label: language === "hi" ? "दैनिक जाँच" : language === "kn" ? "ದೈನಂದಿನ ಪರಿಶೀಲನೆ" : "Daily Check-In",
      caption: language === "hi" ? "मूड और आराम दर्ज करें" : language === "kn" ? "ಮನಸ್ಥಿತಿ ದಾಖಲಿಸಿ" : "Mood & comfort",
      icon: SmilePlus,
      to: "/patient/checkin",
      spanClass: "lg:col-span-3",
    },
    {
      id: "nutrition",
      label: UI_COPY.nav.nutrition[language],
      caption: language === "hi" ? "आहार, पानी और आयरन" : language === "kn" ? "ಆಹಾರ ಮತ್ತು ನೀರು" : "Meals & hydration",
      icon: Utensils,
      to: "/patient/nutrition",
      spanClass: "lg:col-span-3",
    },
    {
      id: "baby_tracker",
      label: language === "hi" ? "बेबी ट्रैकर" : language === "kn" ? "ಮಗು ಟ್ರ್ಯಾಕರ್" : "Baby Tracker",
      caption: language === "hi" ? "3D विकास और स्कैन" : language === "kn" ? "3D ಬೆಳವಣಿಗೆ ಮತ್ತು ಸ್ಕ್ಯಾನ್" : "3D growth & scans",
      icon: Baby,
      to: "/patient/baby-tracker",
      spanClass: "lg:col-span-3",
    },
    {
      id: "wellness",
      label: language === "hi" ? "वेलनेस और योग" : language === "kn" ? "ಯೋಗ ಮತ್ತು ಆರೋಗ್ಯ" : "Wellness & Yoga",
      caption: language === "hi" ? "सुरक्षित आसन व श्वास" : language === "kn" ? "ಆಸನ ಮತ್ತು ಉಸಿರಾಟ" : "Guided pose & breath",
      icon: Activity,
      to: "/patient/wellness",
      spanClass: "lg:col-span-3",
    },
    {
      id: "appointments",
      label: language === "hi" ? "अपॉइंटमेंट" : language === "kn" ? "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್" : "Appointments",
      caption: language === "hi" ? "डॉक्टर और आशा भेंट" : language === "kn" ? "ವೈದ್ಯರು ಮತ್ತು ಆಶಾ ಭೇಟಿ" : "Doctor & ASHA visits",
      icon: CalendarCheck2,
      to: "/patient/appointments",
      spanClass: "lg:col-span-4",
    },
    {
      id: "community",
      label: language === "hi" ? "समुदाय" : language === "kn" ? "ಸಮುದಾಯ" : "Community",
      caption: language === "hi" ? "माताओं का सहयोग मंच" : language === "kn" ? "ತಾಯಂದಿರ ಬೆಂಬಲ ಗುಂಪು" : "Mother support circle",
      icon: MessageCircleHeart,
      to: "/patient/community",
      spanClass: "lg:col-span-4",
    },
    {
      id: "shopping",
      label: language === "hi" ? "शॉपिंग" : language === "kn" ? "ಶಾಪಿಂಗ್" : "Shopping",
      caption: language === "hi" ? "मातृत्व देखभाल उत्पाद" : language === "kn" ? "ತಾಯ್ತನದ ಅಗತ್ಯ ವಸ್ತುಗಳು" : "Maternal care essentials",
      icon: ShoppingBag,
      to: "/patient/shopping",
      spanClass: "lg:col-span-4",
    },
  ];

  return (
    <div className="space-y-6 mhc-fade-up">
      {/* A. Welcome / Pregnancy Overview */}
      <section
        aria-label="Pregnancy Overview"
        className="rounded-[var(--radius-xl)] overflow-hidden border border-[var(--color-berry-200)] bg-gradient-to-br from-[#FFF9F7] via-[var(--color-bg-surface)] to-[#FAF7F5] shadow-[var(--shadow-sm)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[var(--color-text-secondary)]">
                <span className="font-bold text-[var(--color-text-brand)]">
                  Pregnancy Portal
                </span>
                {weekLine && (
                  <>
                    <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                      ·
                    </span>
                    <span className="tabular-nums font-semibold text-[var(--color-text-primary)]">
                      {weekLine}
                    </span>
                  </>
                )}
                {stageText && (
                  <>
                    <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                      ·
                    </span>
                    <span>{stageText}</span>
                  </>
                )}
                {woman.village && (
                  <>
                    <span aria-hidden="true" className="text-[var(--color-neutral-300)]">
                      ·
                    </span>
                    <span>{woman.village}</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[34px] lg:leading-[42px] font-extrabold tracking-tight text-[var(--color-text-primary)] text-balance">
                {UI_COPY.greeting[language]}, {firstName}
              </h1>

              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-xl">
                {welcomeSubtitle}
              </p>

              {progressPercent !== null && (
                <div className="pt-1.5 max-w-sm space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                    <span>
                      {language === "hi"
                        ? "गर्भावस्था प्रगति"
                        : language === "kn"
                          ? "ಗರ್ಭಧಾರಣೆಯ ಪ್ರಗತಿ"
                          : "Pregnancy timeline"}
                    </span>
                    <span className="font-bold text-[var(--color-text-brand)] tabular-nums">
                      {woman.pregnancyWeek} / 40 wks
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={woman.pregnancyWeek}
                    aria-valuemin={1}
                    aria-valuemax={40}
                    aria-label="Pregnancy week progress"
                    className="h-1.5 w-full rounded-full bg-[var(--color-berry-100)] overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-[var(--color-berry-600)] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {todayMood ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate("baby_tracker")}
                    className="mhc-btn-primary min-h-[42px] px-4 py-2 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Baby className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Baby Tracker</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("checkin")}
                    className="mhc-btn-secondary min-h-[42px] px-4 py-2 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Review Check-In</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate("checkin")}
                    className="mhc-btn-primary min-h-[42px] px-4 py-2 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{UI_COPY.dailyCheckInCta[language]}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("baby_tracker")}
                    className="mhc-btn-secondary min-h-[42px] px-4 py-2 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Baby className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Baby Tracker</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative h-48 sm:h-56 lg:h-auto lg:max-h-[268px] bg-[var(--color-bg-surface-subtle)] overflow-hidden">
            {imageStage === "icon" ? (
              <div
                role="img"
                aria-label="MaatruCare maternal wellness support"
                className="w-full h-full min-h-[192px] flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--color-berry-50)] to-[#FAF7F5] p-6 text-center"
              >
                <HeartHandshake
                  className="w-9 h-9 text-[var(--color-text-brand)]"
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-[var(--color-text-primary)]">
                  MaatruCare
                </span>
              </div>
            ) : (
              <img
                src={imageStage === "primary" ? PRIMARY_PORTRAIT_URL : heroMaternalImg}
                alt="Smiling expectant mother gently holding her baby bump in warm natural light"
                referrerPolicy="no-referrer"
                onError={() =>
                  setImageStage((prev) => (prev === "primary" ? "fallback" : "icon"))
                }
                className="w-full h-full object-cover object-[center_20%]"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#FAF7F5]/70 to-transparent"
            />
          </div>
        </div>
      </section>

      {/* B. Emergency Assistance (Single prominent SOS entry point on dashboard) */}
      <EmergencySosButton language={language} variant="banner" />

      {/* C. Health Overview (Strictly real user/store data — no invented numbers) */}
      <section aria-labelledby="health-overview-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="health-overview-heading"
            className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--color-text-primary)]"
          >
            {language === "hi"
              ? "स्वास्थ्य सारांश"
              : language === "kn"
                ? "ಆರೋಗ್ಯ ಸಾರಾಂಶ"
                : "Health Overview"}
          </h2>
          <span className="text-xs text-[var(--color-text-secondary)]">
            {language === "hi"
              ? "आपके दर्ज विवरण पर आधारित"
              : language === "kn"
                ? "ನಿಮ್ಮ ದಾಖಲಿಸಿದ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ"
                : "Based on your recorded activity"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Daily Check-In */}
          <article className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 flex flex-col justify-between gap-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  Daily Check-In
                </span>
                <SmilePlus
                  className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                  aria-hidden="true"
                />
              </div>
              {todayMood ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {todayMood.moodEmoji}
                    </span>
                    <p className="text-base font-extrabold text-[var(--color-text-primary)] leading-tight">
                      {MOOD_LABELS[todayMood.moodEmoji]?.[language] ?? "Logged"}
                    </p>
                  </div>
                  <p className="text-xs text-[var(--color-status-success-text)] font-medium">
                    Completed today
                    {todayMood.flaggedForFollowup ? " · Follow-up noted" : ""}
                  </p>
                  {todayMood.notes && (
                    <p className="text-xs text-[var(--color-text-secondary)] line-clamp-1">
                      {todayMood.notes}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)]">
                    Not logged yet
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Record today&apos;s mood and comfort level in under a minute.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate("checkin")}
              className="text-xs font-bold text-[var(--color-text-brand)] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
            >
              <span>{todayMood ? "Update check-in" : "Start check-in"}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </article>

          {/* 2. Upcoming Appointment */}
          <article className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 flex flex-col justify-between gap-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  Upcoming Appointment
                </span>
                <CalendarCheck2
                  className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                  aria-hidden="true"
                />
              </div>
              {nextAppointment ? (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)] tabular-nums leading-tight">
                    {formatAppointmentDate(nextAppointment.date)}
                    {nextAppointment.time ? ` · ${nextAppointment.time}` : ""}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-text-primary)] truncate">
                    {nextAppointmentDoctor?.name || nextAppointment.type || "Antenatal visit"}
                  </p>
                  {nextAppointment.location && (
                    <p className="text-xs text-[var(--color-text-secondary)] truncate">
                      {nextAppointment.location}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)]">
                    None scheduled
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Book a clinic check-up or request an ASHA home visit.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate("appointments")}
              className="text-xs font-bold text-[var(--color-text-brand)] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
            >
              <span>{nextAppointment ? "View appointments" : "Schedule visit"}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </article>

          {/* 3. Hydration & Nutrition */}
          <article className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 flex flex-col justify-between gap-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  Hydration &amp; Nutrition
                </span>
                <Droplets
                  className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)] tabular-nums leading-tight">
                    {waterGlasses} / {targets.water} glasses
                  </p>
                  <button
                    type="button"
                    onClick={onQuickAddWater}
                    aria-label="Add one glass of water"
                    className="min-h-[28px] px-2 py-0.5 rounded-[var(--radius-sm)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] hover:bg-[var(--color-bg-brand-muted)] text-[11px] font-bold text-[var(--color-text-brand)] inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>1 glass</span>
                  </button>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                  {todayNutrition
                    ? `${foodGroupsLogged} of 6 food groups logged`
                    : "No meals logged yet today"}
                </p>
                {supplementsLogged.length > 0 && (
                  <p className="text-xs text-[var(--color-status-success-text)] font-medium">
                    {supplementsLogged.join(" & ")} taken
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("nutrition")}
              className="text-xs font-bold text-[var(--color-text-brand)] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
            >
              <span>Log food &amp; water</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </article>

          {/* 4. Wellness & ASHA Support */}
          <article className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 flex flex-col justify-between gap-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  Wellness &amp; Care
                </span>
                <HeartHandshake
                  className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
                  aria-hidden="true"
                />
              </div>
              {gentleFlags.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)] tabular-nums leading-tight">
                    {gentleFlags.length} care {gentleFlags.length === 1 ? "note" : "notes"}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Follow-up flagged from your recent logs.
                    {hasLinkedAsha ? ` Connected with ${asha.name}.` : ""}
                  </p>
                </div>
              ) : hasLinkedAsha ? (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)] truncate leading-tight">
                    {asha.name}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Linked ASHA worker · Guided yoga &amp; breathwork ready anytime.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-base font-extrabold text-[var(--color-text-primary)] leading-tight">
                    Guided Yoga Ready
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                    Gentle stage-appropriate stretches and calm breathing sessions.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate(gentleFlags.length > 0 ? "asha" : "wellness")}
              className="text-xs font-bold text-[var(--color-text-brand)] hover:underline inline-flex items-center gap-1 self-start cursor-pointer"
            >
              <span>{gentleFlags.length > 0 ? "View ASHA care" : "Open wellness & yoga"}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>

      {/* D. Quick Access (Balanced 4 + 3 grid for 7 core sections) */}
      <section aria-labelledby="quick-access-heading" className="space-y-3">
        <h2
          id="quick-access-heading"
          className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--color-text-primary)]"
        >
          {language === "hi"
            ? "त्वरित पहुँच"
            : language === "kn"
              ? "ತ್ವರಿತ ಪ್ರವೇಶ"
              : "Quick Access"}
        </h2>

        <nav
          aria-label="Patient Portal Quick Access"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          {quickAccessItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.to)}
                className={`${item.spanClass} group p-3.5 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:border-[var(--color-berry-300)] hover:bg-[var(--color-bg-brand-subtle)]/45 text-left flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-berry-500)] focus-visible:ring-offset-1`}
              >
                <span className="w-9 h-9 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                    {item.label}
                  </span>
                  <span className="block text-xs text-[var(--color-text-secondary)] truncate">
                    {item.caption}
                  </span>
                </span>
                <ArrowRight
                  className="w-4 h-4 text-[var(--color-text-tertiary)] group-hover:text-[var(--color-text-brand)] group-hover:translate-x-0.5 transition-all shrink-0"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </nav>
      </section>

      {/* E. Offline & Synchronisation Status (Single compact strip on /patient) */}
      <section aria-label="Connectivity and synchronisation status">
        <OfflineSyncStatusCard compact />
      </section>

      {/* F. Compact, Dismissible App Installation Bar */}
      {!isInstalled && !installDismissed && (
        <section
          aria-label="App installation"
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] text-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone
              className="w-4 h-4 text-[var(--color-text-brand)] shrink-0"
              aria-hidden="true"
            />
            <p className="text-[var(--color-text-secondary)]">
              <strong className="font-semibold text-[var(--color-text-primary)]">
                Add MaatruCare to your phone
              </strong>{" "}
              for faster access from your home screen.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <InstallAppButton variant="compact" label="Install App" />
            <Link
              to="/qr"
              className="min-h-[36px] px-2.5 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
              <span>Mobile QR</span>
            </Link>
            <button
              type="button"
              onClick={handleDismissInstall}
              aria-label="Dismiss install suggestion"
              className="min-h-[36px] min-w-[36px] rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-surface-hover)] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
