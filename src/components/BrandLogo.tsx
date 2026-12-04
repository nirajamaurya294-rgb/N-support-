import React from 'react';

interface BrandLogoProps {
  variant?: 'inline' | 'stacked' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'inline',
  size = 'md',
  className = '',
}) => {
  const markSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-16 w-16',
  };

  const titleSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-3xl',
  };

  const svgMark = (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-slate-950 dark:bg-blue-600 text-white shadow-sm ${markSizes[size]}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[68%] w-[68%]"
      >
        <path
          d="M9 31V9H14.8L25.2 22.8V9H31V31H25.2L14.8 17.2V31H9Z"
          fill="currentColor"
        />
        <circle cx="31" cy="31" r="3.2" fill="#60A5FA" className="dark:fill-white" />
      </svg>
    </span>
  );

  if (variant === 'mark') {
    return <span className={`inline-flex items-center ${className}`}>{svgMark}</span>;
  }

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
        {svgMark}
        <div className="text-center leading-none">
          <div
            className={`font-display font-extrabold tracking-tight text-slate-950 dark:text-white ${titleSizes[size]}`}
          >
            N<span className="text-blue-600 dark:text-blue-400">.</span>support
          </div>
          <div className="mt-1.5 font-display text-xs font-semibold tracking-[0.22em] text-slate-500 dark:text-slate-400">
            N SUPPORT
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {svgMark}
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-slate-950 dark:text-white ${titleSizes[size]}`}
        >
          N<span className="text-blue-600 dark:text-blue-400">.</span>support
        </span>
        <span className="mt-0.5 text-[10px] font-semibold tracking-[0.16em] text-slate-500 dark:text-slate-400">
          SUPPORT
        </span>
      </div>
    </div>
  );
};
