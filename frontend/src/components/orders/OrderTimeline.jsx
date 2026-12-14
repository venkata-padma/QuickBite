import OrderTrackingAnimation from "../animations/OrderTrackingAnimation.jsx";

export default function OrderTimeline({ status, statusHistory = [] }) {
  return <OrderTrackingAnimation status={status} statusHistory={statusHistory} />;
}
