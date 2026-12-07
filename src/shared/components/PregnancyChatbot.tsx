import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  MessageCircleHeart,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { getAuthHeaders } from '@/lib/authToken';
import { useUnifiedStore } from '@/shared/store/UnifiedStoreContext';
import type { AppLanguage } from '@/shared/types/unified';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isGreeting?: boolean;
}

const QUICK_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    'My day is good — any tip for today?',
    'Feeling tired today, what helps?',
    'Healthy pregnancy snacks & hydration?',
    'Safe sleeping position & back relief?',
  ],
  hi: [
    'मेरा दिन अच्छा जा रहा है — आज के लिए कोई टिप?',
    'आज थकान महसूस हो रही है, क्या मदद करेगा?',
    'गर्भावस्था में हेल्दी स्नैक्स और पानी की सलाह?',
    'सोने की सुरक्षित मुद्रा और कमर दर्द से राहत?',
  ],
  kn: [
    'ನನ್ನ ದಿನ ಚೆನ್ನಾಗಿದೆ — ಇಂದಿಗೆ ಏನಾದರೂ ಸಲಹೆ ಇದೆಯೇ?',
    'ಇಂದು ತುಂಬಾ ಸುಸ್ತು ಅನಿಸುತ್ತಿದೆ, ಏನು ಮಾಡಬೇಕು?',
    'ಗರ್ಭಾವಸ್ಥೆಯಲ್ಲಿ ಆರೋಗ್ಯಕರ ತಿಂಡಿ ಮತ್ತು ನೀರಿನ ಸಲಹೆ?',
    'ಸುರಕ್ಷಿತ ಮಲಗುವ ಭಂಗಿ ಮತ್ತು ಬೆನ್ನು ನೋವಿಗೆ ಪರಿಹಾರ?',
  ],
};

const UI_TEXT: Record<
  AppLanguage,
  {
    launcher: string;
    title: string;
    subtitle: string;
    closeAria: string;
    resetAria: string;
    placeholder: string;
    sendAria: string;
    loading: string;
    retry: string;
    disclaimer: string;
    quickTopicsLabel: string;
  }
> = {
  en: {
    launcher: 'Care Chat',
    title: 'MaatruCare Companion',
    subtitle: 'Daily check-in & pregnancy tips',
    closeAria: 'Close care chat',
    resetAria: 'Start new conversation',
    placeholder: 'Share how your day is going or ask a pregnancy question...',
    sendAria: 'Send message',
    loading: 'Thinking of helpful tips...',
    retry: 'Retry',
    disclaimer: 'General wellness tips only — contact your doctor or ASHA for urgent symptoms.',
    quickTopicsLabel: 'Quick check-in or question:',
  },
  hi: {
    launcher: 'केयर चैट',
    title: 'MaatruCare साथी',
    subtitle: 'दैनिक हालचाल और गर्भावस्था सुझाव',
    closeAria: 'केयर चैट बंद करें',
    resetAria: 'नई बातचीत शुरू करें',
    placeholder: 'बताएं आपका दिन कैसा जा रहा है या कोई सवाल पूछें...',
    sendAria: 'संदेश भेजें',
    loading: 'मददगार सुझाव तैयार हो रहे हैं...',
    retry: 'फिर से प्रयास करें',
    disclaimer: 'केवल सामान्य देखभाल सुझाव — किसी भी गंभीर लक्षण पर डॉक्टर या आशा से संपर्क करें।',
    quickTopicsLabel: 'त्वरित हालचाल या सवाल:',
  },
  kn: {
    launcher: 'ಕೇರ್ ಚಾಟ್',
    title: 'MaatruCare ಸಂಗಾತಿ',
    subtitle: 'ದಿನದ ಯೋಗಕ್ಷೇಮ ಮತ್ತು ಗರ್ಭಧಾರಣೆ ಸಲಹೆಗಳು',
    closeAria: 'ಕೇರ್ ಚಾಟ್ ಮುಚ್ಚಿ',
    resetAria: 'ಹೊಸ ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸಿ',
    placeholder: 'ನಿಮ್ಮ ದಿನ ಹೇಗೆ ಸಾಗುತ್ತಿದೆ ಎಂದು ಹಂಚಿಕೊಳ್ಳಿ ಅಥವಾ ಪ್ರಶ್ನೆ ಕೇಳಿ...',
    sendAria: 'ಸಂದೇಶ ಕಳುಹಿಸಿ',
    loading: 'ಉಪಯುಕ್ತ ಸಲಹೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...',
    retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    disclaimer: 'ಸಾಮಾನ್ಯ ಆರೋಗ್ಯ ಸಲಹೆಗಳು ಮಾತ್ರ — ತುರ್ತು ಲಕ್ಷಣಗಳಿದ್ದರೆ ವೈದ್ಯರು ಅಥವಾ ಆಶಾ ಕಾರ್ಯಕರ್ತರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    quickTopicsLabel: 'ತ್ವರಿತ ವಿಚಾರಣೆ ಅಥವಾ ಪ್ರಶ್ನೆ:',
  },
};

