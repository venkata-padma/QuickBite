import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { orderService } from "../../services/orderService.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import Loader from "../../components/common/Loader.jsx";

export default function Reports() {
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([orderService.getAdminStats(), orderService.getAdminPayments()])
      .then(([s, p]) => {
        setStats(s);
        setPayments(p);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader label="Loading revenue & payment reports..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">
          Revenue & Payment Monitoring
        </h1>
        <p className="text-sm text-muted">Commission earnings and transaction ledger</p>
      </div>

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-charcoal mb-4">
          Daily Platform Commission (INR)
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.revenueSeries || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8DDCE" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#77736C" }} />
              <YAxis tick={{ fontSize: 12, fill: "#77736C" }} />
              <Tooltip />
              <Bar dataKey="commission" fill="#397653" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-heading text-lg font-bold text-charcoal">Payment Transactions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Method</th>
                <th className="px-5 py-3">Transaction Ref</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-5 py-3.5 font-semibold text-primary">
                    {p.order?.orderNumber}
                  </td>
                  <td className="px-5 py-3.5">{p.user?.name}</td>
                  <td className="px-5 py-3.5">{p.method}</td>
                  <td className="px-5 py-3.5 text-xs text-muted">
                    {p.transactionId || p.razorpayOrderId || "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        p.status === "PAID"
                          ? "bg-success/10 text-success"
                          : p.status === "FAILED"
                            ? "bg-red-50 text-red-700"
                            : "bg-cream text-charcoal"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold">
                    {formatCurrency(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
