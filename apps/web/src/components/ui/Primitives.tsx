import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X, AlertTriangle } from 'lucide-react';

// --- Button ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const base =
    'btn-sheen inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#C99A36]/60 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-[#183B2B] text-[#F8F5EE] hover:bg-[#10291F] shadow-sm',
    secondary: 'bg-[#E9DDC8] text-[#10291F] hover:bg-[#dfd0b5]',
    gold: 'bg-[#C99A36] text-[#10291F] hover:bg-[#b5892b] font-semibold shadow-sm',
    outline: 'border border-[#183B2B]/25 text-[#183B2B] hover:bg-[#183B2B]/5',
    ghost: 'text-[#183B2B] hover:bg-[#E9DDC8]/50',
    danger: 'bg-red-700 text-white hover:bg-red-800',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
};

// --- Input ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => (
    <div className="w-full">
      {label && <label className="mb-1.5 block text-xs font-semibold text-[#183B2B]">{label}</label>}
      <input
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#10291F] placeholder:text-[#79563C]/60 focus:border-[#183B2B] focus:outline-none focus:ring-2 focus:ring-[#C99A36]/30 ${
          error ? 'border-red-500' : 'border-[#E9DDC8]'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
);
Input.displayName = 'Input';

// --- Select ---
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, className = '', children, ...props }, ref) => (
    <div className="w-full">
      {label && <label className="mb-1.5 block text-xs font-semibold text-[#183B2B]">{label}</label>}
      <select
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#10291F] focus:border-[#183B2B] focus:outline-none focus:ring-2 focus:ring-[#C99A36]/30 ${
          error ? 'border-red-500' : 'border-[#E9DDC8]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
);
Select.displayName = 'Select';

// --- Textarea ---
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className = '', ...props }, ref) => (
    <div className="w-full">
      {label && <label className="mb-1.5 block text-xs font-semibold text-[#183B2B]">{label}</label>}
      <textarea
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#10291F] placeholder:text-[#79563C]/60 focus:border-[#183B2B] focus:outline-none focus:ring-2 focus:ring-[#C99A36]/30 ${
          error ? 'border-red-500' : 'border-[#E9DDC8]'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
);
Textarea.displayName = 'Textarea';

// --- Card ---
export const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`rounded-2xl border border-[#E9DDC8] bg-white shadow-xs ${className}`}>{children}</div>
);

// --- Badge ---
export const Badge: React.FC<{
  variant?: 'forest' | 'gold' | 'beige' | 'success' | 'warning' | 'danger';
  className?: string;
  children: React.ReactNode;
}> = ({ variant = 'beige', className = '', children }) => {
  const styles = {
    forest: 'bg-[#183B2B] text-[#F8F5EE]',
    gold: 'bg-[#C99A36] text-[#10291F]',
    beige: 'bg-[#E9DDC8] text-[#183B2B]',
    success: 'bg-emerald-100 text-emerald-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};

// --- Modal ---
export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, maxWidth = 'max-w-lg', children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10291F]/60 p-4 backdrop-blur-xs">
      <div className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E9DDC8] bg-[#F8F5EE] p-6 shadow-2xl animate-fade-in`}>
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h3 className="font-display text-xl font-semibold text-[#183B2B]">{title}</h3>}
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#79563C] hover:bg-[#E9DDC8]/60 hover:text-[#10291F] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// --- Alert ---
export const Alert: React.FC<{
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ variant = 'info', title, children, className = '' }) => {
  const styles = {
    info: 'border-[#183B2B]/20 bg-[#E9DDC8]/40 text-[#183B2B]',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-red-200 bg-red-50 text-red-900',
  };
  const icons = {
    info: <Info className="h-5 w-5 shrink-0" />,
    success: <CheckCircle2 className="h-5 w-5 shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 shrink-0" />,
    error: <AlertCircle className="h-5 w-5 shrink-0" />,
  };
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles[variant]} ${className}`}>
      {icons[variant]}
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className="mt-0.5 leading-relaxed">{children}</div>
      </div>
    </div>
  );
};

// --- Skeleton ---
export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-lg bg-[#E9DDC8]/70 ${className}`} />
);

// --- Empty & Error States ---
export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E9DDC8] bg-white/60 px-6 py-14 text-center">
    {icon && <div className="mb-4 rounded-full bg-[#E9DDC8]/60 p-4 text-[#183B2B]">{icon}</div>}
    <h3 className="font-display text-xl font-semibold text-[#183B2B]">{title}</h3>
    {description && <p className="mt-2 max-w-md text-sm text-[#79563C]">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{ title: string; message?: string; onRetry?: () => void; retryLabel?: string }> = ({
  title,
  message,
  onRetry,
  retryLabel = 'Try Again',
}) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-12 text-center">
    <AlertCircle className="mb-3 h-10 w-10 text-red-600" />
    <h3 className="font-display text-lg font-semibold text-red-900">{title}</h3>
    {message && <p className="mt-1 max-w-md text-sm text-red-700">{message}</p>}
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
        {retryLabel}
      </Button>
    )}
  </div>
);
