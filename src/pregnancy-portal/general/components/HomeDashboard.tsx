import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Baby,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Home,
  ShoppingBag,
  Smartphone,
  SmilePlus,
  Utensils,
} from "lucide-react";
import { InstallAppButton } from "@/pwa/components/InstallAppButton";
import { OfflineSyncStatusCard } from "@/pwa/components/OfflineSyncStatusCard";
import heroMaternalImg from "@/assets/images/hero_maternal_care_1796472423937.jpg";
import maternalNutritionImg from "@/assets/images/maternal_nutrition_guide_1796474277676.jpg";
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
import { EmergencySosButton } from "@/emergency/components/EmergencySosButton";

const SLIDE_1_PORTRAIT_URL =
  "/assets/aistudio/Retrato_de_uma_mulher_gra_vida_feliz_tocando_sua_barriga___Foto_Gra_tis_19ce448a.jpeg";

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

interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  secondaryLabel: string;
  imageSrc: string;
  imageAlt: string;
  onPrimary: () => void;
  onSecondary: () => void;
}

export function HomeDashboard({
  woman,
  language,
  onNavigate,
  onOpenMealPlanning,
}: HomeDashboardProps) {
  const navigate = useNavigate();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const targets = getStageTargets(woman.pregnancyWeek, woman.stage);

  const firstName = woman.name.split(" ")[0] || woman.name;
  const stageText = targets.stageLabel[language];
  const weekLine =
    woman.stage === "postpartum"
      ? `${UI_COPY.postpartumWeek[language]} ${woman.pregnancyWeek}`
      : `${UI_COPY.weekLabel[language]} ${woman.pregnancyWeek} ${UI_COPY.of40[language]}`;

  const slides: HeroSlide[] = [
    {
      id: "maathru-welcome",
      eyebrow: "Maathru Care",
      title: `${UI_COPY.greeting[language]}, ${firstName}`,
      subtitle:
        language === "hi"
          ? "मातृ केयर में आपका स्वागत है। अपनी दैनिक जाँच, पोषण, शिशु विकास और आशा दीदी के साथ देखभाल एक ही शांत स्थान पर देखें।"
          : language === "kn"
            ? "ಮಾತೃ ಕೇರ್‌ಗೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ದೈನಂದಿನ ಪರಿಶೀಲನೆ, ಪೋಷಣೆ, ಮಗುವಿನ ಬೆಳವಣಿಗೆ ಮತ್ತು ಆಶಾ ಆರೈಕೆಯನ್ನು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ ನೋಡಿ."
            : "Every gentle milestone tracked in one calm place—daily mood and nutrition check-ins, 3D baby growth, guided yoga, and connected ASHA support.",
      ctaLabel: UI_COPY.dailyCheckInCta[language],
      secondaryLabel: "Baby tracker",
      imageSrc: SLIDE_1_PORTRAIT_URL,
      imageAlt:
        "Smiling expectant mother gently holding her baby bump beside sunlit sheer curtains",
      onPrimary: () => onNavigate("checkin"),
      onSecondary: () => onNavigate("baby_tracker"),
    },
    {
      id: "baby-growth",
      eyebrow: "Maathru Care · 3D Fetal Tracker",
      title:
        language === "hi"
          ? `सप्ताह ${woman.pregnancyWeek}: शिशु का विकास देखें`
          : language === "kn"
            ? `ವಾರ ${woman.pregnancyWeek}: ಮಗುವಿನ ಬೆಳವಣಿಗೆ ನೋಡಿ`
            : `Week ${woman.pregnancyWeek}: Explore baby's growth`,
      subtitle:
        language === "hi"
          ? "3D मॉडल और अल्ट्रासाउंड रिपोर्ट के सरल विवरण के साथ हर सप्ताह शिशु के आकार और मील के पत्थर समझें।"
          : language === "kn"
            ? "3D ಮಾದರಿ ಮತ್ತು ಅಲ್ಟ್ರಾಸೌಂಡ್ ವರದಿಯ ಸರಳ ವಿವರಣೆಯೊಂದಿಗೆ ಪ್ರತಿ ವಾರ ಮಗುವಿನ ಬೆಳವಣಿಗೆಯನ್ನು ತಿಳಿಯಿರಿ."
            : "View week-by-week fetal milestones in interactive 3D and upload ultrasound reports for plain-language clinical explanations.",
      ctaLabel: "Open Baby tracker",
      secondaryLabel: "Wellness & yoga",
      imageSrc: heroMaternalImg,
      imageAlt:
        "Expectant mother resting comfortably with supportive maternal care guidance",
      onPrimary: () => onNavigate("baby_tracker"),
      onSecondary: () => onNavigate("wellness"),
    },
    {
      id: "stage-nutrition",
      eyebrow: "Maathru Care · Stage Nutrition",
      title:
        language === "hi"
          ? `${stageText} के लिए संतुलित पोषण`
          : language === "kn"
            ? `${stageText} ಹಂತದ ಪೌಷ್ಟಿಕ ಆಹಾರ`
            : `Balanced nourishment for ${stageText}`,
      subtitle:
        language === "hi"
          ? "आयरन, कैल्शियम, प्रोटीन और पानी के दैनिक लक्ष्य पूरे करें और आसान भोजन योजना देखें।"
          : language === "kn"
            ? "ಕಬ್ಬಿಣಾಂಶ, ಕ್ಯಾಲ್ಸಿಯಂ, ಪ್ರೋಟೀನ್ ಮತ್ತು ನೀರಿನ ದೈನಂದಿನ ಗುರಿಗಳನ್ನು ಸುಲಭವಾಗಿ ಪೂರ್ಣಗೊಳಿಸಿ."
            : targets.extraCaloriesNote[language],
      ctaLabel: "Log Today's Food",
      secondaryLabel: "Meal planning",
      imageSrc: maternalNutritionImg,
      imageAlt:
        "Wholesome maternal nutrition meal with leafy greens, lentils, fruit, and dairy",
      onPrimary: () => onNavigate("nutrition"),
      onSecondary: () =>
        onOpenMealPlanning
          ? onOpenMealPlanning("today")
          : onNavigate("meal_planning"),
    },
  ];

  const currentSlide = slides[activeSlideIndex] ?? slides[0];

  const goToSlide = (idx: number) => {
    const normalized = ((idx % slides.length) + slides.length) % slides.length;
    setActiveSlideIndex(normalized);
  };

  const navBoxItems: Array<{
    id: string;
    label: string;
    caption: string;
    icon: typeof Home;
    active?: boolean;
    onClick: () => void;
  }> = [
    {
      id: "home",
      label: UI_COPY.nav.home[language],
      caption: "Overview",
      icon: Home,
      active: true,
      onClick: () => navigate("/patient"),
    },
    {
      id: "checkin",
      label: UI_COPY.nav.checkin[language],
      caption: "Mood & comfort",
      icon: SmilePlus,
      onClick: () => navigate("/patient/checkin"),
    },
    {
      id: "nutrition",
      label: UI_COPY.nav.nutrition[language],
      caption: "Food & water",
      icon: Utensils,
      onClick: () => navigate("/patient/nutrition"),
    },
    {
      id: "baby_tracker",
      label: "Baby tracker",
      caption: "3D & scans",
      icon: Baby,
      onClick: () => navigate("/patient/baby-tracker"),
    },
    {
      id: "wellness",
      label: "Wellness & yoga",
      caption: "Pose & breath",
      icon: Activity,
      onClick: () => navigate("/patient/wellness"),
    },
    {
      id: "appointments",
      label: "Appointment",
      caption: "Doctor & ASHA",
      icon: CalendarCheck2,
      onClick: () => navigate("/patient/appointments"),
    },
    {
      id: "shopping",
      label: "Shopping",
      caption: "Care store",
      icon: ShoppingBag,
      onClick: () => navigate("/patient/shopping"),
    },
  ];

  return (
    <div className="space-y-6 mhc-fade-up">
      {/* 1. Homepage Hero Carousel (Slide 1 features Maathru Care & attached maternal portrait) */}
      <section
        aria-label="Maathru Care Featured Highlights"
        className="rounded-[var(--radius-xl)] overflow-hidden border border-[var(--color-berry-200)] bg-gradient-to-br from-[var(--color-berry-50)] via-[var(--color-bg-surface)] to-[var(--color-lime-50)] shadow-[var(--shadow-sm)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Narrative & CTA Column */}
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-text-brand)]">
                <span>{currentSlide.eyebrow}</span>
                <span aria-hidden="true" className="text-[var(--color-neutral-400)]">
                  ·
                </span>
                <span className="font-semibold text-[var(--color-text-secondary)] tabular-nums">
                  {weekLine}
                </span>
                <span aria-hidden="true" className="text-[var(--color-neutral-400)]">
                  ·
                </span>
                <span className="font-semibold text-[var(--color-text-secondary)]">
                  {stageText}
                </span>
                {woman.village && (
                  <>
                    <span aria-hidden="true" className="text-[var(--color-neutral-400)]">
                      ·
                    </span>
                    <span className="font-semibold text-[var(--color-text-secondary)]">
                      {woman.village}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] lg:leading-[50px] font-extrabold tracking-tight text-[var(--color-text-primary)] max-w-xl text-balance">
                {currentSlide.title}
              </h1>

              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed max-w-xl">
                {currentSlide.subtitle}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={currentSlide.onPrimary}
                  className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={currentSlide.onSecondary}
                  className="mhc-btn-secondary min-h-[44px] px-5 py-2.5 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{currentSlide.secondaryLabel}</span>
                </button>
              </div>

              {/* Slide Controls */}
              <div className="pt-4 border-t border-[var(--color-berry-200)]/70 flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Homepage slides"
                  className="flex items-center gap-2"
                >
                  {slides.map((slide, idx) => {
                    const selected = idx === activeSlideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-label={`Slide ${idx + 1}: ${slide.eyebrow}`}
                        onClick={() => goToSlide(idx)}
                        className={`min-h-[32px] px-3 py-1 rounded-[var(--radius-sm)] text-xs font-bold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selected
                            ? "bg-[var(--color-berry-600)] text-[var(--color-text-inverse)]"
                            : "bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)]"
                        }`}
                      >
                        0{idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goToSlide(activeSlideIndex - 1)}
                    aria-label="Previous slide"
                    className="min-h-[36px] min-w-[36px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)] hover:text-[var(--color-text-brand)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(activeSlideIndex + 1)}
                    aria-label="Next slide"
                    className="min-h-[36px] min-w-[36px] rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-border-brand)] hover:text-[var(--color-text-brand)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Slide Photography Frame */}
          <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[320px] lg:min-h-[390px] bg-[var(--color-bg-surface-subtle)] overflow-hidden">
            {failedImages[currentSlide.id] ? (
              <div
                role="img"
                aria-label={currentSlide.imageAlt}
                className="w-full h-full min-h-[260px] flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--color-berry-50)] to-[var(--color-lime-100)] p-8 text-center"
              >
                <HeartHandshake
                  className="w-10 h-10 text-[var(--color-text-brand)]"
                  aria-hidden="true"
                />
                <span className="text-base font-bold text-[var(--color-text-primary)]">
                  Maathru Care
                </span>
                <span className="text-xs text-[var(--color-text-secondary)] max-w-xs">
                  {currentSlide.imageAlt}
                </span>
              </div>
            ) : (
              <img
                key={currentSlide.id}
                src={currentSlide.imageSrc}
                alt={currentSlide.imageAlt}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                }
                className="w-full h-full object-cover object-[center_18%] lg:h-full"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[var(--color-berry-50)]/55 to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Emergency SOS Quick-Access Banner */}
      <EmergencySosButton language={language} variant="banner" />

      {/* 2. Box-Shaped Navigator Bar Section (Direct access to all navigation sections below Slide 1) */}
      <section aria-labelledby="home-navigator-heading">
        <div className="bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)] p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--color-border-subtle)]">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
              <h2 id="home-navigator-heading">Maathru Care Navigator</h2>
              <span aria-hidden="true" className="text-[var(--color-neutral-400)]">
                ·
              </span>
              <span className="font-medium text-[var(--color-text-secondary)]">
                Quick access to every section
              </span>
            </div>
            <span className="text-xs font-semibold text-[var(--color-text-brand)] tabular-nums">
              7 sections
            </span>
          </div>

          <nav
            aria-label="Homepage Section Navigator Bar"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
          >
            {navBoxItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={item.active ? "page" : undefined}
                  onClick={item.onClick}
                  className={`group min-h-[76px] p-3 rounded-[var(--radius-md)] border text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer ${
                    item.active
                      ? "bg-[var(--color-bg-brand-subtle)] border-[var(--color-border-brand)] text-[var(--color-text-brand)]"
                      : "bg-[var(--color-bg-surface-subtle)] border-[var(--color-border-subtle)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-brand-subtle)] hover:border-[var(--color-berry-300)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 transition-colors ${
                        item.active
                          ? "bg-[var(--color-berry-600)] text-[var(--color-text-inverse)]"
                          : "bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-brand)] group-hover:border-[var(--color-berry-200)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        item.active
                          ? "text-[var(--color-text-brand)]"
                          : "text-[var(--color-text-tertiary)] group-hover:text-[var(--color-text-brand)]"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold whitespace-nowrap truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--color-text-secondary)] truncate">
                      {item.caption}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* 3. Mobile App Installation (PWA + QR) */}
      <section aria-labelledby="home-pwa-install-heading">
        <div className="mhc-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="home-pwa-install-heading"
                  className="text-base font-bold text-[var(--color-text-primary)]"
                >
                  Install MaatruCare on Your Phone
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
                  Scan the QR code to access MaatruCare directly from your Home Screen in Brave, Chrome, or Safari.
                </p>
              </div>
            </div>

            <InstallAppButton variant="secondary" showQrLink />
          </div>

          <OfflineSyncStatusCard compact />
        </div>
      </section>
    </div>
  );
}
