function DashboardPanel({ title, description, action, className = "", children }) {
  return (
    <section className={`dashboard-panel ${className}`.trim()}>
      {(title || description || action) && (
        <header className="dashboard-panel-header">
          <div>
            {title && <h2>{title}</h2>}
            {description && <p>{description}</p>}
          </div>
          {action && <div className="dashboard-panel-action">{action}</div>}
        </header>
      )}
      <div className="dashboard-panel-content">{children}</div>
    </section>
  );
}

export default DashboardPanel;
