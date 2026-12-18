import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

export function Button({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { className?: string }) {
  return <button className={`button ${className}`.trim()} {...props} />;
}

export function SectionMarker({ number, label }: { number: string; label: string }) {
  return (
    <div className="section-marker mono-label">
      <strong>{number}</strong>
      <span>/</span>
      <span>{label}</span>
    </div>
  );
}

export function Rule() {
  return <hr className="rule" />;
}
export function Chip({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`chip ${tone}`.trim()}>{children}</span>;
}
export function Tooltip() {
  return (
    <span
      className="tooltip"
      tabIndex={0}
      title="Tracepath compares your evidence with the listed career requirements."
    >
      How to read these estimates
    </span>
  );
}
export function Skeleton({ block = false, width }: { block?: boolean; width?: string }) {
  return (
    <div
      aria-hidden="true"
      className={block ? 'skeleton skeleton-block' : 'skeleton skeleton-line'}
      style={width ? { width } : undefined}
    />
  );
}

export function LoadingBlock({ label = 'Loading Tracepath data' }: { label?: string }) {
  return (
    <div role="status" aria-label={label}>
      <Skeleton width="32%" />
      <Skeleton width="68%" />
      <Skeleton block />
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="notice error-notice" role="alert">
      <p>{message}</p>
      {onRetry && (
        <Button className="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <h2>{title}</h2>
      <p className="muted">{children}</p>
    </div>
  );
}

export function SiteHeader() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = localStorage.getItem('tracepath.theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      /* Storage may be unavailable in private browsing. */
    }
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('tracepath.theme', theme);
    } catch {
      /* Theme still applies for this session. */
    }
  }, [theme]);
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" to="/" aria-label="Tracepath home">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span>Tracepath</span>
        </Link>
        <nav className="nav" aria-label="Main navigation">
          <NavLink className="nav-primary" to="/start">
            Start
          </NavLink>
          <NavLink to="/degree-fit">Degree fit</NavLink>
          <NavLink to="/programs">Programs</NavLink>
          <NavLink to="/method">Method</NavLink>
          <NavLink to="/me">My profile</NavLink>
        </nav>
        <button
          className="theme-toggle mono-label"
          type="button"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span className="small">Tracepath · Your degree, read as a career map.</span>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link to="/degree-fit">Degree fit</Link>
          <Link to="/method">Method</Link>
          <Link to="/design">Design system</Link>
          <Link to="/me">Privacy and profile</Link>
          <Link to="/admin">Faculty review</Link>
        </nav>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Dialog({
  label,
  children,
  trigger,
}: {
  label: string;
  children: ReactNode;
  trigger: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <span onClick={() => ref.current?.showModal()}>{trigger}</span>
      <dialog ref={ref} className="dialog" aria-label={label}>
        <button
          className="icon-button"
          type="button"
          aria-label="Close dialog"
          onClick={() => ref.current?.close()}
        >
          Close
        </button>
        {children}
      </dialog>
    </>
  );
}

export function Sheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current
      ?.querySelector<HTMLElement>(
        "button, a, input, select, textarea, [tabindex]:not([tabindex='-1'])",
      )
      ?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = [
        ...panelRef.current.querySelectorAll<HTMLElement>(
          "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
        ),
      ];
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, []);
  return (
    <>
      <button className="sheet-backdrop" onClick={onClose} aria-hidden="true" tabIndex={-1} />
      <aside
        ref={panelRef}
        className="career-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <Button className="secondary" onClick={onClose}>
          Close panel
        </Button>
        {children}
      </aside>
    </>
  );
}

export function Table({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className="table">{children}</table>
    </div>
  );
}
