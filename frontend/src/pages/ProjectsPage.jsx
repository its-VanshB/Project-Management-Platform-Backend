import { useState, useEffect, useCallback } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  Plus,
  Search,
  Users,
  CheckSquare,
  FolderKanban,
  Pencil,
  Trash2,
} from "lucide-react";
import { projectsApi } from "../api/client";
import { useToast } from "../context/ToastContext";
import ProjectModal from "../components/ProjectModal";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const { showToast } = useToast();
  const outletCtx = useOutletContext();

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsApi.list();
      setProjects(res.data || []);
    } catch (err) {
      showToast(err.message || "Failed to load projects", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleDelete = async (e, proj) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      !window.confirm(
        `Delete project "${proj.name}"? This will permanently delete all tasks, subtasks, notes, and memberships.`,
      )
    ) {
      return;
    }
    try {
      await projectsApi.remove(proj._id);
      showToast("Project deleted", "success");
      loadProjects();
      outletCtx?.refreshSidebarProjects?.();
    } catch (err) {
      showToast(err.message || "Failed to delete project", "error");
    }
  };

  const handleEdit = (e, proj) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingProject(proj);
    setModalOpen(true);
  };

  const filtered = projects.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || p.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Browse, create, and manage all projects you participate in.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={15} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
            />
          </div>
          <select
            className="select"
            style={{ width: "auto" }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="project_admin">Project Admin</option>
            <option value="member">Member</option>
          </select>
        </div>
        <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Showing {filtered.length} of {projects.length} projects
        </span>
      </div>

      {loading ? (
        <div className="loading-screen">
          <div className="spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <FolderKanban size={24} />
          </div>
          <h3>{projects.length === 0 ? "No projects yet" : "No matching projects"}</h3>
          <p>
            {projects.length === 0
              ? "Get started by creating your first project workspace."
              : "Try adjusting your search query or role filter."}
          </p>
          {projects.length === 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
            >
              <Plus size={16} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((proj) => {
            const pct = proj.totalTasks
              ? Math.round((proj.completedTasks / proj.totalTasks) * 100)
              : 0;
            return (
              <Link
                key={proj._id}
                to={`/projects/${proj._id}`}
                className="project-card"
              >
                <div className="project-card-top">
                  <h3 className="project-card-title">{proj.name}</h3>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span className={`badge badge-${proj.role}`}>
                      {proj.role?.replace("_", " ")}
                    </span>
                    {proj.role === "admin" && (
                      <>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{ width: 28, height: 28 }}
                          onClick={(e) => handleEdit(e, proj)}
                          title="Edit project"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{
                            width: 28,
                            height: 28,
                            color: "var(--danger)",
                          }}
                          onClick={(e) => handleDelete(e, proj)}
                          title="Delete project"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="project-card-desc">
                  {proj.description || "No description provided."}
                </p>

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      color: "var(--text-muted)",
                      marginBottom: 6,
                    }}
                  >
                    <span>Progress</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${pct === 100 && proj.totalTasks > 0 ? "success" : ""}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="project-card-meta">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <CheckSquare size={14} />
                    {proj.completedTasks || 0}/{proj.totalTasks || 0} tasks
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Users size={14} />
                    {proj.members || 1} member{(proj.members || 1) !== 1 ? "s" : ""}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        project={editingProject}
        onSaved={() => {
          loadProjects();
          outletCtx?.refreshSidebarProjects?.();
        }}
      />
    </div>
  );
}