function buildGreetingMessage(
  lang: AppLanguage,
  firstName: string,
  stageLabel?: string,
  week?: number,
): string {
  const namePart = firstName ? ` ${firstName}` : '';
  const stagePart =
    week && week > 0
      ? ` (Week ${week})`
      : stageLabel
        ? ` (${stageLabel})`
        : '';

  if (lang === 'hi') {
    return `नमस्ते${namePart}! आज आपका दिन कैसा जा रहा है? आपकी ऊर्जा, आराम और पानी पीने की स्थिति कैसी है? आप मुझसे गर्भावस्था से जुड़ा कोई भी सवाल पूछ सकती हैं या नीचे दिए गए विकल्पों में से एक चुनकर आज के सुझाव पा सकती हैं।`;
  }
  if (lang === 'kn') {
    return `ನಮಸ್ಕಾರ${namePart}! ಇಂದು ನಿಮ್ಮ ದಿನ ಹೇಗೆ ಸಾಗುತ್ತಿದೆ? ನಿಮ್ಮ ಶಕ್ತಿ, ವಿಶ್ರಾಂತಿ ಮತ್ತು ನೀರಿನ ಸೇವನೆ ಹೇಗಿದೆ? ಗರ್ಭಧಾರಣೆಗೆ ಸಂಬಂಧಿಸಿದ ಯಾವುದೇ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ ಅಥವಾ ಕೆಳಗಿನ ತ್ವರಿತ ಸಲಹೆಗಳಲ್ಲಿ ಒಂದನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.`;
  }
  return `Hi${namePart}! How is your day going so far? How are you feeling with your energy, rest, and hydration today${stagePart}? Ask me any pregnancy question or tap a quick check-in below for personalized tips.`;
}

