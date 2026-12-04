import React, { useEffect, useRef } from 'react';
import { CheckCircle2, RefreshCw, Shield } from 'lucide-react';
import type { CaptchaChallenge } from '../utils/authUtils';

interface SecurityCaptchaProps {
  challenge: CaptchaChallenge;
  value: string;
  verified: boolean;
  error?: string | null;
  onChange: (next: string) => void;
  onRefresh: () => void;
}

export const SecurityCaptcha: React.FC<SecurityCaptchaProps> = ({
  challenge,
  value,
  verified,
  error,
  onChange,
  onRefresh,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const isDark = document.documentElement.classList.contains('dark');

    // Deterministic visual seed derived from challenge code + id
    let seed = 0;
    const seedSrc = `${challenge.code}:${challenge.id}`;
    for (let i = 0; i < seedSrc.length; i += 1) {
      seed = (seed * 31 + seedSrc.charCodeAt(i)) >>> 0;
    }
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.clearRect(0, 0, width, height);

    // Subtle security pattern background
    const grad = ctx.createLinearGradient(0, 0, width, height);
    if (isDark) {
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E293B');
    } else {
      grad.addColorStop(0, '#F1F5F9');
      grad.addColorStop(1, '#E2E8F0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Diagonal security interference lines
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(nextRand() * width, nextRand() * height);
      ctx.bezierCurveTo(
        nextRand() * width,
        nextRand() * height,
        nextRand() * width,
        nextRand() * height,
        nextRand() * width,
        nextRand() * height
      );
      ctx.strokeStyle = isDark
        ? `rgba(148, 163, 184, ${0.18 + nextRand() * 0.2})`
        : `rgba(51, 65, 85, ${0.14 + nextRand() * 0.16})`;
      ctx.lineWidth = 1.2 + nextRand();
      ctx.stroke();
    }

    // Light speckling dots
    for (let i = 0; i < 36; i += 1) {
      ctx.fillStyle = isDark
        ? `rgba(96, 165, 250, ${0.22 + nextRand() * 0.25})`
        : `rgba(37, 99, 235, ${0.16 + nextRand() * 0.2})`;
      ctx.beginPath();
      ctx.arc(nextRand() * width, nextRand() * height, 1 + nextRand() * 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw distorted, clearly legible characters
    const chars = challenge.code.split('');
    const step = (width - 28) / chars.length;
    chars.forEach((ch, idx) => {
      ctx.save();
      const x = 18 + idx * step + step * 0.35 + (nextRand() - 0.5) * 4;
      const y = height * 0.64 + (nextRand() - 0.5) * 8;
      const angle = (nextRand() - 0.5) * 0.42;
      const fontSize = Math.round(22 + nextRand() * 4);

      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
  }, [challenge]);

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Shield className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>CAPTCHA Verification</span>
        </div>
        {verified ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Verified</span>
          </span>
        ) : (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Required to login</span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <canvas
          ref={canvasRef}
          width={216}
          height={54}
          aria-label="CAPTCHA security image"
          className="h-[48px] flex-1 rounded-lg border border-slate-200 dark:border-slate-700 select-none"
        />
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh CAPTCHA code"
          title="Generate new CAPTCHA"
          className="flex h-[48px] w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131926] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div>
        <label htmlFor="auth-captcha-input" className="sr-only">
          Enter CAPTCHA characters shown above
        </label>
        <input
          id="auth-captcha-input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={8}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="Type the 6-character code above"
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-white dark:bg-[#131926] px-3 py-2 text-sm font-mono tracking-[0.2em] uppercase text-slate-900 dark:text-white placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:text-slate-400 focus:outline-none focus:ring-2 min-h-[42px] ${
            error
              ? 'border-red-400 dark:border-red-700 focus:ring-red-500/30'
              : verified
                ? 'border-emerald-400 dark:border-emerald-700 focus:ring-emerald-500/30'
                : 'border-slate-200 dark:border-slate-700 focus:ring-blue-500/30'
          }`}
        />
        {error && (
          <p role="alert" className="mt-1.5 text-[11px] font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};
