import { useState, useEffect, useCallback } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  ListTodo,
  Plus,
  Users,
  ArrowRight,
  StickyNote,
} from "lucide-react";
import { projectsApi } from "../api/client";
import { useToast } from "../context/ToastContext";
import Avatar from "../components/Avatar";
import ProjectModal from "../components/ProjectModal";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const { showToast } = useToast();
  const outletCtx = useOutletContext();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, projRes] = await Promise.all([
        projectsApi.getDashboardStats(),
        projectsApi.list(),
      ]);
      setStats(statsRes.data);
      setProjects(projRes.data || []);
    } catch (err) {
      showToast(err.message || "Failed to load dashboard", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  const totalTasks = stats?.totalTasks || 0;
  const doneTasks = stats?.statusBreakdown?.done || 0;
  const inProgressTasks = stats?.statusBreakdown?.in_progress || 0;
  const completionRate = totalTasks
    ? Math.round((doneTasks / totalTasks) * 100)
    : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Overview of your projects, active tasks, and recent team updates.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Projects</div>
            <div className="stat-value">{stats?.totalProjects || 0}</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: "var(--primary-soft)", color: "var(--primary)" }}
          >
            <FolderKanban size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{totalTasks}</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: "#f1f5f9", color: "#475569" }}
          >
            <ListTodo size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{inProgressTasks}</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: "var(--info-soft)", color: "var(--info)" }}
          >
            <Clock size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Completed ({completionRate}%)</div>
            <div className="stat-value">{doneTasks}</div>
          </div>
          <div
            className="stat-icon"
            style={{ background: "var(--success-soft)", color: "var(--success)" }}
          >
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Left: Active Projects & My Tasks */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                Your Projects
              </h2>
              <Link
                to="/projects"
                className="btn btn-ghost btn-sm"
                style={{ color: "var(--primary)" }}
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body">
              {projects.length === 0 ? (
                <div className="empty-state" style={{ padding: "28px 16px" }}>
                  <h3>No projects yet</h3>
                  <p>Create your first project to start tracking tasks.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus size={14} /> Create Project
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {projects.slice(0, 5).map((proj) => {
                    const pct = proj.totalTasks
                      ? Math.round((proj.completedTasks / proj.totalTasks) * 100)
                      : 0;
                    return (
                      <Link
                        key={proj._id}
                        to={`/projects/${proj._id}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                          padding: 14,
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border)",
                          transition: "border-color 150ms",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <strong style={{ fontSize: 14.5 }}>{proj.name}</strong>
                          <span className={`badge badge-${proj.role}`}>
                            {proj.role?.replace("_", " ")}
                          </span>
                        </div>
                        {proj.description && (
                          <div
                            className="truncate"
                            style={{ fontSize: 12.5, color: "var(--text-secondary)" }}
                          >
                            {proj.description}
                          </div>
                        )}
                        <div className="progress-track">
                          <div
                            className={`progress-fill ${pct === 100 && proj.totalTasks > 0 ? "success" : ""}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12,
                            color: "var(--text-muted)",
                          }}
                        >
                          <span>
                            {proj.completedTasks || 0}/{proj.totalTasks || 0} tasks done
                          </span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Users size={13} /> {proj.members || 1}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                Assigned To Me ({stats?.myTasks?.length || 0})
              </h2>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {stats?.myTasks?.length > 0 ? (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Task</th>
                        <th>Project</th>
                        <th>Priority</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.myTasks.map((task) => (
                        <tr key={task._id}>
                          <td>
                            <Link
                              to={`/projects/${task.project?._id}`}
                              style={{ fontWeight: 500, color: "var(--text)" }}
                            >
                              {task.title}
                            </Link>
                          </td>
                          <td style={{ color: "var(--text-secondary)", fontSize: 13 }}>
                            {task.project?.name || "—"}
                          </td>
                          <td>
                            <span className={`badge badge-${task.priority || "medium"}`}>
                              {task.priority || "medium"}
                            </span>
                          </td>
                          <td>
                            <span className={`badge badge-${task.status}`}>
                              {STATUS_LABELS[task.status] || task.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>
                  No tasks currently assigned to you.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Recent Notes & Recent Tasks */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                Recent Activity
              </h2>
            </div>
            <div className="card-body">
              {stats?.recentTasks?.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {stats.recentTasks.slice(0, 6).map((task) => (
                    <Link
                      key={task._id}
                      to={`/projects/${task.project?._id}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        paddingBottom: 10,
                        borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div className="truncate" style={{ fontWeight: 500, fontSize: 13.5 }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {task.project?.name}
                        </div>
                      </div>
                      <span className={`badge badge-${task.status}`}>
                        {STATUS_LABELS[task.status] || task.status}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 13 }}>
                  Recent tasks across your projects will appear here.
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                Recent Notes
              </h2>
            </div>
            <div className="card-body">
              {stats?.recentNotes?.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {stats.recentNotes.map((note) => (
                    <Link
                      key={note._id}
                      to={`/projects/${note.project?._id}`}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        padding: 12,
                        background: "var(--bg)",
                        borderRadius: "var(--radius-md)",
                        border: "1px solid var(--border)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Avatar user={note.createdBy} size={22} />
                        <span style={{ fontWeight: 500, fontSize: 12.5 }}>
                          {note.createdBy?.fullName || note.createdBy?.username}
                        </span>
                        <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                          in {note.project?.name}
                        </span>
                      </div>
                      <div
                        className="truncate"
                        style={{ fontSize: 13, color: "var(--text-secondary)" }}
                      >
                        {note.title ? `${note.title}: ` : ""}
                        {note.content}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    color: "var(--text-muted)",
                    fontSize: 13,
                  }}
                >
                  <StickyNote size={16} /> No project notes yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={() => {
          loadData();
          outletCtx?.refreshSidebarProjects?.();
        }}
      />
    </div>
  );
}
