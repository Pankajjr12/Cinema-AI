"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleUserRound,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { apiFetch } from "@/lib/api";
import { clearAuth, getAccessToken, getCurrentUser, logout } from "@/lib/auth";

interface ProfileUser {
  id: string;
  email: string;
  name: string;
  role: string;
  emailVerified: boolean;
  createdAt: string;
}

interface ProfileResponse {
  success: boolean;
  user: ProfileUser;
}

interface MessageResponse {
  success: boolean;
  message: string;
}

function formatDate(date: string): string {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U"
  );
}

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [name, setName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadProfile = useCallback(async () => {
    const token = getAccessToken();
    const currentUser = getCurrentUser();

    if (!token || !currentUser) {
      router.replace("/login?redirect=/profile");
      return;
    }

    if (currentUser.role !== "user") {
      router.replace(currentUser.role === "admin" ? "/admin" : "/");
      return;
    }

    setLoading(true);
    setPageError("");

    try {
      const response = await apiFetch<ProfileResponse>("/users/profile");

      if (!response.success || !response.user) {
        throw new Error("Unable to load your profile.");
      }

      if (response.user.role !== "user") {
        router.replace("/admin");
        return;
      }

      setUser(response.user);
      setName(response.user.name);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while loading your profile.";

      if (message.toLowerCase().includes("session has expired")) {
        router.replace("/login");
        return;
      }

      setPageError(message);

      toast.error("Unable to load your profile", {
        description: message,
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleUpdateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.warning("Name required", {
        description: "Please enter your name.",
      });
      return;
    }

    if (trimmedName.length > 100) {
      toast.warning("Name too long", {
        description: "Name cannot exceed 100 characters.",
      });
      return;
    }

    if (trimmedName === user?.name) {
      toast.info("No changes detected", {
        description: "Your profile is already up to date.",
      });
      return;
    }

    setSavingProfile(true);

    try {
      const response = await apiFetch<ProfileResponse>("/users/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      if (!response.success || !response.user) {
        throw new Error("Unable to update your profile.");
      }

      setUser(response.user);
      setName(response.user.name);

      toast.success("Profile updated successfully", {
        description: "Your personal information has been saved.",
      });
    } catch (error) {
      toast.error("Profile update failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to update your profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.warning("Missing password fields", {
        description: "Please complete all password fields.",
      });
      return;
    }

    if (newPassword.length < 12 || newPassword.length > 128) {
      toast.warning("Invalid password length", {
        description: "Your new password must contain 12–128 characters.",
      });
      return;
    }

    const strongPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

    if (!strongPassword.test(newPassword)) {
      toast.warning("Password is not strong enough", {
        description:
          "Use uppercase, lowercase, a number, and a special character.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.warning("Passwords do not match", {
        description: "Please make sure both new passwords are identical.",
      });
      return;
    }

    if (currentPassword === newPassword) {
      toast.warning("Choose a different password", {
        description:
          "Your new password must be different from your current password.",
      });
      return;
    }

    setChangingPassword(true);

    try {
      await apiFetch<MessageResponse>("/users/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      toast.success("Password changed successfully", {
        description: "Please sign in again using your new password.",
        duration: 5000,
      });

      // The backend revokes existing refresh tokens after a password change.
      clearAuth();
      router.replace("/login?passwordChanged=true");
    } catch (error) {
      toast.error("Password change failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to change your password.",
      });
    } finally {
      setChangingPassword(false);
    }
  }

  async function performDeleteAccount() {
    setDeletingAccount(true);

    try {
      await apiFetch<MessageResponse>("/users/account", {
        method: "DELETE",
        body: JSON.stringify({
          password: deletePassword,
        }),
      });

      clearAuth();

      toast.success("Account deleted successfully", {
        description: "Your CINPLEX account has been deleted.",
      });

      router.replace("/login?accountDeleted=true");
    } catch (error) {
      toast.error("Account deletion failed", {
        description:
          error instanceof Error
            ? error.message
            : "Unable to delete your account.",
      });
    } finally {
      setDeletingAccount(false);
    }
  }

  function handleDeleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!deletePassword) {
      toast.warning("Password required", {
        description: "Enter your password to continue.",
      });
      return;
    }

    if (deletingAccount) return;

    toast("Permanently delete your account?", {
      description:
        "This action cannot be undone. Your account and associated data will be deleted.",
      duration: 10000,
      action: {
        label: "Delete account",
        onClick: () => {
          void performDeleteAccount();
        },
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
    });
  }

  async function handleLogout() {
    try {
      await logout();

      toast.success("Signed out successfully", {
        description: "You have safely signed out of CINPLEX.",
      });
    } catch (error) {
      toast.error("Sign out failed", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong while signing out.",
      });
    } finally {
      router.replace("/login");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111116] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-500/70 focus:ring-2 focus:ring-violet-500/10";

  const labelClass = "mb-2 block text-sm font-medium text-zinc-300";

  return (
    <main className="min-h-screen overflow-hidden bg-[#08080c] text-white">
      <Navbar
        search={search}
        searchOpen={searchOpen}
        onSearchChange={setSearch}
        onToggleSearch={() => setSearchOpen((value) => !value)}
      />

      <section className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-violet-700/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-40 top-96 h-80 w-80 rounded-full bg-fuchsia-700/10 blur-[120px]" />

        <div className="relative">
          <div className="mb-9">
            <button
              type="button"
              onClick={() => router.push("/movies")}
              className="mb-6 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to movies
            </button>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300">
                  <CircleUserRound size={14} />
                  ACCOUNT CENTER
                </div>

                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  My Profile
                </h1>

                <p className="mt-2 text-sm text-zinc-500 sm:text-base">
                  Manage your personal information and account security.
                </p>
              </div>

              {!loading && user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300"
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              )}
            </div>
          </div>

          {loading && (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-white/[0.07] bg-[#101015]">
              <Loader2 size={32} className="animate-spin text-violet-400" />
              <p className="mt-4 text-sm text-zinc-500">
                Loading your profile...
              </p>
            </div>
          )}

          {!loading && pageError && (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-6">
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={21}
                  className="mt-0.5 shrink-0 text-red-400"
                />

                <div className="flex-1">
                  <h2 className="font-semibold text-red-300">
                    Unable to load profile
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">{pageError}</p>

                  <button
                    type="button"
                    onClick={() => void loadProfile()}
                    className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/20"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && !pageError && user && (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[0.85fr_1.5fr]">
              <div className="space-y-6">
                <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#111116]">
                  <div className="h-28 bg-gradient-to-r from-violet-800/70 via-purple-700/50 to-fuchsia-700/40" />

                  <div className="px-6 pb-6">
                    <div className="-mt-12 flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-[#111116] bg-gradient-to-br from-violet-500 to-fuchsia-600 text-3xl font-bold shadow-xl shadow-violet-950/40">
                      {getInitials(user.name)}
                    </div>

                    <div className="mt-4">
                      <h2 className="break-words text-2xl font-bold">
                        {user.name}
                      </h2>

                      <p className="mt-1 break-all text-sm text-zinc-500">
                        {user.email}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold capitalize text-violet-300">
                        <ShieldCheck size={13} />
                        {user.role}
                      </span>

                      {user.emailVerified ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 size={13} />
                          Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                          <ShieldAlert size={13} />
                          Unverified
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-white/[0.08] bg-[#111116] p-5 sm:p-6">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                      <ShieldCheck size={19} />
                    </div>

                    <div>
                      <h3 className="font-semibold">Account information</h3>
                      <p className="text-xs text-zinc-500">
                        Your CINPLEX account details
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <Mail size={17} className="shrink-0 text-zinc-500" />
                        <span className="text-sm text-zinc-400">Email</span>
                      </div>

                      <span className="max-w-[60%] break-all text-right text-sm text-zinc-200">
                        {user.email}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
                      <div className="flex items-center gap-3">
                        <UserRound size={17} className="text-zinc-500" />
                        <span className="text-sm text-zinc-400">
                          Account type
                        </span>
                      </div>

                      <span className="text-sm capitalize text-zinc-200">
                        {user.role}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CalendarDays size={17} className="text-zinc-500" />
                        <span className="text-sm text-zinc-400">
                          Member since
                        </span>
                      </div>

                      <span className="text-right text-sm text-zinc-200">
                        {formatDate(user.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-white/[0.08] bg-[#111116] p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-300">
                      <LockKeyhole size={19} />
                    </div>

                    <div>
                      <h3 className="font-semibold">Account security</h3>
                      <p className="text-xs text-zinc-500">
                        Keep your account protected
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-xl bg-white/[0.03] p-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={17} className="text-emerald-400" />
                      <span className="text-sm text-zinc-300">
                        Password protected
                      </span>
                    </div>

                    <span className="text-xs font-medium text-emerald-400">
                      Active
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-zinc-500">
                    Use a strong, unique password and never share your login
                    credentials.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <section
                  id="edit-profile"
                  className="rounded-3xl border border-white/[0.08] bg-[#111116] p-5 sm:p-7"
                >
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                      <UserRound size={20} />
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold">
                        Personal information
                      </h2>
                      <p className="text-sm text-zinc-500">
                        Update your profile details.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-5">
                    <div>
                      <label htmlFor="profile-name" className={labelClass}>
                        Full name
                      </label>

                      <input
                        id="profile-name"
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        maxLength={100}
                        placeholder="Enter your full name"
                        className={inputClass}
                        required
                      />

                      <p className="mt-2 text-right text-xs text-zinc-600">
                        {name.length}/100 characters
                      </p>
                    </div>

                    <div>
                      <label htmlFor="profile-email" className={labelClass}>
                        Email address
                      </label>

                      <input
                        id="profile-email"
                        type="email"
                        value={user.email}
                        readOnly
                        className={`${inputClass} cursor-not-allowed text-zinc-500`}
                      />

                      <p className="mt-2 text-xs text-zinc-600">
                        Your email address cannot be changed here.
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {savingProfile ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Save size={17} />
                        )}
                        {savingProfile ? "Saving..." : "Save changes"}
                      </button>
                    </div>
                  </form>
                </section>

                <section
                  id="change-password"
                  className="rounded-3xl border border-white/[0.08] bg-[#111116] p-5 sm:p-7"
                >
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-300">
                      <KeyRound size={20} />
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold">Change password</h2>
                      <p className="text-sm text-zinc-500">
                        Update your account password.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleChangePassword} className="space-y-5">
                    <div>
                      <label htmlFor="current-password" className={labelClass}>
                        Current password
                      </label>

                      <div className="relative">
                        <input
                          id="current-password"
                          type={showCurrentPassword ? "text" : "password"}
                          value={currentPassword}
                          onChange={(event) =>
                            setCurrentPassword(event.target.value)
                          }
                          maxLength={128}
                          autoComplete="current-password"
                          placeholder="Enter current password"
                          className={`${inputClass} pr-12`}
                          required
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword((value) => !value)
                          }
                          aria-label={
                            showCurrentPassword
                              ? "Hide current password"
                              : "Show current password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                        >
                          {showCurrentPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="new-password" className={labelClass}>
                        New password
                      </label>

                      <div className="relative">
                        <input
                          id="new-password"
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(event) =>
                            setNewPassword(event.target.value)
                          }
                          minLength={12}
                          maxLength={128}
                          autoComplete="new-password"
                          placeholder="Enter new password"
                          className={`${inputClass} pr-12`}
                          required
                        />

                        <button
                          type="button"
                          onClick={() => setShowNewPassword((value) => !value)}
                          aria-label={
                            showNewPassword
                              ? "Hide new password"
                              : "Show new password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                        >
                          {showNewPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>

                      <p className="mt-2 text-xs leading-5 text-zinc-500">
                        At least 12 characters with uppercase, lowercase, number
                        and special character.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="confirm-password" className={labelClass}>
                        Confirm new password
                      </label>

                      <div className="relative">
                        <input
                          id="confirm-password"
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          maxLength={128}
                          autoComplete="new-password"
                          placeholder="Confirm new password"
                          className={`${inputClass} pr-12`}
                          required
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword((value) => !value)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide confirmation password"
                              : "Show confirmation password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={changingPassword}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-5 py-3 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {changingPassword ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <LockKeyhole size={17} />
                        )}
                        {changingPassword ? "Updating..." : "Update password"}
                      </button>
                    </div>
                  </form>
                </section>

                <section
                  id="delete-account"
                  className="rounded-3xl border border-red-500/20 bg-red-500/[0.035] p-5 sm:p-7"
                >
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                      <Trash2 size={20} />
                    </div>

                    <div>
                      <h2 className="text-lg font-semibold text-red-300">
                        Delete account
                      </h2>
                      <p className="text-sm text-zinc-500">
                        Permanently remove your CINPLEX account.
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 rounded-xl border border-red-500/10 bg-red-500/[0.05] p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle
                        size={18}
                        className="mt-0.5 shrink-0 text-red-400"
                      />

                      <p className="text-sm leading-6 text-zinc-400">
                        Account deletion is permanent. You will lose access to
                        your account and associated account data. This action
                        cannot be undone.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleDeleteAccount} className="space-y-4">
                    <div>
                      <label htmlFor="delete-password" className={labelClass}>
                        Confirm your password
                      </label>

                      <input
                        id="delete-password"
                        type="password"
                        value={deletePassword}
                        onChange={(event) =>
                          setDeletePassword(event.target.value)
                        }
                        maxLength={128}
                        autoComplete="current-password"
                        placeholder="Enter your password to continue"
                        className={`${inputClass} border-red-500/15 focus:border-red-500/50`}
                        required
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={deletingAccount}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingAccount ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Trash2 size={17} />
                        )}
                        {deletingAccount
                          ? "Deleting account..."
                          : "Delete my account"}
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
