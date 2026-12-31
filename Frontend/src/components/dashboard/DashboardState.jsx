function DashboardLoadingState({ message = "Loading dashboard..." }) {
  return (
    <div className="dashboard-state dashboard-state-loading" role="status" aria-live="polite">
      <span className="dashboard-spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function DashboardErrorState({ title = "Unable to load this section", message }) {
  return (
    <div className="dashboard-state dashboard-state-error" role="alert">
      <strong>{title}</strong>
      <p>{message}</p>
    </div>
  );
}

function DashboardEmptyState({ title, message, action }) {
  return (
    <div className="dashboard-state dashboard-state-empty">
      <span className="dashboard-empty-mark" aria-hidden="true">✓</span>
      <strong>{title}</strong>
      <p>{message}</p>
      {action && <div className="dashboard-state-action">{action}</div>}
    </div>
  );
}

export { DashboardLoadingState, DashboardErrorState, DashboardEmptyState };
