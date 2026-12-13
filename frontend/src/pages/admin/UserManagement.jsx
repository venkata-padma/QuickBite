import { useCallback, useEffect, useState } from "react";
import { orderService } from "../../services/orderService.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import SearchBar from "../../components/common/SearchBar.jsx";
import Pagination from "../../components/common/Pagination.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function UserManagement() {
  const { showToast } = useNotifications();
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getAdminUsers({
        role: role || undefined,
        search: search.trim() || undefined,
        page,
        limit: 15,
      });
      setUsers(data.users || []);
      setPagination(data.pagination || { page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [role, search, page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleSuspend = async (user) => {
    try {
      const updated = await orderService.toggleUserSuspension(user._id, !user.isSuspended);
      setUsers((prev) => prev.map((u) => (u._id === user._id ? updated : u)));
      showToast(
        updated.isSuspended ? "User suspended" : "User activated",
        updated.isSuspended ? "info" : "success"
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Action failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">User Management</h1>
        <p className="text-sm text-muted">Inspect accounts and suspend or activate access</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search name or email..."
        />
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="restaurant_owner">Restaurant Owner</option>
          <option value="delivery_partner">Delivery Partner</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <Loader label="Loading users..." />
      ) : (
        <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="px-5 py-3.5 font-semibold text-charcoal">{u.name}</td>
                    <td className="px-5 py-3.5 text-muted">{u.email}</td>
                    <td className="px-5 py-3.5 uppercase text-xs font-semibold text-primary">
                      {u.role.replace("_", " ")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.isSuspended
                            ? "bg-red-50 text-red-700"
                            : "bg-success/10 text-success"
                        }`}
                      >
                        {u.isSuspended ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.role !== "admin" && (
                        <Button
                          size="sm"
                          variant={u.isSuspended ? "success" : "outline"}
                          onClick={() => handleToggleSuspend(u)}
                        >
                          {u.isSuspended ? "Activate" : "Suspend"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Pagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
    </div>
  );
}
