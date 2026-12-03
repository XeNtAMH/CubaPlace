import { Link } from "react-router-dom";
import { Home } from "lucide-react";

export function EmptyState({
  icon: Icon = Home,
  title = "No hay nada por aquí",
  text,
  actionLabel,
  actionTo,
  onAction,
  children,
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-primary btn-sm">
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
      {children}
    </div>
  );
}
