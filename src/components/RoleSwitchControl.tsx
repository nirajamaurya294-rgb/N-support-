import React from 'react';
import { ArrowLeftRight, ShieldCheck, User } from 'lucide-react';

interface RoleSwitchControlProps {
  activeRole: 'user' | 'admin';
  isVerifiedAdmin: boolean;
  compact?: boolean;
  onSelectUser: () => void;
  onSelectAdmin: () => void;
  onSwitchAccount?: () => void;
}

export const RoleSwitchControl: React.FC<RoleSwitchControlProps> = ({
  activeRole,
  isVerifiedAdmin,
  compact = false,
  onSelectUser,
  onSelectAdmin,
  onSwitchAccount,
}) => {
  if (compact) {
    return (
      <div
        role="group"
        aria-label="Switch between User ID and Admin ID"
        className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800/90 p-0.5 shrink-0"
      >
        <button
          type="button"
          onClick={onSelectUser}
          aria-pressed={activeRole === 'user'}
          aria-label="Switch to User ID"
          className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap min-h-[34px] ${
            activeRole === 'user'
              ? 'bg-white dark:bg-[#131926] text-slate-950 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User className="h-3.5 w-3.5 shrink-0" />
          <span>User</span>
        </button>
        <button
          type="button"
          onClick={onSelectAdmin}
          aria-pressed={activeRole === 'admin'}
          aria-label="Switch to Admin ID"
          className={`inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap min-h-[34px] ${
            activeRole === 'admin'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Admin</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Account ID Mode
        </span>
        {onSwitchAccount && (
          <button
            type="button"
            onClick={onSwitchAccount}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span>Switch ID</span>
          </button>
        )}
      </div>

      <div
        role="group"
        aria-label="Switch between User ID and Admin ID"
        className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1"
      >
        <button
          type="button"
          onClick={onSelectUser}
          aria-pressed={activeRole === 'user'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors min-h-[38px] whitespace-nowrap ${
            activeRole === 'user'
              ? 'bg-white dark:bg-[#1C2538] text-slate-950 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <User className="h-3.5 w-3.5 shrink-0" />
          <span>User ID</span>
        </button>
        <button
          type="button"
          onClick={onSelectAdmin}
          aria-pressed={activeRole === 'admin'}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors min-h-[38px] whitespace-nowrap ${
            activeRole === 'admin'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Admin ID</span>
        </button>
      </div>
    </div>
  );
};
