import React from 'react';
import { Globe, Sparkles } from 'lucide-react';
import type { SocialPlatform } from '../types';

interface PlatformIconProps {
  platform: SocialPlatform;
  className?: string;
}

export const PlatformIcon: React.FC<PlatformIconProps> = ({
  platform,
  className = 'h-4 w-4',
}) => {
  switch (platform) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5.5"
            stroke="#E1306C"
            strokeWidth="2.1"
          />
          <circle cx="12" cy="12" r="4.2" stroke="#E1306C" strokeWidth="2.1" />
          <circle cx="17.4" cy="6.6" r="1.2" fill="#E1306C" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path
            d="M15.4 12.6L15.9 9.7H13.1V7.9C13.1 7.1 13.5 6.4 14.8 6.4H16.1V3.9C16.1 3.9 14.9 3.7 13.8 3.7C11.4 3.7 9.9 5.1 9.9 7.6V9.7H7.4V12.6H9.9V19.9C10.4 20 11 20 11.5 20C12.1 20 12.6 20 13.1 19.9V12.6H15.4Z"
            fill="white"
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
          <path d="M10 9.2L15.5 12L10 14.8V9.2Z" fill="white" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#25D366" />
          <path
            d="M16.4 14.5C16.2 15 15.1 15.5 14.6 15.6C14.1 15.7 13.5 15.7 12.8 15.5C12.3 15.3 11.7 15.1 10.9 14.7C8.9 13.8 7.6 11.7 7.5 11.6C7.4 11.5 6.7 10.5 6.7 9.5C6.7 8.5 7.2 8 7.4 7.8C7.6 7.6 7.9 7.5 8.1 7.5H8.6C8.8 7.5 9 7.5 9.2 7.9C9.4 8.4 9.9 9.5 10 9.6C10.1 9.8 10.1 10 10 10.2C9.8 10.4 9.7 10.6 9.5 10.8C9.4 10.9 9.2 11.1 9.4 11.4C9.6 11.7 10.2 12.7 11.1 13.5C12.2 14.4 13.1 14.7 13.4 14.9C13.7 15 13.9 15 14.1 14.8C14.3 14.5 14.8 13.9 15 13.6C15.2 13.3 15.5 13.4 15.8 13.5C16.1 13.6 17.1 14.1 17.3 14.2C17.5 14.3 17.6 14.4 17.6 14.5C17.6 14.6 17.4 15.1 16.4 14.5Z"
            fill="white"
          />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900 dark:text-white`} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900 dark:text-white`} aria-hidden="true">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
          <path
            d="M8 10V17M8 7V7.01M12 17V10M12 13C12 11.34 13.34 10 15 10C16.66 10 18 11.34 18 13V17"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'website':
      return <Globe className={`${className} text-blue-600 dark:text-blue-400`} aria-hidden="true" />;
    default:
      return <Sparkles className={`${className} text-slate-700 dark:text-slate-300`} aria-hidden="true" />;
  }
};
