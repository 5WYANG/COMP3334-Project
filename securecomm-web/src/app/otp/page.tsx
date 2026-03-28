"use client";

import Link from "next/link";
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/components/app-state";

export default function OtpPage() {
  const router = useRouter();
  const { otpChallengeActive, otpMethodLabel, verifyOtp, resendOtp, isAuthenticated } = useAppState();
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState(
    `Enter the active 6-digit code from ${otpMethodLabel.toLowerCase()}.`,
  );

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/chat");
    }
  }, [isAuthenticated, otpChallengeActive, router]);

  const code = useMemo(() => digits.join(""), [digits]);
  const helperText = otpChallengeActive
    ? status
    : "Start from login before entering an OTP code.";
  const helperClass = helperText.includes("opened") || helperText.includes("issued")
    ? "border-black bg-black text-white"
    : helperText.includes("Invalid") || helperText.includes("Start from login")
      ? "border-red-300 bg-red-50 text-red-700"
      : "border-zinc-200 bg-panel text-muted";

  function focusInput(index: number) {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  }

  function updateDigit(index: number, value: string) {
    const normalized = value.replace(/\D/g, "");
    if (!normalized) {
      setDigits((current) =>
        current.map((digit, currentIndex) => (currentIndex === index ? "" : digit)),
      );
      return;
    }

    setDigits((current) => {
      const next = [...current];
      normalized
        .slice(0, next.length - index)
        .split("")
        .forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      return next;
    });

    const nextIndex = Math.min(index + normalized.length, inputRefs.current.length - 1);
    focusInput(nextIndex);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      focusInput(index - 1);
    }
  }

  async function handleVerify() {
    setIsSubmitting(true);
    const result = await verifyOtp(code);
    setStatus(result.message);
    setIsSubmitting(false);

    if (result.ok) {
      router.push("/chat");
    }
  }

  function handleResend() {
    setDigits(["", "", "", "", "", ""]);
    setStatus(resendOtp());
  }

  return (
    <div className="page-shell flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-[480px] border border-zinc-200 bg-white p-8">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-300 bg-panel">
            <span className="text-xl font-bold">2FA</span>
          </div>
          <h2 className="text-3xl font-black tracking-tight">Verify Identity</h2>
          <p className="mt-2 text-muted">
            Complete password + OTP login before entering the secure messaging console.
          </p>
        </header>
        <div className="space-y-8">
          <div className={`border px-4 py-3 text-sm ${helperClass}`}>
            {helperText}
          </div>
          <fieldset className="flex justify-center gap-2 sm:gap-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <input
                className="h-14 w-11 border-2 border-zinc-300 text-center text-xl font-bold sm:h-16 sm:w-14"
                key={index}
                maxLength={1}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onChange={(event) => updateDigit(index, event.target.value)}
                onFocus={(event) => event.target.select()}
                placeholder="0"
                ref={(node) => {
                  inputRefs.current[index] = node;
                }}
                type="text"
                value={digits[index]}
              />
            ))}
          </fieldset>
          <div className="flex flex-col gap-3">
            <button
              className="flex h-12 w-full items-center justify-center bg-black text-base font-bold text-white disabled:opacity-40"
              disabled={!otpChallengeActive || code.length !== 6 || isSubmitting}
              onClick={handleVerify}
              type="button"
            >
              {isSubmitting ? "Verifying..." : "Verify"}
            </button>
            <button
              className="flex h-12 w-full items-center justify-center border-2 border-zinc-300 text-base font-bold"
              disabled={!otpChallengeActive}
              onClick={handleResend}
              type="button"
            >
              Resend Code
            </button>
          </div>
          <div className="border-t border-zinc-100 pt-4 text-center text-sm">
            <Link className="text-muted underline underline-offset-4" href="/login">
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
