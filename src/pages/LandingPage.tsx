import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Apple,
  ArrowRight,
  Baby,
  CalendarClock,
  ClipboardCheck,
  FileText,
  Heart,
  HeartHandshake,
  HelpCircle,
  Lock,
  PhoneCall,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import heroCareImage from '@/assets/images/landing_hero_mother_care_1796665036649.jpg';
import ashaVisitImage from '@/assets/images/landing_asha_community_visit_1796665037839.jpg';
import nutritionMealImage from '@/assets/images/landing_nutrition_wellness_1796665038458.jpg';
import { useAuth } from '@/auth/AuthContext';
import { InstallAppButton } from '@/pwa/components/InstallAppButton';
import { PublicNavbar } from '@/shared/components/PublicNavbar';
import { BlurText } from '@/shared/components/react-bits/BlurText';
import { FadeContent } from '@/shared/components/react-bits/FadeContent';
import { SpotlightCard } from '@/shared/components/react-bits/SpotlightCard';
import type { MagicBentoItem } from '@/shared/components/react-bits/MagicBento';

const MagicBento = lazy(() => import('@/shared/components/react-bits/MagicBento'));

interface EditorialImageProps {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
}

const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  fallbackLabel,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[var(--color-berry-50)] via-[var(--color-neutral-100)] to-[var(--color-berry-100)] text-[var(--color-text-brand)] p-8 ${className}`}
      >
        <HeartHandshake className="w-10 h-10 opacity-75" aria-hidden="true" />
        <span className="text-sm font-semibold text-center text-[var(--color-text-secondary)]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const LandingPage: React.FC = () => {
  const { session } = useAuth();
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);

  // Smooth-scroll when arriving via /#portals, /#features, /#how-it-works, /#safety, or /#emergency
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  useEffect(() => {
    if (!helpOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHelpOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [helpOpen]);

  const portalHref = session?.role === 'asha' ? '/asha' : '/patient';
  const primaryCtaHref = session ? portalHref : '/signup';
  const primaryCtaLabel = session
    ? session.role === 'asha'
      ? 'Open ASHA Portal'
      : 'Open Pregnancy Portal'
    : 'Get Started';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/#${id}`);
    }
  };

  const featureBentoItems = useMemo<MagicBentoItem[]>(
    () => [
      {
        id: 'pregnancy-tracking',
        title: 'Pregnancy Tracking & Baby Growth',
        description:
          'Follow gestational age week by week with trimester development references, an interactive 3D baby viewer, and chronological growth notes.',
        meta: 'Week-by-week milestones · 3D reference viewer',
        icon: Baby,
        tone: 'tinted',
      },
      {
        id: 'daily-checkins',
        title: 'Daily Health Check-ins',
        description:
          'Record symptoms, hydration, sleep, iron-folate routines, and emotional state in simple multilingual check-ins ready for clinic review.',
        meta: 'English, Hindi & Kannada prompts',
        icon: ClipboardCheck,
      },
      {
        id: 'ultrasound-assistance',
        title: 'Ultrasound Report Assistance',
        description:
          'Store PDF or image scans privately and view structured term explanations and plain-language summaries to prepare questions for your doctor.',
        meta: 'Informational only — not a medical diagnosis.',
        icon: FileText,
      },
      {
        id: 'nutrition-guidance',
        title: 'Nutrition & Meal Guidance',
        description:
          'Explore trimester-aware Indian home recipes tailored to vegetarian, Jain, vegan, or eggetarian preferences, track iron and calcium foods, and check common pregnancy food-safety items.',
        meta: 'Indian meal plans · Allergy filters · Food safety checker',
        icon: Apple,
        tone: 'accent',
        span: 'wide',
        image: {
          src: nutritionMealImage,
          alt: 'Balanced Indian home-cooked maternal meal with spinach dal, whole-grain roti, fruit, almonds, and curd',
          fallbackLabel: 'Balanced prenatal nutrition',
        },
      },
      {
        id: 'mental-wellbeing',
        title: 'Wellness & Mental Wellbeing',
        description:
          'Monitor stress and mood patterns with brief screening prompts, follow calm breathwork and pain-relief guides, and practice gentle guided prenatal posture routines.',
        meta: 'Mood reflections · Gentle guided movement',
        icon: Heart,
      },
      {
        id: 'appointments',
        title: 'Appointments & Follow-ups',
        description:
          'Keep antenatal clinic consultations, lab dates, and ASHA home visits in one clear schedule with notes and synchronized follow-up reminders.',
        meta: 'Clinic & home visit calendar',
        icon: CalendarClock,
      },
      {
        id: 'emergency-sos',
        title: 'Emergency SOS Support',
        description:
          'Save trusted family and ASHA emergency contacts for quick SOS alerts, danger-sign checklists, location sharing, and direct access to national helpline numbers.',
        meta: 'Quick links for 108, 102 & 104',
        metaTabular: true,
        icon: ShieldAlert,
        tone: 'tinted',
      },
      {
        id: 'asha-management',
        title: 'ASHA Beneficiary & Visit Management',
        description:
          'Help frontline workers manage household rosters, view priority follow-ups, complete visit checklists, log escalations, and sync offline field drafts.',
        meta: 'Priority queues · Benefit & scheme tracking',
        icon: Users,
      },
    ],
    []
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] overflow-x-clip">
      <a href="#landing-main" className="nurture-skip-link">
        Skip to main content
      </a>

      {/* A. Sticky Header / Navigation */}
      <PublicNavbar />

      <main id="landing-main" className="flex-1">
        {/* B. Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-brand)] tracking-[0.02em]">
                Maternal Health &amp; Community Care &middot; India
              </p>

              <BlurText
                text="Connected Care for Every Mother."
                as="h1"
                delayMs={55}
                immediate
                className="mt-3 text-[34px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-extrabold tracking-[-0.02em] text-[var(--color-text-primary)] text-balance"
              />

              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[var(--color-text-secondary)] max-w-[54ch]">
                MaatruCare connects expectant mothers, families, and ASHA community health workers in one calm, secure platform for daily health tracking, nutrition guidance, organized ultrasound records, appointments, and emergency support.
              </p>

              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  to={primaryCtaHref}
                  className="mhc-btn-primary min-h-[48px] px-6 py-3 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="min-h-[48px] px-6 py-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-brand-subtle)] hover:border-[var(--color-berry-300)] hover:text-[var(--color-text-brand)] text-sm sm:text-base font-semibold text-[var(--color-text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Features
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-[var(--color-border-subtle)] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[var(--color-text-tertiary)]">
                <span>Private scan storage</span>
                <span aria-hidden="true">&middot;</span>
                <span>Offline-ready ASHA records</span>
                <span aria-hidden="true">&middot;</span>
                <span>Installable mobile web app</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[240px] sm:min-h-[340px] lg:min-h-[420px] rounded-[var(--radius-xl)] overflow-hidden border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] shadow-[var(--shadow-md)]">
                <EditorialImage
                  src={heroCareImage}
                  alt="Expectant Indian mother speaking warmly with her doctor during a calm prenatal consultation"
                  fallbackLabel="Calm, connected prenatal consultation"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </section>

        {/* C. Our Portals Section */}
        <section
          id="portals"
          className="scroll-mt-16 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <FadeContent className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-brand)]">
                Our Portals
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                Purpose-built spaces for mothers and ASHA workers.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Two dedicated workflows sharing one Supabase-secured account, with role selection preserved across Google and email sign-in.
              </p>
            </FadeContent>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Portal 1: Women's Healthcare Portal */}
              <SpotlightCard
                spotlightColor="rgba(144, 44, 78, 0.11)"
                className="lg:col-span-5 rounded-[var(--radius-xl)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] p-6 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-[var(--color-text-brand)] tabular-nums">
                      01 &middot; For expectant mothers &amp; families
                    </span>
                    <Baby
                      className="w-5 h-5 text-[var(--color-text-brand)] shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--color-text-primary)]">
                    Women&apos;s Healthcare Portal
                  </h3>

                  <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                    A calm daily companion through pregnancy and postpartum recovery. Record check-ins, explore baby growth references, organize ultrasound documents, follow balanced Indian meal plans, and access peer support.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm text-[var(--color-text-primary)]">
                    <li className="border-t border-[var(--color-berry-200)]/70 pt-2.5">
                      Week-by-week pregnancy &amp; 3D fetal growth viewer
                    </li>
                    <li className="border-t border-[var(--color-berry-200)]/70 pt-2.5">
                      Private ultrasound folder &amp; daily health logs
                    </li>
                    <li className="border-t border-[var(--color-berry-200)]/70 pt-2.5">
                      Maternal community forum &amp; curated essentials store
                    </li>
                  </ul>
                </div>

                <div className="mt-7 pt-2">
                  <Link
                    to={session ? '/patient' : '/login?role=patient'}
                    className="mhc-btn-primary w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <span>
                      {session ? 'Go to Pregnancy Portal' : 'Continue as Mother / Patient'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </SpotlightCard>

              {/* Portal 2: ASHA Saathi Portal */}
              <article className="lg:col-span-7 rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
                <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[var(--color-text-brand)] tabular-nums">
                        02 &middot; For community health workers
                      </span>
                      <Stethoscope
                        className="w-5 h-5 text-[var(--color-text-brand)] shrink-0"
                        aria-hidden="true"
                      />
                    </div>

                    <h3 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--color-text-primary)]">
                      ASHA Saathi Portal
                    </h3>

                    <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                      Built for Accredited Social Health Activists supporting maternal households during home visits. Prioritize high-attention follow-ups, record screenings, track government benefit milestones, and work offline in the field.
                    </p>

                    <ul className="mt-5 space-y-2.5 text-sm text-[var(--color-text-primary)]">
                      <li className="border-t border-[var(--color-border-subtle)] pt-2.5">
                        Priority queue &amp; beneficiary care timelines
                      </li>
                      <li className="border-t border-[var(--color-border-subtle)] pt-2.5">
                        Smart visit calendar, scheme tracker &amp; escalation logs
                      </li>
                      <li className="border-t border-[var(--color-border-subtle)] pt-2.5">
                        Offline draft syncing with English &amp; Kannada labels
                      </li>
                    </ul>
                  </div>

                  <div className="mt-7 pt-2">
                    <Link
                      to={session ? '/asha' : '/login?role=asha'}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-action-outline-border)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-brand-subtle)] text-sm font-semibold text-[var(--color-text-brand)] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>{session ? 'Go to ASHA Portal' : 'Continue as ASHA Worker'}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="md:col-span-6 min-h-[220px] md:min-h-full">
                  <EditorialImage
                    src={ashaVisitImage}
                    alt="Indian ASHA community health worker reviewing a prenatal care schedule with an expectant mother during a home visit"
                    fallbackLabel="ASHA community health visit"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* D. Features Section (all 8 core capabilities in a balanced 3×3 desktop / 4×2 tablet grid) */}
        <section
          id="features"
          className="scroll-mt-16 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <FadeContent className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-brand)]">
                Features
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                Practical tools built around everyday maternal care.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Eight connected modules that keep daily habits, clinic documents, appointments, and community follow-ups clear and organized.
              </p>
            </FadeContent>

            <div className="mt-8 sm:mt-10">
              <Suspense
                fallback={
                  <div
                    aria-busy="true"
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6"
                  >
                    {featureBentoItems.map((item) => (
                      <div
                        key={item.id}
                        className={`${
                          item.span === 'wide' ? 'md:col-span-2 lg:col-span-2' : ''
                        } min-h-[220px] rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6`}
                      >
                        <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)]" />
                        <p className="mt-4 text-lg font-bold text-[var(--color-text-primary)]">
                          {item.title}
                        </p>
                      </div>
                    ))}
                  </div>
                }
              >
                <MagicBento items={featureBentoItems} />
              </Suspense>
            </div>
          </div>
        </section>

        {/* E. How MaatruCare Works — 3-step visual flow */}
        <section
          id="how-it-works"
          className="scroll-mt-16 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <FadeContent className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-brand)]">
                How MaatruCare Works
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                A simple continuum from home to clinic.
              </h2>
            </FadeContent>

            <ol className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              <SpotlightCard
                as="li"
                spotlightColor="rgba(144, 44, 78, 0.07)"
                className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-6 sm:p-7"
              >
                <div>
                  <span className="text-xs font-extrabold tracking-[0.06em] text-[var(--color-text-brand)] tabular-nums">
                    STEP 01
                  </span>
                  <h3 className="mt-3 text-lg sm:text-xl font-bold text-[var(--color-text-primary)] leading-snug">
                    Mother records and tracks health information.
                  </h3>
                  <p className="mt-2.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Daily symptoms, hydration, meals, mood reflections, appointments, and private ultrasound reports stay neatly organized in one place.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard
                as="li"
                spotlightColor="rgba(144, 44, 78, 0.07)"
                className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-6 sm:p-7"
              >
                <div>
                  <span className="text-xs font-extrabold tracking-[0.06em] text-[var(--color-text-brand)] tabular-nums">
                    STEP 02
                  </span>
                  <h3 className="mt-3 text-lg sm:text-xl font-bold text-[var(--color-text-primary)] leading-snug">
                    ASHA worker supports follow-ups and care coordination.
                  </h3>
                  <p className="mt-2.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    ASHA Saathi organizes home visits, surfaces households that need attention, tracks government maternity scheme milestones, and logs escalations offline or online.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard
                as="li"
                spotlightColor="rgba(144, 44, 78, 0.07)"
                className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-6 sm:p-7"
              >
                <div>
                  <span className="text-xs font-extrabold tracking-[0.06em] text-[var(--color-text-brand)] tabular-nums">
                    STEP 03
                  </span>
                  <h3 className="mt-3 text-lg sm:text-xl font-bold text-[var(--color-text-primary)] leading-snug">
                    Healthcare professionals support further assessment and care.
                  </h3>
                  <p className="mt-2.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Organized records, measurement timelines, and noted questions help doctors and clinics focus directly on clinical evaluation and decisions.
                  </p>
                </div>
              </SpotlightCard>
            </ol>
          </div>
        </section>

        {/* F. Safety and Privacy Section */}
        <section
          id="safety"
          className="scroll-mt-16 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] py-12 sm:py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <FadeContent className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-brand)]">
                Safety &amp; Privacy
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                Built around owner-only records and clear clinical boundaries.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Here is how MaatruCare protects your account and files in practice &mdash; with straightforward safeguards and zero inflated promises.
              </p>
            </FadeContent>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
              <SpotlightCard className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
                <div>
                  <span className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center">
                    <UserCheck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                    Supabase Auth &amp; Verified Linking
                  </h3>
                  <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Sign in with Google (PKCE) or email and password through Supabase Authentication. Confirmed email addresses link cleanly to avoid duplicate profiles.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
                <div>
                  <span className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                    Private Owner-Only Scan Storage
                  </h3>
                  <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Uploaded ultrasound reports live inside a private storage bucket scoped to your authenticated account ID and accessed via short-lived signed URLs.
                  </p>
                </div>
              </SpotlightCard>

              <SpotlightCard className="rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
                <div>
                  <span className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-brand-subtle)] text-[var(--color-text-brand)] flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                    Informational, Non-Diagnostic Design
                  </h3>
                  <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    Summaries, nutrition references, and wellness prompts are strictly informational to support conversations with qualified doctors and clinicians.
                  </p>
                </div>
              </SpotlightCard>
            </div>

            {/* Emergency Helpline Band */}
            <div
              id="emergency"
              className="scroll-mt-20 rounded-[var(--radius-xl)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--color-text-brand)]">
                  <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Emergency Support &middot; India Helplines</span>
                </div>
                <p className="mt-2 text-sm sm:text-base text-[var(--color-text-primary)] leading-relaxed tabular-nums">
                  In an urgent medical emergency, always dial{' '}
                  <a
                    href="tel:108"
                    className="font-extrabold text-[var(--color-text-brand)] underline underline-offset-2"
                  >
                    108
                  </a>{' '}
                  (Emergency Ambulance),{' '}
                  <a
                    href="tel:102"
                    className="font-extrabold text-[var(--color-text-brand)] underline underline-offset-2"
                  >
                    102
                  </a>{' '}
                  (Maternal &amp; Infant Transport), or{' '}
                  <a
                    href="tel:104"
                    className="font-extrabold text-[var(--color-text-brand)] underline underline-offset-2"
                  >
                    104
                  </a>{' '}
                  (Health Helpline) directly.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:justify-end gap-2.5">
                <Link
                  to={session ? '/patient/emergency' : '/login?role=patient'}
                  className="mhc-btn-primary min-h-[44px] px-5 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>{session ? 'Open Emergency SOS' : 'Set Up SOS Contacts'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* G. Final CTA Section */}
        <section className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] py-12 sm:py-16">
          <FadeContent className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
              Start using MaatruCare on web or mobile.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] max-w-xl mx-auto leading-relaxed">
              Sign in with Google or create an account with email and password, or install MaatruCare directly to your home screen via QR code.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <Link
                to={primaryCtaHref}
                className="mhc-btn-primary min-h-[48px] px-6 py-3 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              {!session && (
                <Link
                  to="/login"
                  className="min-h-[48px] px-6 py-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] hover:bg-[var(--color-bg-surface-hover)] text-sm sm:text-base font-semibold text-[var(--color-text-primary)] inline-flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  Sign In
                </Link>
              )}
              <Link
                to="/qr"
                className="min-h-[48px] px-5 py-3 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] hover:bg-[var(--color-bg-brand-subtle)] hover:border-[var(--color-berry-300)] text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                <span>Mobile App QR</span>
              </Link>
            </div>
            <div className="mt-5 flex justify-center">
              <InstallAppButton variant="compact" />
            </div>
          </FadeContent>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[var(--color-text-primary)]"
              >
                <span className="w-8 h-8 rounded-[var(--radius-md)] bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                </span>
                <span>MaatruCare</span>
              </Link>
              <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed max-w-sm">
                Connected Care for Every Mother. Supporting expectant mothers, families, and ASHA community health workers across India.
              </p>
              <p className="mt-3 text-xs text-[var(--color-text-tertiary)] leading-relaxed max-w-sm">
                Medical notice: MaatruCare provides health tracking, care coordination, and plain-language informational summaries. It does not diagnose medical conditions or replace qualified clinical care.
              </p>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Platform</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('portals')}
                    className="hover:text-[var(--color-text-brand)] transition-colors cursor-pointer"
                  >
                    Our Portals
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('features')}
                    className="hover:text-[var(--color-text-brand)] transition-colors cursor-pointer"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('how-it-works')}
                    className="hover:text-[var(--color-text-brand)] transition-colors cursor-pointer"
                  >
                    How It Works
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('safety')}
                    className="hover:text-[var(--color-text-brand)] transition-colors cursor-pointer"
                  >
                    Safety &amp; Privacy
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Access</h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
                {session ? (
                  <li>
                    <Link
                      to={portalHref}
                      className="hover:text-[var(--color-text-brand)] transition-colors"
                    >
                      {session.role === 'asha' ? 'ASHA Portal' : 'Pregnancy Portal'}
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="hover:text-[var(--color-text-brand)] transition-colors"
                      >
                        Sign In
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/signup"
                        className="hover:text-[var(--color-text-brand)] transition-colors"
                      >
                        Create Account
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link to="/qr" className="hover:text-[var(--color-text-brand)] transition-colors">
                    Mobile App QR
                  </Link>
                </li>
                <li>
                  <Link
                    to="/install"
                    className="hover:text-[var(--color-text-brand)] transition-colors"
                  >
                    Install Guide
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                Helplines &amp; Support
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)] tabular-nums">
                <li>
                  Ambulance:{' '}
                  <a
                    href="tel:108"
                    className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-brand)]"
                  >
                    108
                  </a>{' '}
                  /{' '}
                  <a
                    href="tel:102"
                    className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-brand)]"
                  >
                    102
                  </a>
                </li>
                <li>
                  Health Helpline:{' '}
                  <a
                    href="tel:104"
                    className="font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-text-brand)]"
                  >
                    104
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-brand)] hover:text-[var(--color-text-brand-hover)] transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Help &amp; Sign-in Support</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--color-border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--color-text-tertiary)]">
            <span>&copy; {new Date().getFullYear()} MaatruCare. All rights reserved.</span>
            <span>Supabase Authentication &middot; Private owner-only ultrasound storage</span>
          </div>
        </div>
      </footer>

      {/* Support & FAQ Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
          className="fixed inset-0 z-50 bg-[var(--color-bg-overlay)] flex items-center justify-center p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[var(--radius-xl)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[var(--shadow-xl)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="help-modal-title"
                  className="text-lg font-bold text-[var(--color-text-primary)]"
                >
                  Help &amp; Support
                </h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                  Quick guidance for accessing MaatruCare on mobile and desktop.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help dialog"
                className="min-h-[40px] min-w-[40px] rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-hover)] inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[var(--color-border-subtle)] text-sm">
              <div className="py-3">
                <p className="font-bold text-[var(--color-text-primary)]">
                  Switching between Mother / Patient and ASHA Saathi portals
                </p>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-1">
                  Pick your role before signing in with Google or email. You can also switch portals anytime from the account menu inside the app.
                </p>
              </div>
              <div className="py-3">
                <p className="font-bold text-[var(--color-text-primary)]">
                  Installing MaatruCare on your phone
                </p>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-1">
                  Open{' '}
                  <Link
                    to="/qr"
                    onClick={() => setHelpOpen(false)}
                    className="font-semibold text-[var(--color-text-brand)] underline"
                  >
                    Mobile App QR
                  </Link>{' '}
                  or the{' '}
                  <Link
                    to="/install"
                    onClick={() => setHelpOpen(false)}
                    className="font-semibold text-[var(--color-text-brand)] underline"
                  >
                    Install Guide
                  </Link>{' '}
                  to scan the automatic public QR code and add MaatruCare to your home screen.
                </p>
              </div>
              <div className="py-3">
                <p className="font-bold text-[var(--color-text-primary)]">
                  Urgent medical help
                </p>
                <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-1 tabular-nums">
                  For emergencies in India, call 108 (Ambulance), 102 (Maternal Transport), or 104 (Health Helpline) immediately.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="mhc-btn-primary min-h-[40px] px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
