import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="loading-box">Loading your account...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="dashboard-access-denied" role="alert">
        <strong>Farmer account required</strong>
        <p>Seller tools are available to farmer accounts.</p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
