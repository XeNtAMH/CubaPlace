import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, count, pageSize = 12, onChange }) {
  const totalPages = Math.max(Math.ceil((count || 0) / pageSize), 1);
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 1);
  const end = Math.min(totalPages, page + 1);
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <nav className="pagination" aria-label="Paginación">
      <button
        type="button"
        className="page-btn"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft size={17} />
      </button>
      {start > 1 && (
        <>
          <button type="button" className="page-btn" onClick={() => onChange(1)}>
            1
          </button>
          {start > 2 && <span className="page-ellipsis">…</span>}
        </>
      )}
      {pages.map((number) => (
        <button
          key={number}
          type="button"
          className={`page-btn ${number === page ? "is-active" : ""}`}
          onClick={() => onChange(number)}
          aria-current={number === page ? "page" : undefined}
        >
          {number}
        </button>
      ))}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="page-ellipsis">…</span>}
          <button
            type="button"
            className="page-btn"
            onClick={() => onChange(totalPages)}
          >
            {totalPages}
          </button>
        </>
      )}
      <button
        type="button"
        className="page-btn"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        aria-label="Página siguiente"
      >
        <ChevronRight size={17} />
      </button>
    </nav>
  );
}
