import { Link } from "react-router-dom";

export function DashHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="dash-page-head">
      <div>
        {eyebrow && <span className="dash-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="dash-page-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = "default", to }) {
  const content = (
    <>
      <span className={`stat-icon stat-icon-${tone}`}>
        <Icon size={20} />
      </span>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="stat-card stat-card-link">
        {content}
      </Link>
    );
  }
  return <div className="stat-card">{content}</div>;
}
