import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useOutletContext, Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  LayoutGrid,
  List,
  Search,
  StickyNote,
  Users,
  CheckSquare,
  Paperclip,
  Calendar,
  Pencil,
  Trash2,
  UserPlus,
  ListChecks,
} from "lucide-react";
import { projectsApi, tasksApi, notesApi } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Avatar from "../components/Avatar";
import Modal from "../components/Modal";
import ProjectModal from "../components/ProjectModal";
import TaskModal from "../components/TaskModal";
import TaskDetailModal from "../components/TaskDetailModal";

const COLUMNS = [
  { key: "todo", label: "To Do" },
  { key: "in_progress", label: "In Progress" },
  { key: "done", label: "Done" },
];

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("tasks");
  const [viewMode, setViewMode] = useState("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");

  // Modals
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState("todo");
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  // Drag-and-drop state
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  // Notes state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  // Member add state
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("member");
  const [addingMember, setAddingMember] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, tasksRes, membersRes, notesRes] = await Promise.all([
        projectsApi.getById(projectId),
        tasksApi.list(projectId),
        projectsApi.getMembers(projectId),
        notesApi.list(projectId),
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data || []);
      setMembers(membersRes.data || []);
      setNotes(notesRes.data || []);
    } catch (err) {
      showToast(err.message || "Unable to load project", "error");
      navigate("/projects");
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate, showToast]);

  const refreshTasks = useCallback(async () => {
    try {
      const res = await tasksApi.list(projectId);
      setTasks(res.data || []);
    } catch (err) {
      showToast(err.message || "Failed to refresh tasks", "error");
    }
  }, [projectId, showToast]);

  const refreshMembers = useCallback(async () => {
    try {
      const res = await projectsApi.getMembers(projectId);
      setMembers(res.data || []);
    } catch (err) {
      showToast(err.message || "Failed to refresh members", "error");
    }
  }, [projectId, showToast]);

  const refreshNotes = useCallback(async () => {
    try {
      const res = await notesApi.list(projectId);
      setNotes(res.data || []);
    } catch (err) {
      showToast(err.message || "Failed to refresh notes", "error");
    }
  }, [projectId, showToast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const isAdmin = project?.role === "admin";
  const canManageTasks =
    project?.role === "admin" || project?.role === "project_admin";

  // Drag & drop status update
  const handleDropTask = async (targetStatus) => {
    setDragOverCol(null);
    if (!draggingTaskId) return;
    const task = tasks.find((t) => t._id === draggingTaskId);
    setDraggingTaskId(null);
    if (!task || task.status === targetStatus) return;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        t._id === task._id ? { ...t, status: targetStatus } : t,
      ),
    );
    try {
      await tasksApi.updateStatus(projectId, task._id, targetStatus);
      showToast(`Moved "${task.title}" to ${targetStatus.replace("_", " ")}`, "success");
    } catch (err) {
      showToast(err.message || "Failed to update task status", "error");
      refreshTasks();
    }
  };

  const handleDeleteProject = async () => {
    if (
      !window.confirm(
        `Delete project "${project.name}"? All tasks, subtasks, and notes will be permanently removed.`,
      )
    ) {
      return;
    }
    try {
      await projectsApi.remove(projectId);
      showToast("Project deleted", "success");
      outletCtx?.refreshSidebarProjects?.();
      navigate("/projects");
    } catch (err) {
      showToast(err.message || "Failed to delete project", "error");
    }
  };

  // Notes handlers
  const openCreateNote = () => {
    setEditingNote(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteModalOpen(true);
  };

  const openEditNote = (note) => {
    setEditingNote(note);
    setNoteTitle(note.title || "");
    setNoteContent(note.content || "");
    setNoteModalOpen(true);
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setSavingNote(true);
    try {
      if (editingNote) {
        await notesApi.update(projectId, editingNote._id, {
          title: noteTitle.trim(),
          content: noteContent.trim(),
        });
        showToast("Note updated", "success");
      } else {
        await notesApi.create(projectId, {
          title: noteTitle.trim(),
          content: noteContent.trim(),
        });
        showToast("Note added", "success");
      }
      setNoteModalOpen(false);
      refreshNotes();
    } catch (err) {
      showToast(err.message || "Failed to save note", "error");
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm("Delete this note?")) return;
    try {
      await notesApi.remove(projectId, noteId);
      showToast("Note deleted", "success");
      refreshNotes();
    } catch (err) {
      showToast(err.message || "Failed to delete note", "error");
    }
  };

  // Members handlers
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;
    setAddingMember(true);
    try {
      await projectsApi.addMember(projectId, {
        email: memberEmail.trim(),
        role: memberRole,
      });
      setMemberEmail("");
      setMemberRole("member");
      showToast("Member added to project", "success");
      refreshMembers();
    } catch (err) {
      showToast(err.message || "Failed to add member", "error");
    } finally {
      setAddingMember(false);
    }
  };

  const handleChangeMemberRole = async (userId, newRole) => {
    try {
      await projectsApi.updateMemberRole(projectId, userId, newRole);
      showToast("Member role updated", "success");
      refreshMembers();
    } catch (err) {
      showToast(err.message || "Failed to update role", "error");
    }
  };

  const handleRemoveMember = async (member) => {
    const label = member.user?.fullName || member.user?.username || "this member";
    if (!window.confirm(`Remove ${label} from the project?`)) return;
    try {
      await projectsApi.removeMember(projectId, member.user?._id);
      showToast("Member removed", "success");
      refreshMembers();
    } catch (err) {
      showToast(err.message || "Failed to remove member", "error");
    }
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority =
      priorityFilter === "all" || (t.priority || "medium") === priorityFilter;
    const matchesAssignee =
      assigneeFilter === "all" ||
      (assigneeFilter === "unassigned" && !t.assignedTo) ||
      t.assignedTo?._id === assigneeFilter;
    return matchesSearch && matchesPriority && matchesAssignee;
  });

  if (loading || !project) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link
          to="/projects"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 13,
            color: "var(--text-secondary)",
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={15} /> Back to Projects
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="page-title">{project.name}</h1>
            <span className={`badge badge-${project.role}`}>
              {project.role?.replace("_", " ")}
            </span>
          </div>
          <p className="page-subtitle">
            {project.description || "No project description."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEditProjectOpen(true)}
              >
                <Pencil size={14} /> Edit Project
              </button>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={handleDeleteProject}
              >
                <Trash2 size={14} /> Delete
              </button>
            </>
          )}
          {canManageTasks && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCreateTaskStatus("todo");
                setCreateTaskOpen(true);
              }}
            >
              <Plus size={15} /> Add Task
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "tasks" ? "active" : ""}`}
          onClick={() => setActiveTab("tasks")}
        >
          <CheckSquare size={15} />
          Tasks
          <span className="tab-count">{tasks.length}</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "notes" ? "active" : ""}`}
          onClick={() => setActiveTab("notes")}
        >
          <StickyNote size={15} />
          Notes
          <span className="tab-count">{notes.length}</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "members" ? "active" : ""}`}
          onClick={() => setActiveTab("members")}
        >
          <Users size={15} />
          Members
          <span className="tab-count">{members.length}</span>
        </button>
      </div>

      {/* TAB 1: TASKS */}
      {activeTab === "tasks" && (
        <div>
          <div className="toolbar">
            <div className="toolbar-group">
              <div className="search-box">
                <Search size={15} />
                <input
                  className="input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                />
              </div>

              <select
                className="select"
                style={{ width: "auto" }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <select
                className="select"
                style={{ width: "auto" }}
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
              >
                <option value="all">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user?._id} value={m.user?._id}>
                    {m.user?.fullName || m.user?.username}
                  </option>
                ))}
              </select>
            </div>

            <div className="view-toggle">
              <button
                type="button"
                className={viewMode === "board" ? "active" : ""}
                onClick={() => setViewMode("board")}
              >
                <LayoutGrid size={14} /> Board
              </button>
              <button
                type="button"
                className={viewMode === "list" ? "active" : ""}
                onClick={() => setViewMode("list")}
              >
                <List size={14} /> List
              </button>
            </div>
          </div>

          {viewMode === "board" ? (
            <div className="kanban-board">
              {COLUMNS.map((col) => {
                const colTasks = filteredTasks.filter((t) => t.status === col.key);
                return (
                  <div
                    key={col.key}
                    className={`kanban-column ${dragOverCol === col.key ? "drag-over" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverCol(col.key);
                    }}
                    onDragLeave={() => setDragOverCol(null)}
                    onDrop={() => handleDropTask(col.key)}
                  >
                    <div className="kanban-column-header">
                      <div className="kanban-column-title">
                        <span className={`status-dot ${col.key}`} />
                        <span>{col.label}</span>
                        <span className="tab-count">{colTasks.length}</span>
                      </div>
                      {canManageTasks && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{ width: 26, height: 26 }}
                          onClick={() => {
                            setCreateTaskStatus(col.key);
                            setCreateTaskOpen(true);
                          }}
                          title={`Add task to ${col.label}`}
                        >
                          <Plus size={15} />
                        </button>
                      )}
                    </div>

                    <div className="kanban-list">
                      {colTasks.map((task) => (
                        <div
                          key={task._id}
                          className="task-card"
                          draggable
                          onDragStart={() => setDraggingTaskId(task._id)}
                          onDragEnd={() => {
                            setDraggingTaskId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => setSelectedTaskId(task._id)}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              marginBottom: 8,
                            }}
                          >
                            <span
                              className={`badge badge-${task.priority || "medium"}`}
                            >
                              {task.priority || "medium"}
                            </span>
                            {task.dueDate && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  fontSize: 11.5,
                                  color: "var(--text-muted)",
                                }}
                              >
                                <Calendar size={12} />
                                {new Date(task.dueDate).toLocaleDateString()}
                              </span>
                            )}
                          </div>

                          <h4 className="task-card-title">{task.title}</h4>
                          {task.description && (
                            <p className="task-card-desc">{task.description}</p>
                          )}

                          <div className="task-card-footer">
                            <div className="task-meta-pills">
                              {task.subtasksCount > 0 && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <ListChecks size={13} />
                                  {task.completedSubtasksCount || 0}/
                                  {task.subtasksCount}
                                </span>
                              )}
                              {task.attachments?.length > 0 && (
                                <span
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 3,
                                  }}
                                >
                                  <Paperclip size={13} />
                                  {task.attachments.length}
                                </span>
                              )}
                            </div>

                            {task.assignedTo ? (
                              <Avatar user={task.assignedTo} size={24} />
                            ) : (
                              <span style={{ fontSize: 11.5 }}>Unassigned</span>
                            )}
                          </div>
                        </div>
                      ))}

                      {colTasks.length === 0 && (
                        <div
                          style={{
                            textAlign: "center",
                            padding: "28px 12px",
                            fontSize: 12.5,
                            color: "var(--text-muted)",
                            border: "1px dashed var(--border-strong)",
                            borderRadius: "var(--radius-md)",
                          }}
                        >
                          Drop tasks here
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Assignee</th>
                      <th>Subtasks</th>
                      <th>Due Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTasks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          style={{
                            textAlign: "center",
                            padding: 32,
                            color: "var(--text-muted)",
                          }}
                        >
                          No tasks found.
                        </td>
                      </tr>
                    ) : (
                      filteredTasks.map((task) => (
                        <tr
                          key={task._id}
                          className="clickable"
                          onClick={() => setSelectedTaskId(task._id)}
                        >
                          <td>
                            <div style={{ fontWeight: 500 }}>{task.title}</div>
                            {task.description && (
                              <div
                                className="truncate"
                                style={{
                                  maxWidth: 320,
                                  fontSize: 12,
                                  color: "var(--text-muted)",
                                }}
                              >
                                {task.description}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`badge badge-${task.status}`}>
                              {task.status.replace("_", " ")}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge badge-${task.priority || "medium"}`}
                            >
                              {task.priority || "medium"}
                            </span>
                          </td>
                          <td>
                            {task.assignedTo ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <Avatar user={task.assignedTo} size={24} />
                                <span>
                                  {task.assignedTo.fullName ||
                                    task.assignedTo.username}
                                </span>
                              </div>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td>
                            {task.subtasksCount > 0
                              ? `${task.completedSubtasksCount || 0}/${task.subtasksCount}`
                              : "—"}
                          </td>
                          <td>
                            {task.dueDate
                              ? new Date(task.dueDate).toLocaleDateString()
                              : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: NOTES */}
      {activeTab === "notes" && (
        <div>
          <div className="toolbar">
            <div>
              <h2 style={{ margin: 0, fontSize: 16 }}>Project Notes</h2>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                Share meeting notes, specs, and project updates with your team.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={openCreateNote}
            >
              <Plus size={15} /> New Note
            </button>
          </div>

          {notes.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon">
                <StickyNote size={24} />
              </div>
              <h3>No project notes yet</h3>
              <p>Keep decisions, docs, and meeting notes organized here.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={openCreateNote}
              >
                <Plus size={15} /> Create First Note
              </button>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note) => {
                const canModifyNote =
                  canManageTasks || note.createdBy?._id === user?._id;
                return (
                  <div key={note._id} className="note-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
                        {note.title || "Untitled Note"}
                      </h3>
                      {canModifyNote && (
                        <div style={{ display: "flex", gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            style={{ width: 28, height: 28 }}
                            onClick={() => openEditNote(note)}
                            title="Edit note"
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
                            onClick={() => handleDeleteNote(note._id)}
                            title="Delete note"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="note-content">{note.content}</p>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingTop: 10,
                        borderTop: "1px solid var(--border)",
                        fontSize: 12,
                        color: "var(--text-muted)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <Avatar user={note.createdBy} size={22} />
                        <span>
                          {note.createdBy?.fullName || note.createdBy?.username}
                        </span>
                      </div>
                      <span>
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MEMBERS */}
      {activeTab === "members" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {isAdmin && (
            <div className="card">
              <div className="card-header">
                <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                  Add Team Member
                </h2>
              </div>
              <div className="card-body">
                <form
                  onSubmit={handleAddMember}
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-end",
                    flexWrap: "wrap",
                  }}
                >
                  <div className="form-group" style={{ flex: 2, minWidth: 220, marginBottom: 0 }}>
                    <label className="form-label" htmlFor="invite-email">
                      User Email
                    </label>
                    <input
                      id="invite-email"
                      type="email"
                      className="input"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="teammate@company.com"
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1, minWidth: 160, marginBottom: 0 }}>
                    <label className="form-label" htmlFor="invite-role">
                      Role
                    </label>
                    <select
                      id="invite-role"
                      className="select"
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value)}
                    >
                      <option value="member">Member</option>
                      <option value="project_admin">Project Admin</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={addingMember}
                  >
                    <UserPlus size={15} />
                    {addingMember ? "Adding..." : "Add Member"}
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
                Project Members ({members.length})
              </h2>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    {isAdmin && <th style={{ textAlign: "right" }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m._id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Avatar user={m.user} size={32} />
                          <div>
                            <div style={{ fontWeight: 500 }}>
                              {m.user?.fullName || m.user?.username}
                              {m.user?._id === user?._id && (
                                <span
                                  style={{
                                    marginLeft: 6,
                                    fontSize: 11.5,
                                    color: "var(--text-muted)",
                                  }}
                                >
                                  (You)
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                              @{m.user?.username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>
                        {m.user?.email}
                      </td>
                      <td>
                        {isAdmin ? (
                          <select
                            className="select"
                            style={{ width: "auto", padding: "5px 10px" }}
                            value={m.role}
                            onChange={(e) =>
                              handleChangeMemberRole(m.user?._id, e.target.value)
                            }
                          >
                            <option value="member">Member</option>
                            <option value="project_admin">Project Admin</option>
                            <option value="admin">Admin</option>
                          </select>
                        ) : (
                          <span className={`badge badge-${m.role}`}>
                            {m.role?.replace("_", " ")}
                          </span>
                        )}
                      </td>
                      <td style={{ color: "var(--text-muted)", fontSize: 13 }}>
                        {new Date(m.createdAt).toLocaleDateString()}
                      </td>
                      {isAdmin && (
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => handleRemoveMember(m)}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ProjectModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        onSaved={() => {
          loadWorkspace();
          outletCtx?.refreshSidebarProjects?.();
        }}
      />

      <TaskModal
        open={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        projectId={projectId}
        members={members}
        defaultStatus={createTaskStatus}
        onCreated={() => refreshTasks()}
      />

      <TaskDetailModal
        open={Boolean(selectedTaskId)}
        onClose={() => setSelectedTaskId(null)}
        projectId={projectId}
        taskId={selectedTaskId}
        members={members}
        canManage={canManageTasks}
        onUpdated={() => refreshTasks()}
        onDeleted={() => refreshTasks()}
      />

      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title={editingNote ? "Edit Note" : "Create Project Note"}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setNoteModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="note-form"
              className="btn btn-primary"
              disabled={savingNote}
            >
              {savingNote ? "Saving..." : editingNote ? "Save Note" : "Add Note"}
            </button>
          </>
        }
      >
        <form id="note-form" onSubmit={handleSaveNote}>
          <div className="form-group">
            <label className="form-label" htmlFor="note-title">
              Title (optional)
            </label>
            <input
              id="note-title"
              className="input"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g., Sprint Planning Decisions"
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="note-content">
              Content *
            </label>
            <textarea
              id="note-content"
              className="textarea"
              style={{ minHeight: 150 }}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write your note here..."
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
