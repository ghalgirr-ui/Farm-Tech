import Card from "../common/Card";
import { DashboardIcon } from "./DashboardNavItem";

function DashboardStatCard({ label, value, description, icon }) {
  return (
    <Card className="dashboard-stat-card">
      <div className="dashboard-stat-heading">
        <span>{label}</span>
        <span className="dashboard-stat-icon">
          <DashboardIcon name={icon} />
        </span>
      </div>
      <strong className="dashboard-stat-value">{value}</strong>
      {description && <p>{description}</p>}
    </Card>
  );
}

export default DashboardStatCard;
