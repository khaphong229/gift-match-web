'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowRightIcon, ChevronDownIcon, GigiMark } from '@/components/icons';
import { Link, useRouter } from '@/libs/I18nNavigation';

// Clock icon for the OTP resend timer pill
const ClockIcon = (props: { size?: number; className?: string }) => {
  const size = props.size ?? 16;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${props.className ?? ''}`}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
};

// Google icon
const GoogleIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="shrink-0"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 12h8" />
  </svg>
);

// Facebook icon
const FacebookIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="shrink-0"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

// Format seconds to mm:ss
const formatTime = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};

// Unified GiftMatch Auth screen matching Auth-Login-cds9.html and Auth-OTP-lg14.html.
export const GiftMatchAuthCard = (props: { initialMode?: 'sign-in' | 'sign-up' }) => {
  const t = useTranslations('AuthPage');
  const router = useRouter();
  const isSignUp = props.initialMode === 'sign-up';

  // Steps: 'login' (Step 1) | 'otp' (Step 2)
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [identifier, setIdentifier] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // OTP State
  const [otpDigits, setOtpDigits] = useState<[string, string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    '',
    '',
  ]);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [countdown, setCountdown] = useState(42);
  const [timerActive, setTimerActive] = useState(false);

  // Ref array for 6 OTP input boxes
  const digit0Ref = useRef<HTMLInputElement>(null);
  const digit1Ref = useRef<HTMLInputElement>(null);
  const digit2Ref = useRef<HTMLInputElement>(null);
  const digit3Ref = useRef<HTMLInputElement>(null);
  const digit4Ref = useRef<HTMLInputElement>(null);
  const digit5Ref = useRef<HTMLInputElement>(null);

  const digitRefs = [digit0Ref, digit1Ref, digit2Ref, digit3Ref, digit4Ref, digit5Ref];

  // Format phone or email for OTP subtitle
  const formattedPhone = (() => {
    const raw = identifier.trim();
    if (/^\d+$/u.test(raw) && raw.length === 10) {
      return `${raw.slice(0, 4)} ••• ${raw.slice(7)}`;
    }
    return raw || '0912 ••• 678';
  })();

  // Handle countdown interval
  if (timerActive && countdown > 0) {
    setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);
  } else if (timerActive && countdown === 0) {
    setTimerActive(false);
  }

  // Submit login (Step 1)
  const handleLoginSubmit = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
    }
    const val = identifier.trim();
    if (!val) {
      setLoginError(t('error_invalid_input'));
      return;
    }

    // If pure digits, check 10-digit rule from Auth-Login-Error-c4h1.html
    const isDigits = /^\d+$/u.test(val);
    if (isDigits && val.length !== 10) {
      setLoginError(t('error_phone_length'));
      return;
    }

    // Passed validation
    setLoginError(null);
    setStep('otp');
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError(null);
    setCountdown(42);
    setTimerActive(true);

    // Auto-focus first digit
    setTimeout(() => {
      digit0Ref.current?.focus();
    }, 100);
  };

  // Social Login handler
  const handleSocialLogin = (_provider: 'google' | 'facebook') => {
    // Direct sign in redirect or demo activation
    router.push('/');
  };

  // Handle change in OTP digit box
  const handleDigitChange = (index: number, val: string) => {
    const cleaned = val.replaceAll(/\D/gu, '');
    if (!cleaned) {
      const nextDigits = [...otpDigits] as [string, string, string, string, string, string];
      nextDigits[index] = '';
      setOtpDigits(nextDigits);
      return;
    }

    // If user pasted multi-digit text
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6);
      const nextDigits = [...otpDigits] as [string, string, string, string, string, string];
      for (let i = 0; i < chars.length && i < 6; i += 1) {
        nextDigits[i] = chars.charAt(i);
      }
      setOtpDigits(nextDigits);
      const targetFocus = Math.min(chars.length, 5);
      digitRefs[targetFocus]?.current?.focus();
      return;
    }

    // Single digit input
    const nextDigits = [...otpDigits] as [string, string, string, string, string, string];
    nextDigits[index] = cleaned;
    setOtpDigits(nextDigits);
    setOtpError(null);

    // Auto focus next input
    if (index < 5) {
      digitRefs[index + 1]?.current?.focus();
    }
  };

  // Handle backspace navigation in OTP
  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      digitRefs[index - 1]?.current?.focus();
    }
  };

  // Confirm OTP
  const handleConfirmOtp = () => {
    const code = otpDigits.join('');
    if (code.length < 6) {
      setOtpError(t('otp_error_msg', { attempts: attemptsLeft }));
      return;
    }

    // Showcase Auth-OTP-Error-yox6.html behavior if code is 000000
    if (code === '000000') {
      const nextAttempts = Math.max(0, attemptsLeft - 1);
      setAttemptsLeft(nextAttempts);
      setOtpError(t('otp_error_msg', { attempts: nextAttempts }));
      return;
    }

    // Success -> redirect to home / app
    router.push('/');
  };

  // Resend OTP
  const handleResend = () => {
    setCountdown(45);
    setTimerActive(true);
    setOtpError(null);
    setOtpDigits(['', '', '', '', '', '']);
    digit0Ref.current?.focus();
  };

  // Back to phone/email input
  const handleBackToLogin = () => {
    setStep('login');
    setOtpError(null);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
      {/* Background SVG with festive clouds and confetti */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-[url('/assets/auth-bg.svg')] bg-cover bg-top opacity-40"
      />

      {/* Top Header with GiftMatch Logo */}
      <header className="relative z-10 flex w-full max-w-[1440px] items-center justify-between px-6 py-6 sm:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#1c1f26] no-underline transition-opacity hover:opacity-90"
        >
          <GigiMark size={40} />
          <span>
            Gift<span className="text-[#0b6b5d]">Match</span>
          </span>
        </Link>
        <Link
          href="/"
          className="rounded-full border border-[#dad6ce] bg-white px-4 py-2 text-xs font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#efece6] sm:text-sm"
        >
          {t('home_back_label')}
        </Link>
      </header>

      {/* Main Centered Auth Container */}
      <main className="relative z-10 flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        {step === 'login' ? (
          /* ======================================================== */
          /* STEP 1: PHONE / EMAIL / SOCIAL LOGIN                     */
          /* ======================================================== */
          <div className="relative flex w-full flex-col items-center gap-6 sm:gap-7">
            {/* Header Title with Floating Badges */}
            <div className="relative flex flex-col items-center gap-2.5 text-center">
              {/* Left Badge: Xin chào! */}
              <div
                aria-hidden="true"
                className="absolute -top-1.5 -left-32 hidden rounded-[22px_22px_22px_6px] border border-[#dad6ce] bg-[#f2b544] px-4.5 py-2.5 text-lg leading-6 font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block"
              >
                {t('badge_welcome')}
              </div>

              {/* Right Badge: Happy birthday! */}
              <div
                aria-hidden="true"
                className="absolute -top-1.5 -right-36 hidden rounded-[22px_22px_6px_22px] border border-[#dad6ce] bg-[#4f5bd5] px-4.5 py-2.5 text-lg leading-6 font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block"
              >
                {t('badge_birthday')}
              </div>

              {/* Eyebrow */}
              <div className="text-xs font-bold tracking-[0.1em] text-[#0b6b5d] uppercase">
                {isSignUp ? t('login_eyebrow') : t('login_eyebrow')}
              </div>

              {/* Headline */}
              <h1 className="text-3xl font-bold tracking-tight text-[#1c1f26] sm:text-5xl sm:leading-tight">
                {t('login_title_prefix')}
                <br className="hidden sm:inline" />
                <span className="rounded-lg bg-[#cfe8d8] px-2 py-0.5 text-[#1c1f26]">
                  {t('login_title_highlight')}
                </span>
              </h1>

              {/* Subtitle */}
              <p className="max-w-[560px] text-sm font-semibold text-[#5b6170] sm:text-base">
                {t('login_subtitle')}
              </p>
            </div>

            {/* Login Card */}
            <div className="flex w-full max-w-[520px] flex-col gap-3.5 rounded-[32px] border border-[#dad6ce] bg-white p-6 shadow-[0_12px_32px_rgba(28,31,38,0.1)] sm:p-7">
              {/* Social Login Buttons */}
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleSocialLogin('google');
                  }}
                  className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#dad6ce] bg-white text-base font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#F7F5F0]"
                >
                  <GoogleIcon />
                  <span>{t('btn_continue_google')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleSocialLogin('facebook');
                  }}
                  className="flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-[#dad6ce] bg-white text-base font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#F7F5F0]"
                >
                  <FacebookIcon />
                  <span>{t('btn_continue_facebook')}</span>
                </button>
              </div>

              {/* Input Phone / Email Form */}
              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-2 pt-1">
                <div
                  className={`flex h-[60px] items-center gap-2 rounded-full border-[2.5px] bg-white px-2 transition-all ${
                    loginError
                      ? 'border-[#c2321f] ring-4 ring-[#fce8e2]'
                      : 'border-[#8c919c] focus-within:border-[#0e7c6b]'
                  }`}
                >
                  <button
                    type="button"
                    aria-label={t('country_code_aria')}
                    className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full border-0 bg-[#efece6] px-3 text-sm font-bold text-[#1c1f26]"
                  >
                    <span>{t('country_code')}</span>
                    <ChevronDownIcon size={14} />
                  </button>

                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (loginError) {
                        setLoginError(null);
                      }
                    }}
                    placeholder={t('input_placeholder')}
                    className="min-w-0 flex-1 border-0 bg-transparent text-base font-semibold text-[#1c1f26] placeholder-[#8c919c] outline-none"
                  />

                  <button
                    type="submit"
                    disabled={!identifier.trim()}
                    className={`inline-flex h-[46px] shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold whitespace-nowrap transition-colors sm:px-6 ${
                      identifier.trim()
                        ? 'cursor-pointer bg-[#0e7c6b] text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] hover:bg-[#0b6b5d]'
                        : 'cursor-not-allowed border-2 border-[#e2ded6] bg-[#efece6] text-[#5b6170]'
                    }`}
                  >
                    <span>{t('btn_get_code')}</span>
                    <ArrowRightIcon size={16} />
                  </button>
                </div>

                {/* Validation Error Alert */}
                {loginError && (
                  <div
                    role="alert"
                    className="flex items-center gap-1.5 pt-1 pl-4 text-[13px] font-bold text-[#c2321f]"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 8v5M12 16h.01" />
                    </svg>
                    <span>{loginError}</span>
                  </div>
                )}
              </form>

              {/* Policy & Terms Notice */}
              <div className="rounded-2xl bg-[#efece6] p-3.5">
                <ul className="m-0 list-disc space-y-1 pl-4.5 text-[13px] leading-5 font-semibold text-[#1c1f26]">
                  <li>{t('term_sms')}</li>
                  <li>
                    {t.rich('term_policy', {
                      terms: (chunks) => (
                        <Link href="/" className="font-bold text-[#0b6b5d] underline">
                          {chunks}
                        </Link>
                      ),
                      privacy: (chunks) => (
                        <Link href="/" className="font-bold text-[#0b6b5d] underline">
                          {chunks}
                        </Link>
                      ),
                    })}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          /* ======================================================== */
          /* STEP 2: 6-DIGIT OTP VERIFICATION                         */
          /* ======================================================== */
          <div className="relative flex w-full flex-col items-center gap-6 sm:gap-7">
            {/* Header Title */}
            <div className="relative flex flex-col items-center gap-2.5 text-center">
              <div className="text-xs font-bold tracking-[0.1em] text-[#0b6b5d] uppercase">
                {t('otp_eyebrow')}
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#1c1f26] sm:text-5xl sm:leading-tight">
                {t('otp_title')}
              </h1>
              <div className="max-w-[560px] text-sm font-semibold text-[#5b6170] sm:text-base">
                {t.rich('otp_subtitle', {
                  phone: formattedPhone,
                  phoneWrapper: (chunks) => <b className="text-[#1c1f26]">{chunks}</b>,
                })}
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="ml-1 cursor-pointer font-bold text-[#0b6b5d] underline hover:text-[#1c1f26]"
                >
                  {t('otp_change_phone')}
                </button>
              </div>
            </div>

            {/* OTP Card */}
            <div className="flex w-full max-w-[560px] flex-col gap-3.5 rounded-[32px] border border-[#dad6ce] bg-white p-6 shadow-[0_12px_32px_rgba(28,31,38,0.1)] sm:p-7">
              {/* 6 Digit Input Boxes */}
              <div className="flex justify-center gap-2 sm:gap-2.5">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={`otp-digit-${idx}`}
                    ref={digitRefs[idx]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => {
                      handleDigitChange(idx, e.target.value);
                    }}
                    onKeyDown={(e) => {
                      handleDigitKeyDown(idx, e);
                    }}
                    className={`h-14 w-11 rounded-xl text-center text-2xl font-bold text-[#1c1f26] transition-all outline-none sm:h-[76px] sm:w-[68px] sm:rounded-[20px] sm:text-[34px] ${
                      otpError
                        ? 'border-[2.5px] border-[#c2321f] bg-white ring-3 ring-[#fce8e2]'
                        : 'border border-[#dad6ce] bg-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] focus:border-[#0e7c6b] focus:ring-3 focus:ring-[#8fd3c7]'
                    }`}
                  />
                ))}
              </div>

              {/* Countdown / Error Info Row */}
              <div className="flex items-center justify-center pt-1">
                {otpError ? (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-center text-sm font-bold text-[#c2321f]">
                    <span>{otpError}</span>
                    {countdown === 0 && (
                      <button
                        type="button"
                        onClick={handleResend}
                        className="cursor-pointer font-bold text-[#0b6b5d] underline"
                      >
                        {t('otp_resend_btn')}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#dad6ce] bg-white px-3.5 py-2 text-sm font-bold text-[#1c1f26]">
                    <ClockIcon />
                    {countdown > 0 ? (
                      <span>{t('otp_resend_countdown', { time: formatTime(countdown) })}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResend}
                        className="cursor-pointer text-[#0b6b5d] underline"
                      >
                        {t('otp_resend_btn')}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Confirm Button */}
              <button
                type="button"
                onClick={handleConfirmOtp}
                className="flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#dad6ce] bg-[#0e7c6b] text-lg font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#0b6b5d]"
              >
                <span>{t('btn_confirm')}</span>
                <ArrowRightIcon size={16} />
              </button>

              {/* Help Callout */}
              <div className="rounded-2xl bg-[#efece6] p-3.5">
                <ul className="m-0 list-disc space-y-1 pl-4.5 text-[13px] leading-5 font-semibold text-[#1c1f26]">
                  <li>{t('otp_help_sms')}</li>
                  <li>{t('otp_help_attempts')}</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* GiGi Mascot (Bottom Left on Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-6 hidden transition-transform duration-500 hover:scale-105 xl:block 2xl:bottom-8 2xl:left-12"
        >
          <Image
            src={step === 'login' ? '/assets/gigi-default.svg' : '/assets/gigi-reminder.svg'}
            alt="GiGi"
            width={220}
            height={220}
            className="h-[180px] w-[180px] 2xl:h-[220px] 2xl:w-[220px]"
          />
        </div>
      </main>

      {/* Footer spacer */}
      <footer className="relative z-10 py-4 text-center text-xs font-semibold text-[#8c919c]">
        © GiftMatch · Trợ lý gợi ý quà thông minh
      </footer>
    </div>
  );
};
