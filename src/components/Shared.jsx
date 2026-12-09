import { useEffect } from "react";
import { X, ChevronLeft, ChevronRight, LoaderCircle, Star } from "lucide-react";

export function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action && <div className="page-title-action">{action}</div>}
    </div>
  );
}

export function Alert({ children, tone = "error", onClose }) {
  if (!children) return null;
  return <div className={`alert alert-${tone}`} role="status">{children}{onClose && <button className="icon-button alert-close" onClick={onClose} aria-label="Dismiss"><X size={16} /></button>}</div>;
}

export function Loading({ label = "Loading..." }) {
  return <div className="loading"><LoaderCircle size={21} className="spin" />{label}</div>;
}

export function EmptyState({ title, children, action }) {
  return <div className="empty-state"><div className="empty-mark">S</div><h3>{title}</h3>{children && <p className="muted">{children}</p>}{action}</div>;
}

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("modal-open");
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
        {children}
      </section>
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return <div className="pagination">
    <button className="button button-outline button-small" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /> Previous</button>
    <span>Page <strong>{page}</strong> of {pages}</span>
    <button className="button button-outline button-small" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <ChevronRight size={16} /></button>
  </div>;
}

export function StatusBadge({ status }) {
  const value = String(status || "UNKNOWN").toLowerCase();
  return <span className={`status-badge status-${value}`}>{value.replaceAll("_", " ")}</span>;
}

export function Stars({ rating = 0, size = 14 }) {
  return <span className="stars" aria-label={`${rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={size} fill={index < Math.round(rating) ? "currentColor" : "none"} />)}</span>;
}

export function formatMoney(amount, currency = "NGN") {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return `${currency} ${amount ?? "—"}`;
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(numeric);
  } catch {
    return `${currency} ${numeric.toLocaleString()}`;
  }
}

export function formatDate(value, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en", options).format(date);
}

export function ErrorMessage({ error, className = "" }) {
  if (!error) return null;
  return <div className={`inline-error ${className}`} role="alert">{error}</div>;
}