export const PregnancyChatbot: React.FC = () => {
  const { session } = useAuth();
  const { state, getPatientById } = useUnifiedStore();

  const lang: AppLanguage = state.patientLang ?? 'en';
  const copy = UI_TEXT[lang];
  const quickPrompts = QUICK_PROMPTS[lang];

  const activePatient = useMemo(
    () => (session?.patientId ? getPatientById(session.patientId) : undefined),
    [session?.patientId, getPatientById],
  );

  const firstName = useMemo(() => {
    const raw = activePatient?.firstName || session?.name?.split(' ')[0] || '';
    return raw.trim();
  }, [activePatient?.firstName, session?.name]);

  const greetingText = useMemo(
    () =>
      buildGreetingMessage(
        lang,
        firstName,
        activePatient?.pregnancyStage,
        activePatient?.pregnancyWeek,
      ),
    [lang, firstName, activePatient?.pregnancyStage, activePatient?.pregnancyWeek],
  );

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-checkin',
      role: 'model',
      text: greetingText,
      isGreeting: true,
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Refresh greeting text if language or patient context loads while conversation hasn't started
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].isGreeting && prev[0].text !== greetingText) {
        return [{ ...prev[0], text: greetingText }];
      }
      return prev;
    });
  }, [greetingText]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  // Focus input when opening and allow Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const sendMessage = useCallback(
    async (rawText: string, retryExistingUserMessage = false) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      setErrorMessage(null);
      setLastFailedPrompt(null);

      // Build history excluding the synthetic greeting and (if retrying) the failed user turn
      const historyForApi = messages
        .filter((m) => !m.isGreeting)
        .map((m) => ({ role: m.role, text: m.text }));

      if (!retryExistingUserMessage) {
        const userMsg: ChatMessage = {
          id: `user-${Date.now()}`,
          role: 'user',
          text: trimmed,
        };
        setMessages((prev) => [...prev, userMsg]);
        setInputValue('');
      } else if (
        historyForApi.length > 0 &&
        historyForApi[historyForApi.length - 1].role === 'user'
      ) {
        historyForApi.pop();
      }

      setIsSending(true);
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({
            message: trimmed,
            history: historyForApi.slice(-12),
            context: {
              motherName: firstName || undefined,
              role: session?.role ?? 'patient',
              stage: activePatient?.pregnancyStage || undefined,
              pregnancyWeek: activePatient?.pregnancyWeek || undefined,
              language: lang,
            },
          }),
        });

        const rawTextBody = await res.text().catch(() => '');
        let payload: { reply?: string; error?: string } = {};
        try {
          payload = rawTextBody ? (JSON.parse(rawTextBody) as { reply?: string; error?: string }) : {};
        } catch {
          payload = {};
        }

        if (res.status === 401) {
          throw new Error(
            payload.error || 'Your session expired. Please sign in again to continue chatting.',
          );
        }

        if (!res.ok || !payload.reply) {
          throw new Error(
            payload.error || 'Unable to reach MaatruCare Companion right now.',
          );
        }

        const assistantMsg: ChatMessage = {
          id: `model-${Date.now()}`,
          role: 'model',
          text: payload.reply,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach MaatruCare Companion right now.';
        setErrorMessage(msg);
        setLastFailedPrompt(trimmed);
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      messages,
      firstName,
      session?.role,
      activePatient?.pregnancyStage,
      activePatient?.pregnancyWeek,
      lang,
    ],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleReset = () => {
    setErrorMessage(null);
    setLastFailedPrompt(null);
    setInputValue('');
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'model',
        text: greetingText,
        isGreeting: true,
      },
    ]);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <div className="fixed bottom-[76px] md:bottom-5 right-3 sm:right-5 z-30 flex flex-col items-end gap-3 pointer-events-none">
      {isOpen && (
        <section
          role="dialog"
          aria-label={copy.title}
          className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[390px] h-[min(520px,calc(100dvh-11rem))] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-3xl shadow-[var(--shadow-xl)] flex flex-col overflow-hidden mhc-fade-up"
        >
          {/* Header */}
          <div className="bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[var(--color-bg-accent)]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-tight truncate">{copy.title}</h2>
                <p className="text-xs text-white/85 leading-tight truncate">{copy.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label={copy.resetAria}
                title={copy.resetAria}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-white/90 hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={copy.closeAria}
                title={copy.closeAria}
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-white/90 hover:bg-white/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Conversation Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-[var(--color-bg-canvas)]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] rounded-br-md shadow-[var(--shadow-xs)]'
                        : 'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-subtle)] rounded-bl-md shadow-[var(--shadow-xs)]'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {!hasUserMessages && !isSending && (
              <div className="pt-1 space-y-2">
                <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                  {copy.quickTopicsLabel}
                </p>
                <div className="flex flex-col gap-1.5">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="min-h-[40px] w-full text-left px-3 py-2 rounded-xl border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] hover:bg-[var(--color-bg-brand-muted)] text-xs font-semibold text-[var(--color-text-brand)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md px-3.5 py-2.5 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-xs font-semibold text-[var(--color-text-secondary)] shadow-[var(--shadow-xs)]">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                  <span>{copy.loading}</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-[var(--color-status-danger-border)] bg-[var(--color-status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--color-status-danger-text)] flex items-center justify-between gap-2"
              >
                <span className="leading-snug">{errorMessage}</span>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt, true)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-status-danger-border)] font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[var(--color-bg-surface-hover)]"
                  >
                    {copy.retry}
                  </button>
                )}
              </div>
            )}

            <div ref={threadEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3 pt-2.5 pb-2.5 shrink-0 space-y-1.5"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={2}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(inputValue);
                  }
                }}
                placeholder={copy.placeholder}
                aria-label={copy.placeholder}
                disabled={isSending}
                maxLength={1500}
                className="mhc-input flex-1 min-h-[52px] max-h-28 resize-none px-3.5 py-2.5 text-sm leading-snug"
              />
              <button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                aria-label={copy.sendAria}
                className="mhc-btn-primary min-h-[44px] min-w-[44px] px-3 rounded-xl flex items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <SendHorizontal className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[11px] text-[var(--color-text-tertiary)] leading-tight px-0.5">
              {copy.disclaimer}
            </p>
          </form>
        </section>
      )}

      {/* Persistent Bottom-Right Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? copy.closeAria : `${copy.title} — ${copy.launcher}`}
        className="pointer-events-auto min-h-[48px] min-w-[48px] px-3.5 sm:px-4 rounded-2xl bg-[var(--color-action-primary-bg)] hover:bg-[var(--color-action-primary-bg-hover)] text-[var(--color-text-inverse)] shadow-[var(--shadow-lg)] border border-white/15 inline-flex items-center justify-center gap-2 font-bold text-sm whitespace-nowrap transition-transform active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <X className="w-5 h-5 shrink-0" aria-hidden="true" />
        ) : (
          <MessageCircleHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{copy.launcher}</span>
      </button>
    </div>
  );
};
