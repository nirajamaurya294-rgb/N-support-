import React from 'react';
import { motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  onSkip: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onSkip }) => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F8F9FB] dark:bg-[#0B0F17] px-6"
      role="status"
      aria-label="Loading N SUPPORT"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center"
      >
        <BrandLogo variant="stacked" size="lg" />
        <p className="mt-5 max-w-xs text-sm text-slate-600 dark:text-slate-400">
          Share across every social platform. Open natively in one tap.
        </p>
        <div className="mt-8 h-1 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full bg-blue-600"
          />
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="mt-6 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors min-h-[44px] px-4"
        >
          Enter App
        </button>
      </motion.div>
    </motion.div>
  );
};
