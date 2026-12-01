import { useState, useEffect, useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Settings,
  LogOut,
  Plus,
  Menu,
  X,
  MailWarning,
  Layers,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi, projectsApi } from "../api/client";
import Avatar from "./Avatar";
import ProjectModal from "./ProjectModal";

export default function Layout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [resending, setResending] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const loadSidebarProjects = useCallback(async () => {
    try {
      const res = await projectsApi.list();
      setProjects(res.data || []);
    } catch {
      // ignore sidebar silent error
    }
  }, []);

  useEffect(() => {
    loadSidebarProjects();
  }, [loadSidebarProjects]);

  const handleLogout = async () => {
    await logout();
    showToast("Logged out successfully", "info");
    navigate("/login");
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await authApi.resendVerification();
      showToast("Verification email sent! Check your inbox.", "success");
    } catch (err) {
      showToast(err.message || "Failed to send verification email", "error");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <NavLink
            to="/"
            style={{ display: "flex", alignItems: "center", gap: 10 }}
            onClick={() => setSidebarOpen(false)}
          >
            <div className="brand-mark">
              <Layers size={19} />
            </div>
            <span className="brand-name">ProjectFlow</span>
          </NavLink>
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div>
            <div className="nav-section-label">Workspace</div>
            <div className="nav-list">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <LayoutDashboard size={17} />
                <span>Dashboard</span>
              </NavLink>
              <NavLink
                to="/projects"
                end
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <FolderKanban size={17} />
                <span>All Projects</span>
              </NavLink>
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Settings size={17} />
                <span>Settings</span>
              </NavLink>
            </div>
          </div>

          <div>
            <div className="nav-section-label">
              <span>Projects ({projects.length})</span>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 22, height: 22 }}
                onClick={() => setCreateOpen(true)}
                title="Create new project"
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="nav-list">
              {projects.slice(0, 12).map((proj) => (
                <NavLink
                  key={proj._id}
                  to={`/projects/${proj._id}`}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? "active" : ""}`
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="project-dot" />
                  <span className="truncate">{proj.name}</span>
                </NavLink>
              ))}
              {projects.length === 0 && (
                <div
                  style={{
                    padding: "6px 10px",
                    fontSize: 12.5,
                    color: "var(--text-muted)",
                  }}
                >
                  No projects yet
                </div>
              )}
            </div>
          </div>
        </nav>

        <div className="sidebar-footer">
          <Avatar user={user} size={34} />
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name truncate">
              {user?.fullName || user?.username}
            </div>
            <div className="sidebar-user-email truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="app-main">
        {user && !user.isEmailVerified && !bannerDismissed && (
          <div className="verify-banner">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <MailWarning size={16} />
              <span>
                Your email address <strong>{user.email}</strong> is not verified
                yet.
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResendVerification}
                disabled={resending}
              >
                {resending ? "Sending..." : "Resend verification"}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 26, height: 26 }}
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss banner"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <span
              style={{
                fontWeight: 600,
                fontSize: 14,
                color: "var(--text-secondary)",
              }}
            >
              Welcome back, {user?.fullName || user?.username}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setCreateOpen(true)}
          >
            <Plus size={15} /> New Project
          </button>
        </header>

        <main className="page-content">
          <Outlet context={{ refreshSidebarProjects: loadSidebarProjects }} />
        </main>
      </div>

      <ProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(newProj) => {
          loadSidebarProjects();
          if (newProj?._id) {
            navigate(`/projects/${newProj._id}`);
          }
        }}
      />
    </div>
  );
}
