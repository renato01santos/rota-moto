import type { ReactNode } from 'react';

export function AdminPageHeader({ title, description, children, eyebrow }: {
  title: string;
  description?: string;
  children?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <header className="adm-page-header">
      <div>
        {eyebrow && <p className="adm-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="adm-actions">{children}</div>}
    </header>
  );
}

export function AdminNotice({ children, variant = 'info' }: {
  children: ReactNode;
  variant?: 'error' | 'success' | 'info';
}) {
  return (
    <div className="adm-notice" data-variant={variant} role={variant === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function AdminField({ label, hint, children }: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="adm-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
