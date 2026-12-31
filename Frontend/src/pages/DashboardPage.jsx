import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchMyListings, fetchOrders } from "../services/productService";
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader";
import DashboardPanel from "../components/dashboard/DashboardPanel";
import DashboardStatCard from "../components/dashboard/DashboardStatCard";
import {
  DashboardEmptyState,
  DashboardErrorState,
  DashboardLoadingState
} from "../components/dashboard/DashboardState";
import { DashboardIcon } from "../components/dashboard/DashboardNavItem";

function DashboardPage() {
  const { token, user } = useAuth();
  const isFarmer = user?.role === "FARMER";
  const isCustomer = user?.role === "CUSTOMER";
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [sellerOrders, setSellerOrders] = useState([]);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    if (!isFarmer || !token) {
      setSummaryLoading(false);
      return undefined;
    }

    let cancelled = false;
    setSummaryLoading(true);
    setSummaryError("");

    fetchMyListings(token)
      .then((result) => {
        if (!cancelled) {
          setSummary(result.summary);
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setSummaryError(loadError.message || "Unable to load your seller summary.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSummaryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isFarmer, token]);

  useEffect(() => {
    if ((!isFarmer && !isCustomer) || !token) {
      setOrdersLoading(false);
      return undefined;
    }

    let cancelled = false;
    setOrdersLoading(true);
    setOrdersError("");

    fetchOrders(token)
      .then((orders) => {
        if (!cancelled) {
          const currentUserId = String(user?._id || "");
          const currentUserOrders = orders.filter((order) => {
            const participant = isCustomer ? order.buyer : order.seller;
            const participantId =
              typeof participant === "object" && participant
                ? participant._id
                : participant;
            return Boolean(currentUserId) && String(participantId || "") === currentUserId;
          });
          if (isCustomer) {
            setCustomerOrders(currentUserOrders.slice(0, 5));
          } else {
            setSellerOrders(currentUserOrders.slice(0, 5));
          }
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setOrdersError(
            loadError.message ||
              (isCustomer
                ? "Unable to load your recent orders."
                : "Unable to load recent seller orders.")
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setOrdersLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isFarmer, isCustomer, token, user?._id]);

  if (isCustomer) {
    return (
      <div className="dashboard-page">
        <DashboardPageHeader
          eyebrow="Customer workspace"
          title={`Welcome${user?.name ? `, ${user.name}` : " back"}`}
          description="Review your marketplace orders and discover products listed by sellers."
          actions={
            <Link className="btn btn-primary" to="/marketplace">
              Browse marketplace
            </Link>
          }
        />

        <DashboardPanel
          title="Recent orders"
          description="Orders you placed in the marketplace."
          action={<Link className="dashboard-panel-link" to="/orders">View all orders</Link>}
        >
          {ordersLoading ? (
            <DashboardLoadingState message="Loading your recent orders..." />
          ) : ordersError ? (
            <DashboardErrorState message={ordersError} />
          ) : customerOrders.length === 0 ? (
            <DashboardEmptyState
              title="No orders yet"
              message="Your marketplace orders will appear here when you place one."
              action={
                <Link className="btn btn-primary" to="/marketplace">
                  Browse marketplace
                </Link>
              }
            />
          ) : (
            <div className="dashboard-order-list">
              {customerOrders.map((order) => {
                const orderDate = order.createdAt ? new Date(order.createdAt) : null;
                const orderDetails = [];
                if (order.quantity !== undefined && order.quantity !== null) {
                  orderDetails.push(`Qty ${order.quantity}`);
                }
                if (orderDate && !Number.isNaN(orderDate.getTime())) {
                  orderDetails.push(`Ordered ${orderDate.toLocaleDateString()}`);
                }
                const totalAmount = Number(order.totalAmount);
                const hasTotalAmount =
                  order.totalAmount !== undefined &&
                  order.totalAmount !== null &&
                  Number.isFinite(totalAmount);

                return (
                  <article className="dashboard-order-row" key={order._id}>
                    <div className="dashboard-order-product">
                      <strong>{order.product?.title || "Product"}</strong>
                      {orderDetails.length > 0 && (
                        <span>{orderDetails.join(" · ")}</span>
                      )}
                    </div>
                    {hasTotalAmount && (
                      <strong className="dashboard-order-total">
                        ₹{totalAmount.toLocaleString("en-IN")}
                      </strong>
                    )}
                    {order.status && (
                      <span
                        className="dashboard-order-status customer-order-status"
                        data-status={order.status}
                        aria-label={`Order status: ${order.status}`}
                      >
                        {order.status}
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </DashboardPanel>
      </div>
    );
  }

  if (!isFarmer) {
    return (
      <div className="dashboard-page">
        <DashboardPageHeader
          eyebrow="Workspace"
          title="Seller overview"
          description="Listing summaries are available to farmer accounts."
        />
        <DashboardEmptyState
          title="Seller tools are not available for this account"
          message="You can still browse the marketplace and view orders associated with your account."
          action={
            <div className="dashboard-state-actions">
              <Link className="btn btn-primary" to="/marketplace">Browse marketplace</Link>
              <Link className="btn btn-secondary" to="/orders">View orders</Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        eyebrow="Farmer workspace"
        title={`Welcome${user?.name ? `, ${user.name}` : " back"}`}
        description="Keep track of your listings and the orders placed for your products."
        actions={<Link className="btn btn-primary" to="/sell">Add a listing</Link>}
      />

      <div className="dashboard-quick-actions" aria-label="Quick actions">
        <Link className="dashboard-quick-action" to="/my-listings">
          <span className="dashboard-quick-action-icon"><DashboardIcon name="listings" /></span>
          <span><strong>View my listings</strong><small>Manage your products and availability</small></span>
          <span className="dashboard-quick-action-arrow" aria-hidden="true">→</span>
        </Link>
        <Link className="dashboard-quick-action" to="/marketplace">
          <span className="dashboard-quick-action-icon"><DashboardIcon name="marketplace" /></span>
          <span><strong>Browse marketplace</strong><small>Search products and categories</small></span>
          <span className="dashboard-quick-action-arrow" aria-hidden="true">→</span>
        </Link>
        <Link className="dashboard-quick-action" to="/orders">
          <span className="dashboard-quick-action-icon"><DashboardIcon name="orders" /></span>
          <span><strong>View orders</strong><small>Review orders linked to your account</small></span>
          <span className="dashboard-quick-action-arrow" aria-hidden="true">→</span>
        </Link>
      </div>

      <DashboardPanel
        title="Listing overview"
        description="A current summary of your product listings."
      >
        {summaryLoading ? (
          <DashboardLoadingState message="Loading your listing summary..." />
        ) : summaryError ? (
          <DashboardErrorState message={summaryError} />
        ) : summary ? (
          <>
            <div className="dashboard-stat-grid">
              <DashboardStatCard
                label="Total listings"
                value={summary.total}
                description="All of your listings"
                icon="listings"
              />
              <DashboardStatCard
                label="Available"
                value={summary.available}
                description="Active and in stock"
                icon="overview"
              />
              <DashboardStatCard
                label="Unavailable"
                value={summary.unavailable}
                description="Includes sold listings"
                icon="close"
              />
              <DashboardStatCard
                label="Sold"
                value={summary.sold}
                description="Also counted as unavailable"
                icon="orders"
              />
            </div>
            <p className="dashboard-summary-note">
              Unavailable and sold counts overlap; do not add them together.
            </p>
          </>
        ) : (
          <DashboardEmptyState
            title="No listing summary is available"
            message="Try reloading this section or visit your listings."
            action={<Link className="btn btn-secondary" to="/my-listings">View my listings</Link>}
          />
        )}
      </DashboardPanel>

      <DashboardPanel
        title="Recent seller orders"
        description="Orders placed for products you sell."
        action={<Link className="dashboard-panel-link" to="/orders">View all orders</Link>}
      >
        {ordersLoading ? (
          <DashboardLoadingState message="Loading recent orders..." />
        ) : ordersError ? (
          <DashboardErrorState message={ordersError} />
        ) : sellerOrders.length === 0 ? (
          <DashboardEmptyState
            title="No seller orders yet"
            message="Orders placed for your available listings will appear here."
            action={<Link className="btn btn-secondary" to="/my-listings">View my listings</Link>}
          />
        ) : (
          <div className="dashboard-order-list">
            {sellerOrders.map((order) => (
              <article className="dashboard-order-row" key={order._id}>
                <div className="dashboard-order-product">
                  <strong>{order.product?.title || "Product details unavailable"}</strong>
                  <span>
                    {order.buyer?.name ? `Buyer: ${order.buyer.name} · ` : ""}
                    Qty {order.quantity}
                    {order.createdAt
                      ? ` · ${new Date(order.createdAt).toLocaleDateString()}`
                      : ""}
                  </span>
                </div>
                <strong className="dashboard-order-total">
                  ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                </strong>
                <span className="dashboard-order-status">{order.status}</span>
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}

export default DashboardPage;
