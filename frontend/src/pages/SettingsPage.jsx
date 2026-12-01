import { useState } from "react";
import { Save, KeyRound, Camera, CheckCircle2, MailWarning } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi } from "../api/client";
import Avatar from "../components/Avatar";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [resending, setResending] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append("fullName", fullName.trim());
      if (avatarFile) {
        formData.append("avatar", avatarFile);
      }
      const res = await authApi.updateProfile(formData);
      setUser(res.data);
      setAvatarFile(null);
      showToast("Profile updated successfully", "success");
    } catch (err) {
      showToast(err.message || "Failed to update profile", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match", "error");
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({ oldPassword, newPassword });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password changed successfully", "success");
    } catch (err) {
      showToast(err.message || "Failed to change password", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await authApi.resendVerification();
      showToast("Verification email sent!", "success");
    } catch (err) {
      showToast(err.message || "Failed to resend email", "error");
    } finally {
      setResending(false);
    }
  };

  return (
    <div style={{ maxWidth: 740 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Settings</h1>
          <p className="page-subtitle">
            Manage your personal profile, avatar, and password.
          </p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {/* Profile Card */}
        <div className="card">
          <div className="card-header">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              Profile Information
            </h2>
            {user?.isEmailVerified ? (
              <span
                className="badge badge-done"
                style={{ display: "inline-flex", gap: 5 }}
              >
                <CheckCircle2 size={13} /> Verified
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResendVerification}
                disabled={resending}
              >
                <MailWarning size={14} />
                {resending ? "Sending..." : "Verify Email"}
              </button>
            )}
          </div>
          <div className="card-body">
            <form onSubmit={handleUpdateProfile}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  marginBottom: 20,
                }}
              >
                <Avatar user={user} size={64} />
                <div>
                  <label
                    className="btn btn-secondary btn-sm"
                    style={{ cursor: "pointer" }}
                  >
                    <Camera size={14} />
                    {avatarFile ? avatarFile.name : "Change Avatar"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                      style={{ display: "none" }}
                    />
                  </label>
                  <div className="form-hint" style={{ marginTop: 6 }}>
                    JPG, PNG or WebP up to 5MB.
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="set-username">
                    Username
                  </label>
                  <input
                    id="set-username"
                    className="input"
                    value={user?.username || ""}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="set-email">
                    Email Address
                  </label>
                  <input
                    id="set-email"
                    className="input"
                    value={user?.email || ""}
                    disabled
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="set-fullname">
                  Full Name
                </label>
                <input
                  id="set-fullname"
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your display name"
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingProfile}
              >
                <Save size={15} />
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </div>
        </div>

        {/* Security Card */}
        <div className="card">
          <div className="card-header">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              Change Password
            </h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleChangePassword}>
              <div className="form-group">
                <label className="form-label" htmlFor="old-pass">
                  Current Password
                </label>
                <input
                  id="old-pass"
                  type="password"
                  className="input"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="new-pass">
                    New Password
                  </label>
                  <input
                    id="new-pass"
                    type="password"
                    className="input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="confirm-pass">
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-pass"
                    type="password"
                    className="input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingPassword}
              >
                <KeyRound size={15} />
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
