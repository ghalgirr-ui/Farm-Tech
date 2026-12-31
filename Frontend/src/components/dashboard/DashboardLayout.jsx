function DashboardLayout({ children, theme }) {
  return (
    <div className="dashboard-shell" data-theme={theme}>
      <div className="dashboard-content">{children}</div>
    </div>
  );
}

export default DashboardLayout;
