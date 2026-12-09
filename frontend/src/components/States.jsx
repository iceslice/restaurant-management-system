export function Loader({ label = "Loading..." }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      {label}
    </div>
  );
}

export function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert" role="alert">
      {message}{" "}
      {onRetry && (
        <button className="btn btn-sm btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }) {
  return <div className="state">{children}</div>;
}
