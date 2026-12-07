import {
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudOff,
  HeartHandshake,
  Home,
  MapPin,
  PhoneCall,
  RefreshCw,
  Send,
  UserRound,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { CloudMutationResult, CloudSyncStatus } from "@/shared/store/UnifiedStoreContext";
import type {
  AppLanguage,
  Appointment,
  AppointmentType,
  AshaWorker,
  DoctorProfile,
  PregnantWoman,
  VisitRequest,
  VoiceMessage,
} from "../types/maternal";
import {
  addDaysLocalIso,
  getStatusBadgeStyle,
} from "../utils/appointments";
import { getLocalIsoDate } from "../utils/mealPlanner";
import { formatReadableDate, formatShortCalendarDate } from "./MonthCalendarCard";
import { TalkToAshaScreen } from "./TalkToAshaScreen";

interface AshaAppointmentsSectionProps {
  woman: PregnantWoman;
  linkedAsha: AshaWorker | null;
  availableAshaWorkers: AshaWorker[];
  linkedDoctor: DoctorProfile | null;
  appointments: Appointment[];
  language: AppLanguage;
  isOnline: boolean;
  visitRequests: VisitRequest[];
  voiceMessages: VoiceMessage[];
  onBookAppointment: (appt: Appointment) => Promise<CloudMutationResult> | void;
  onUpdateAppointment: (updated: Appointment) => Promise<CloudMutationResult> | void;
  onRetrySync?: () => Promise<CloudSyncStatus>;
  onSaveAshaDetails: (asha: AshaWorker, doctor: DoctorProfile | null) => void;
  onClearAshaDetails: () => void;
  onRequestVisit: (req: VisitRequest) => void;
  onSendVoiceMessage: (msg: VoiceMessage) => void;
}

interface AshaVisitOption {
  id: string;
  mappedType: AppointmentType;
  reasonIcon: VisitRequest["reasonIcon"];
  label: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
}

const ASHA_VISIT_PURPOSES: AshaVisitOption[] = [
  {
    id: "anc_home_checkup",
    mappedType: "routine checkup",
    reasonIcon: "checkup",
    label: {
      en: "ANC Home Checkup",
      hi: "घर पर नियमित ANC जाँच",
      kn: "ಮನೆ ANC ತಪಾಸಣೆ",
    },
    description: {
      en: "BP, weight, swelling & wellness check",
      hi: "बीपी, वज़न और सामान्य स्वास्थ्य जाँच",
      kn: "ಬಿಪಿ, ತೂಕ ಮತ್ತು ಆರೋಗ್ಯ ತಪಾಸಣೆ",
    },
  },
  {
    id: "supplements_nutrition",
    mappedType: "routine checkup",
    reasonIcon: "nutrition",
    label: {
      en: "Iron / Calcium & Diet Guidance",
      hi: "आयरन / कैल्शियम और पोषण सलाह",
      kn: "ಐರನ್ / ಕ್ಯಾಲ್ಸಿಯಂ ಮತ್ತು ಆಹಾರ ಸಲಹೆ",
    },
    description: {
      en: "Tablet refill and meal counseling",
      hi: "गोली की आपूर्ति और भोजन मार्गदर्शन",
      kn: "ಮಾತ್ರೆ ವಿತರಣೆ ಮತ್ತು ಆಹಾರ ಮಾರ್ಗದರ್ಶನ",
    },
  },
  {
    id: "vaccination_follow_up",
    mappedType: "vaccination",
    reasonIcon: "checkup",
    label: {
      en: "Immunization / TT Reminder Visit",
      hi: "टीकाकरण सहायता भेंट",
      kn: "ಲಸಿಕೆ ಸಹಾಯ ಭೇಟಿ",
    },
    description: {
      en: "Anganwadi / VHSND vaccine coordination",
      hi: "आंगनवाड़ी टीकाकरण की जानकारी और सहायता",
      kn: "ಅಂಗನವಾಡಿ ಲಸಿಕೆ ಸಮನ್ವಯ",
    },
  },
  {
    id: "postpartum_newborn",
    mappedType: "postpartum visit",
    reasonIcon: "rest",
    label: {
      en: "Postpartum & Newborn Care",
      hi: "प्रसव के बाद माँ और शिशु देखभाल",
      kn: "ಹೆರಿಗೆಯ ನಂತರದ ತಾಯಿ-ಮಗು ಆರೈಕೆ",
    },
    description: {
      en: "Recovery, breastfeeding & baby check",
      hi: "माँ की रिकवरी और स्तनपान सहायता",
      kn: "ಚೇತರಿಕೆ ಮತ್ತು ಶಿಶು ಆರೈಕೆ",
    },
  },
  {
    id: "counseling_support",
    mappedType: "high-risk follow-up",
    reasonIcon: "chat",
    label: {
      en: "Counseling & Urgent Check-in",
      hi: "परामर्श और विशेष जाँच",
      kn: "ಸಮಾಲೋಚನೆ ಮತ್ತು ವಿಶೇಷ ಭೇಟಿ",
    },
    description: {
      en: "Discuss symptoms, stress, or referral help",
      hi: "लक्षण, तनाव या अस्पताल रेफरल के लिए बात करें",
      kn: "ಲಕ್ಷಣಗಳು ಅಥವಾ ರೆಫರಲ್ ಸಹಾಯಕ್ಕಾಗಿ",
    },
  },
];

const ASHA_TIME_SLOTS = [
  { time: "09:00 AM", label: { en: "Morning", hi: "सुबह", kn: "ಬೆಳಿಗ್ಗೆ" } },
  { time: "11:00 AM", label: { en: "Mid-morning", hi: "दोपहर पहले", kn: "ಮಧ್ಯಾಹ್ನ ಮುನ್ನ" } },
  { time: "02:30 PM", label: { en: "Afternoon", hi: "दोपहर", kn: "ಮಧ್ಯಾಹ್ನ" } },
  { time: "05:00 PM", label: { en: "Evening", hi: "शाम", kn: "ಸಂಜೆ" } },
];

export function isAshaAppointment(appt: Appointment): boolean {
  return (
    appt.doctorId.toLowerCase().startsWith("asha") ||
    appt.id.startsWith("appt_asha_") ||
    Boolean(appt.notes && appt.notes.startsWith("[ASHA Visit]"))
  );
}

export function AshaAppointmentsSection({
  woman,
  linkedAsha,
  availableAshaWorkers,
  linkedDoctor,
  appointments,
  language,
  isOnline,
  visitRequests,
  voiceMessages,
  onBookAppointment,
  onUpdateAppointment,
  onRetrySync,
  onSaveAshaDetails,
  onClearAshaDetails,
  onRequestVisit,
  onSendVoiceMessage,
}: AshaAppointmentsSectionProps) {
  const todayDate = new Date();
  const todayIso = getLocalIsoDate(todayDate);

  const ashaOptions = useMemo(() => {
    const list: AshaWorker[] = [];
    const seen = new Set<string>();
    if (linkedAsha && linkedAsha.id !== "asha_unlinked" && linkedAsha.name.trim()) {
      list.push(linkedAsha);
      seen.add(linkedAsha.id);
    }
    for (const worker of availableAshaWorkers) {
      if (!seen.has(worker.id)) {
        list.push(worker);
        seen.add(worker.id);
      }
    }
    return list;
  }, [linkedAsha, availableAshaWorkers]);

  const [selectedAshaId, setSelectedAshaId] = useState<string>(
    () => ashaOptions[0]?.id || "asha-sunita",
  );
  const [visitMode, setVisitMode] = useState<"home" | "center">("home");
  const [purposeId, setPurposeId] = useState<string>(ASHA_VISIT_PURPOSES[0].id);
  const [preferredDate, setPreferredDate] = useState<string>(() =>
    addDaysLocalIso(todayDate, 1),
  );
  const [preferredTime, setPreferredTime] = useState<string>("11:00 AM");
  const [notes, setNotes] = useState<string>("");
  const [showBookingForm, setShowBookingForm] = useState<boolean>(true);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showContactTools, setShowContactTools] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRetryingSync, setIsRetryingSync] = useState<boolean>(false);
  const [confirmationBanner, setConfirmationBanner] = useState<{
    kind: "synced" | "local_warning";
    rlsBlocked?: boolean;
    message: string;
  } | null>(null);

  const selectedAsha =
    ashaOptions.find((a) => a.id === selectedAshaId) || ashaOptions[0];

  const ashaAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.patientId === woman.id && isAshaAppointment(a),
      ),
    [appointments, woman.id],
  );

  const upcomingAshaVisits = useMemo(
    () =>
      ashaAppointments
        .filter((a) => a.status === "upcoming")
        .sort((a, b) => a.date.localeCompare(b.date)),
    [ashaAppointments],
  );

  const pastAshaVisits = useMemo(
    () =>
      ashaAppointments
        .filter((a) => a.status !== "upcoming")
        .sort((a, b) => b.date.localeCompare(a.date)),
    [ashaAppointments],
  );

  const resolveAshaName = (ashaId: string): string => {
    const match = ashaOptions.find((a) => a.id === ashaId);
    return match?.name || linkedAsha?.name || "ASHA Worker";
  };

  const handleRetrySync = async () => {
    if (!onRetrySync || isRetryingSync) return;
    setIsRetryingSync(true);
    try {
      const status = await onRetrySync();
      if (status.writesPermitted) {
        const syncedTotal = status.flushedAppointments + status.flushedForms;
        setConfirmationBanner({
          kind: "synced",
          message:
            syncedTotal > 0
              ? `Synced ${syncedTotal} buffered record(s) to Supabase.`
              : "Connected and synced with Supabase.",
        });
      } else if (status.rlsBlocked) {
        setConfirmationBanner({
          kind: "local_warning",
          rlsBlocked: true,
          message:
            "Supabase Row-Level Security (42501) blocked saving to the cloud database. Run the RLS policy SQL in supabase/schema.sql (or add SUPABASE_SERVICE_ROLE_KEY), then tap Retry Sync.",
        });
      } else {
        setConfirmationBanner({
          kind: "local_warning",
          message: status.lastError || "Could not reach Supabase right now. Visit remains saved locally.",
        });
      }
    } finally {
      setIsRetryingSync(false);
    }
  };

  const handleBookAshaAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsha || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const purpose =
        ASHA_VISIT_PURPOSES.find((p) => p.id === purposeId) ||
        ASHA_VISIT_PURPOSES[0];
      const location =
        visitMode === "home"
          ? `Home Visit · ${woman.village || selectedAsha.village || "Residence"}`
          : `${selectedAsha.centerName || "Anganwadi / Sub-Center"}${
              selectedAsha.village ? `, ${selectedAsha.village}` : ""
            }`;

      const detailNotes = [
        `[ASHA Visit] ${purpose.label.en} (${visitMode === "home" ? "Home Visit" : "Sub-Center"})`,
        notes.trim(),
      ]
        .filter(Boolean)
        .join(" · ");

      const newAppt: Appointment = {
        id: `appt_asha_${Date.now()}`,
        patientId: woman.id,
        doctorId: selectedAsha.id,
        ashaId: selectedAsha.id,
        date: preferredDate,
        time: preferredTime,
        type: purpose.mappedType,
        location,
        status: "upcoming",
        notes: detailNotes,
        reminderSent: false,
        confirmationStatus: "awaiting_confirmation",
        synced: false,
        updatedAt: new Date().toISOString(),
      };

      const result = await onBookAppointment(newAppt);

      const slotKey: VisitRequest["preferredSlot"] =
        preferredDate === todayIso
          ? "today_evening"
          : preferredDate === addDaysLocalIso(todayDate, 1)
            ? "tomorrow_morning"
            : "friday_visit";

      onRequestVisit({
        id: `visit_${Date.now()}`,
        patientId: woman.id,
        ashaId: selectedAsha.id,
        preferredSlot: slotKey,
        reasonIcon: purpose.reasonIcon,
        createdAt: new Date().toISOString(),
        status: "requested",
      });

      setNotes("");
      setShowBookingForm(false);

      if (!isOnline) {
        setConfirmationBanner({
          kind: "local_warning",
          message: `Saved locally on your device for ${selectedAsha.name} (${formatReadableDate(preferredDate, language)} at ${preferredTime}) — will sync to Supabase when online.`,
        });
      } else if (result && !result.persistedToSupabase) {
        setConfirmationBanner({
          kind: "local_warning",
          rlsBlocked: result.rlsBlocked,
          message: result.rlsBlocked
            ? `Saved locally for ${selectedAsha.name}, but Supabase Row-Level Security (42501) blocked writing to the database. Apply the RLS policies in supabase/schema.sql (or add SUPABASE_SERVICE_ROLE_KEY), then tap Retry Sync.`
            : result.error ||
              `Saved locally for ${selectedAsha.name}, but Supabase sync failed. Tap Retry Sync to send it to the database.`,
        });
      } else {
        setConfirmationBanner({
          kind: "synced",
          message:
            language === "hi"
              ? `${selectedAsha.name} के साथ ${formatReadableDate(preferredDate, language)} (${preferredTime}) की भेंट Supabase में सहेजी गई है।`
              : language === "kn"
                ? `${selectedAsha.name} ಅವರೊಂದಿಗೆ ${formatReadableDate(preferredDate, language)} (${preferredTime}) ಭೇಟಿ ಬುಕ್ ಆಗಿದೆ.`
                : `ASHA appointment recorded in Supabase with ${selectedAsha.name} for ${formatReadableDate(preferredDate, language)} at ${preferredTime}.`,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAshaVisit = async (updated: Appointment) => {
    const result = await onUpdateAppointment(updated);
    if (isOnline && result && !result.persistedToSupabase) {
      setConfirmationBanner({
        kind: "local_warning",
        rlsBlocked: result.rlsBlocked,
        message: result.rlsBlocked
          ? "Updated locally, but Supabase Row-Level Security (42501) blocked saving to the database. Apply RLS policies in supabase/schema.sql, then tap Retry Sync."
          : result.error || "Updated locally — Supabase sync failed. Tap Retry Sync.",
      });
    }
  };

  return (
    <div className="space-y-6 pb-16 mhc-fade-up">
      {/* Header Banner */}
      <section className="mhc-hero p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-brand)]">
            <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {language === "hi"
                ? "आशा कार्यकर्ता अपॉइंटमेंट"
                : language === "kn"
                  ? "ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ಭೇಟಿ"
                  : "ASHA Worker Appointments"}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[var(--color-text-primary)]">
            {language === "hi"
              ? "आशा दीदी से भेंट बुक करें"
              : language === "kn"
                ? "ಆಶಾ ಕಾರ್ಯಕರ್ತೆಯ ಭೇಟಿ ಬುಕ್ ಮಾಡಿ"
                : "Schedule an ASHA Worker Visit"}
          </h1>
          <p className="text-sm sm:text-base text-[var(--color-text-secondary)]">
            {language === "hi"
              ? "घर पर ANC जाँच, बीपी/वज़न, आयरन गोलियों या परामर्श के लिए अपनी आशा दीदी से समय तय करें।"
              : language === "kn"
                ? "ಮನೆ ANC ತಪಾಸಣೆ, ಬಿಪಿ/ತೂಕ, ಮಾತ್ರೆಗಳು ಅಥವಾ ಸಲಹೆಗಾಗಿ ಆಶಾ ಅವರೊಂದಿಗೆ ಸಮಯ ನಿಗದಿಪಡಿಸಿ."
                : "Book a home visit or Anganwadi / Sub-Center appointment with your ASHA worker for checkups, supplements, or counseling."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBookingForm((prev) => !prev)}
          className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {showBookingForm
              ? language === "hi"
                ? "फ़ॉर्म छिपाएं"
                : language === "kn"
                  ? "ಫಾರ್ಮ್ ಮುಚ್ಚಿ"
                  : "Hide booking form"
              : language === "hi"
                ? "नई आशा भेंट बुक करें"
                : language === "kn"
                  ? "ಹೊಸ ಆಶಾ ಭೇಟಿ ಬುಕ್ ಮಾಡಿ"
                  : "Book ASHA Visit"}
          </span>
        </button>
      </section>

      {confirmationBanner && (
        <div
          role="status"
          className={
            confirmationBanner.kind === "synced"
              ? "nurture-alert-success p-4 flex items-center gap-3 text-sm font-semibold"
              : "p-4 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm font-semibold"
          }
        >
          <div className="flex items-start gap-3">
            {confirmationBanner.kind === "synced" ? (
              <CheckCircle2 className="w-5 h-5 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CloudOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span className={confirmationBanner.kind === "synced" ? "text-[var(--color-status-success-text)]" : ""}>
              {confirmationBanner.message}
            </span>
          </div>
          {confirmationBanner.kind === "local_warning" && isOnline && onRetrySync && (
            <button
              type="button"
              disabled={isRetryingSync}
              onClick={handleRetrySync}
              className="mhc-btn-secondary min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRetryingSync ? "animate-spin" : ""}`} aria-hidden="true" />
              <span>{isRetryingSync ? "Retrying..." : "Retry Sync"}</span>
            </button>
          )}
        </div>
      )}

      {/* Dedicated ASHA Worker Appointment Booking Form */}
      {showBookingForm && (
        <form onSubmit={handleBookAshaAppointment} className="mhc-card p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--color-border-subtle)]">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)]">
                {language === "hi"
                  ? "नया आशा अपॉइंटमेंट फ़ॉर्म"
                  : language === "kn"
                    ? "ಹೊಸ ಆಶಾ ಭೇಟಿ ಬುಕಿಂಗ್ ಫಾರ್ಮ್"
                    : "Book Appointment with ASHA Worker"}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
                All bookings are saved to your care schedule and synced directly with the ASHA portal.
              </p>
            </div>
          </div>

          {/* Step 1: Select ASHA Worker */}
          <div className="space-y-2.5">
            <label className="block text-sm font-bold text-[var(--color-text-primary)]">
              1. Choose ASHA Worker
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ashaOptions.map((worker) => {
                const active = selectedAsha?.id === worker.id;
                return (
                  <button
                    key={worker.id}
                    type="button"
                    onClick={() => setSelectedAshaId(worker.id)}
                    className={`p-4 rounded-[var(--radius-lg)] border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      active
                        ? "bg-[var(--color-bg-brand-subtle)] border-[var(--color-border-brand)] ring-2 ring-[var(--color-berry-600)]/20"
                        : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-brand)]"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[var(--color-berry-600)] text-[var(--color-text-inverse)]"
                          : "bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] border border-[var(--color-border-subtle)]"
                      }`}
                    >
                      <UserRound className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[var(--color-text-primary)] truncate">
                        {worker.name}
                      </div>
                      <div className="text-xs text-[var(--color-text-secondary)] truncate mt-0.5">
                        {worker.centerName || "Sub-Health Center"}
                        {worker.village ? ` · ${worker.village}` : ""}
                      </div>
                      <div className="text-xs font-semibold text-[var(--color-text-brand)] tabular-nums mt-1">
                        {worker.phone}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Visit Mode (Home Visit vs Anganwadi / Sub-Center) */}
          <div className="space-y-2.5">
            <span className="block text-sm font-bold text-[var(--color-text-primary)]">
              2. Where would you like to meet?
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisitMode("home")}
                className={`min-h-[60px] p-4 rounded-[var(--radius-lg)] border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  visitMode === "home"
                    ? "bg-[var(--color-berry-600)] border-[var(--color-border-brand)] text-white"
                    : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)]"
                }`}
              >
                <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold">Home Visit</div>
                  <div className={`text-xs ${visitMode === "home" ? "text-white/85" : "text-[var(--color-text-secondary)]"}`}>
                    ASHA worker visits your home ({woman.village || "your village"})
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setVisitMode("center")}
                className={`min-h-[60px] p-4 rounded-[var(--radius-lg)] border text-left flex items-center gap-3 transition-all cursor-pointer ${
                  visitMode === "center"
                    ? "bg-[var(--color-berry-600)] border-[var(--color-border-brand)] text-white"
                    : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)]"
                }`}
              >
                <Building2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold">Anganwadi / Sub-Center</div>
                  <div className={`text-xs ${visitMode === "center" ? "text-white/85" : "text-[var(--color-text-secondary)]"}`}>
                    Meet at {selectedAsha?.centerName || "local health sub-center"}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Step 3: Visit Purpose */}
          <div className="space-y-2.5">
            <span className="block text-sm font-bold text-[var(--color-text-primary)]">
              3. Purpose of Visit
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ASHA_VISIT_PURPOSES.map((item) => {
                const active = purposeId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPurposeId(item.id)}
                    className={`min-h-[72px] p-3.5 rounded-[var(--radius-lg)] border text-left transition-all cursor-pointer ${
                      active
                        ? "bg-[var(--color-berry-600)] border-[var(--color-border-brand)] text-white"
                        : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)]"
                    }`}
                  >
                    <div className="text-sm font-bold">{item.label[language]}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        active ? "text-white/85" : "text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {item.description[language]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Date & Time */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <label
                htmlFor="asha-visit-date"
                className="block text-sm font-bold text-[var(--color-text-primary)]"
              >
                4. Preferred Date
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { days: 1, label: "Tomorrow" },
                  { days: 2, label: "In 2 Days" },
                  { days: 4, label: "In 4 Days" },
                  { days: 7, label: "Next Week" },
                ].map((opt) => {
                  const target = addDaysLocalIso(todayDate, opt.days);
                  const active = preferredDate === target;
                  return (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setPreferredDate(target)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[var(--radius-md)] border text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? "bg-[var(--color-berry-600)] text-white border-[var(--color-border-brand)]"
                          : "bg-[var(--color-bg-surface-subtle)] text-[var(--color-text-primary)] border-[var(--color-border-subtle)] hover:border-[var(--color-border-brand)]"
                      }`}
                    >
                      {opt.label} · {formatShortCalendarDate(target)}
                    </button>
                  );
                })}
              </div>
              <input
                id="asha-visit-date"
                type="date"
                required
                min={todayIso}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="mhc-input w-full min-h-[46px] px-3.5 py-2 text-sm font-medium"
              />
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-bold text-[var(--color-text-primary)]">
                5. Preferred Time Slot
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {ASHA_TIME_SLOTS.map((slot) => {
                  const active = preferredTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setPreferredTime(slot.time)}
                      className={`min-h-[54px] p-3 rounded-[var(--radius-md)] border text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-[var(--color-berry-600)] border-[var(--color-border-brand)] text-white"
                          : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)]"
                      }`}
                    >
                      <div className="text-sm font-bold tabular-nums">{slot.time}</div>
                      <div
                        className={`text-xs ${
                          active ? "text-white/85" : "text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {slot.label[language]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 5: Optional Notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="asha-visit-notes"
              className="block text-sm font-bold text-[var(--color-text-primary)]"
            >
              6. Notes for ASHA Worker (Optional)
            </label>
            <textarea
              id="asha-visit-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Need iron tablets refill, mild ankle swelling, or morning visit preferred..."
              className="mhc-input w-full p-3.5 text-sm resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mhc-btn-primary w-full min-h-[52px] px-6 py-3 text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isSubmitting
                ? "Saving..."
                : `Book Appointment with ${selectedAsha?.name || "ASHA Worker"}`}
            </span>
          </button>
        </form>
      )}

      {/* Upcoming ASHA Worker Appointments */}
      <section className="mhc-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
            <span>Upcoming ASHA Worker Appointments ({upcomingAshaVisits.length})</span>
          </h2>
        </div>

        {upcomingAshaVisits.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            No upcoming ASHA worker appointments scheduled yet. Use the booking form above to request a home or sub-center visit.
          </p>
        ) : (
          <div className="space-y-3">
            {upcomingAshaVisits.map((appt) => {
              const badge = getStatusBadgeStyle(appt.status, appt.confirmationStatus);
              const workerName = resolveAshaName(appt.ashaId || appt.doctorId);

              return (
                <div
                  key={appt.id}
                  className="p-4 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-[var(--color-text-primary)]">
                        {workerName}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badge.bg} ${badge.border} ${badge.text}`}
                      >
                        {badge.label[language]}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-[var(--color-text-brand)] tabular-nums flex flex-wrap items-center gap-2">
                      <span>{formatReadableDate(appt.date, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {appt.time}
                      </span>
                    </div>

                    <div className="text-xs sm:text-sm text-[var(--color-text-secondary)] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                      <span>{appt.location}</span>
                    </div>

                    {appt.notes && (
                      <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
                        {appt.notes.replace(/^\[ASHA Visit\]\s*/, "")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateAshaVisit({
                          ...appt,
                          status: "completed",
                          synced: false,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="mhc-btn-primary min-h-[42px] px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Mark Done</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleUpdateAshaVisit({
                          ...appt,
                          status: "cancelled",
                          synced: false,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="mhc-btn-secondary min-h-[42px] px-3 py-2 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Past ASHA Visits */}
      {pastAshaVisits.length > 0 && (
        <section className="mhc-card p-5 sm:p-6 space-y-3">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            aria-expanded={showHistory}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
              Past ASHA Visits ({pastAshaVisits.length})
            </h2>
            {showHistory ? (
              <ChevronUp className="w-5 h-5 text-[var(--color-text-brand)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[var(--color-text-brand)]" aria-hidden="true" />
            )}
          </button>

          {showHistory && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--color-border-subtle)]">
              {pastAshaVisits.map((appt) => {
                const badge = getStatusBadgeStyle(appt.status, appt.confirmationStatus);
                return (
                  <div
                    key={appt.id}
                    className="p-3.5 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)] border border-[var(--color-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--color-text-primary)]">
                          {resolveAshaName(appt.ashaId || appt.doctorId)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-xs font-bold ${badge.bg} ${badge.border} ${badge.text}`}
                        >
                          {badge.label[language]}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--color-text-secondary)] mt-0.5 tabular-nums">
                        {formatReadableDate(appt.date, language)} · {appt.time} · {appt.location}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Expandable ASHA Direct Call, Voice Notes & Contact Details */}
      <section className="mhc-card p-5 sm:p-6 space-y-4">
        <button
          type="button"
          onClick={() => setShowContactTools((prev) => !prev)}
          aria-expanded={showContactTools}
          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                Call, Voice Message &amp; Edit ASHA Worker Details
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Direct phone call, voice note recorder, or update your assigned ASHA worker profile
              </p>
            </div>
          </div>
          {showContactTools ? (
            <ChevronUp className="w-5 h-5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-5 h-5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
          )}
        </button>

        {showContactTools && (
          <div className="pt-4 border-t border-[var(--color-border-subtle)]">
            <TalkToAshaScreen
              patientId={woman.id}
              defaultVillage={woman.village}
              asha={linkedAsha ?? ashaOptions[0] ?? null}
              doctor={linkedDoctor}
              language={language}
              visitRequests={visitRequests}
              voiceMessages={voiceMessages}
              onSaveAshaDetails={onSaveAshaDetails}
              onClearAshaDetails={onClearAshaDetails}
              onRequestVisit={onRequestVisit}
              onSendVoiceMessage={onSendVoiceMessage}
            />
          </div>
        )}
      </section>
    </div>
  );
}
