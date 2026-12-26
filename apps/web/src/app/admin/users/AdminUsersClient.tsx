"use client";
import AdminError from "@/components/admin/AdminError";
import AdminLoading from "@/components/admin/AdminLoading";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import {
  AdminUser,
  AdminUserRole,
  changeAdminUserRole,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
} from "@/lib/admin-users";
import { getCurrentUser } from "@/lib/auth";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Mail,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "user" as AdminUserRole,
  });

  const currentUser = getCurrentUser();

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminUsers();
      setUsers(response.users ?? []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load users.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query) ||
        user.id?.toLowerCase().includes(query);

      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));

  const paginatedUsers = filteredUsers.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const adminCount = users.filter((user) => user.role === "admin").length;

  const regularUserCount = users.filter((user) => user.role === "user").length;

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  function openEditModal(user: AdminUser) {
    setEditingUser(user);

    setForm({
      name: user.name ?? "",
      email: user.email ?? "",
      role: user.role,
    });
  }

  function closeEditModal() {
    if (saving) return;

    setEditingUser(null);

    setForm({
      name: "",
      email: "",
      role: "user",
    });
  }

  async function handleSaveUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingUser) return;

    const name = form.name.trim();
    const email = form.email.trim();

    if (!name || !email) {
      toast.error("Name and email are required.");
      return;
    }

    try {
      setSaving(true);

      const profileChanged =
        name !== editingUser.name || email !== editingUser.email;

      const roleChanged = form.role !== editingUser.role;

      if (profileChanged) {
        await updateAdminUser(editingUser.id, {
          name,
          email,
        });
      }

      if (roleChanged) {
        await changeAdminUserRole(editingUser.id, form.role);
      }

      toast.success("User updated successfully.");

      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update user."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteUser(user: AdminUser) {
    if (user.id === currentUser?.id) {
      toast.error("You cannot delete your own admin account.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${user.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteAdminUser(user.id);

      toast.success("User deleted successfully.");

      setUsers((previous) => previous.filter((item) => item.id !== user.id));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to delete user."
      );
    }
  }

  function formatDate(date?: string) {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (loading && users.length === 0) {
    return <AdminLoading message="Loading users..." />;
  }

  if (error && users.length === 0) {
    return <AdminError message={error} onRetry={loadUsers} />;
  }

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="User Management"
        description="Manage CINPLEX accounts, update user information, and control administrator access."
      />

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Users</p>
              <p className="mt-2 text-3xl font-bold text-white">
                {users.length}
              </p>
            </div>
            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
              <Users size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Administrators</p>
              <p className="mt-2 text-3xl font-bold text-white">{adminCount}</p>
            </div>
            <div className="rounded-xl bg-purple-500/10 p-3 text-purple-400">
              <ShieldCheck size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Regular Users</p>
              <p className="mt-2 text-3xl font-bold text-white">
                {regularUserCount}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
              <UserRound size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or ID..."
            className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            className="rounded-xl border border-white/10 bg-[#171717] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
          >
            <option value="all">All Roles</option>
            <option value="admin">Administrators</option>
            <option value="user">Regular Users</option>
          </select>

          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* User table */}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-semibold text-white">Registered Accounts</h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredUsers.length} matching account
              {filteredUsers.length === 1 ? "" : "s"}
            </p>
          </div>

          {loading && (
            <Loader2 size={18} className="animate-spin text-purple-400" />
          )}
        </div>

        {error && (
          <div className="flex items-center gap-2 border-b border-red-500/20 bg-red-500/5 px-5 py-3 text-sm text-red-400">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {paginatedUsers.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Users size={36} className="mx-auto mb-3 text-gray-600" />
            <h3 className="font-medium text-white">No users found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your search or role filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">User</th>
                    <th className="px-5 py-4 font-medium">Role</th>
                    <th className="px-5 py-4 font-medium">Joined</th>
                    <th className="px-5 py-4 font-medium">Email Status</th>
                    <th className="px-5 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.06]">
                  {paginatedUsers.map((user) => {
                    const isCurrentUser = user.id === currentUser?.id;

                    return (
                      <tr
                        key={user.id}
                        className="transition hover:bg-white/[0.025]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-500/10 font-semibold text-purple-300">
                              {user.name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-sm font-medium text-white">
                                  {user.name}
                                </p>

                                {isCurrentUser && (
                                  <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-400">
                                    YOU
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                <Mail size={12} />
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                              user.role === "admin"
                                ? "bg-purple-500/10 text-purple-300"
                                : "bg-gray-500/10 text-gray-300"
                            }`}
                          >
                            {user.role === "admin" ? (
                              <ShieldCheck size={13} />
                            ) : (
                              <UserRound size={13} />
                            )}
                            {user.role === "admin" ? "Admin" : "User"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-400">
                          <span className="flex items-center gap-2">
                            <CalendarDays size={14} className="text-gray-500" />
                            {formatDate(user.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {user.emailVerified ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
                              <CheckCircle2 size={14} />
                              Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs text-amber-400">
                              <AlertCircle size={14} />
                              Unverified
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(user)}
                              title="Edit user"
                              className="rounded-lg border border-white/10 p-2 text-gray-400 transition hover:border-purple-500/40 hover:bg-purple-500/10 hover:text-purple-300"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteUser(user)}
                              disabled={isCurrentUser}
                              title={
                                isCurrentUser
                                  ? "You cannot delete your own account"
                                  : "Delete user"
                              }
                              className="rounded-lg border border-white/10 p-2 text-gray-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
              <p className="text-xs text-gray-500">
                Showing {(page - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, filteredUsers.length)} of{" "}
                {filteredUsers.length}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPage((previous) => Math.max(1, previous - 1))
                  }
                  disabled={page === 1}
                  className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-2 text-xs text-gray-400">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((previous) => Math.min(totalPages, previous + 1))
                  }
                  disabled={page === totalPages}
                  className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Edit user modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeEditModal();
            }
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">Edit User</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update account information and access role.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={form.name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      name: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Account Role
                </label>
                <select
                  value={form.role}
                  disabled={editingUser.id === currentUser?.id}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      role: event.target.value as AdminUserRole,
                    }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#202020] px-4 py-3 text-sm text-white outline-none focus:border-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="user">Regular User</option>
                  <option value="admin">Administrator</option>
                </select>

                {editingUser.id === currentUser?.id && (
                  <p className="mt-2 text-xs text-amber-400">
                    You cannot change your own administrator role.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={saving}
                  className="rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
