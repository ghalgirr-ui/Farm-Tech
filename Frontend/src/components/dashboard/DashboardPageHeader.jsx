function DashboardPageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="dashboard-page-header">
      <div>
        {eyebrow && <p className="dashboard-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="dashboard-page-description">{description}</p>}
      </div>
      {actions && <div className="dashboard-page-header-actions">{actions}</div>}
    </header>
  );
}

export default DashboardPageHeader;
