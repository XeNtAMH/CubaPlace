export function Spinner({ size = 18 }) {
  return (
    <span
      className="spinner"
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

export function PageLoading({ label = "Cargando..." }) {
  return (
    <div className="page-loading">
      <Spinner size={34} />
      <p>{label}</p>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="property-card skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="property-card-body">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line medium" />
      </div>
    </div>
  );
}
