import { useState, useEffect, useCallback } from "react";
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Paperclip,
  ExternalLink,
  Calendar,
  Save,
} from "lucide-react";
import Modal from "./Modal";
import Avatar from "./Avatar";
import { tasksApi } from "../api/client";
import { useToast } from "../context/ToastContext";

export default function TaskDetailModal({
  open,
  onClose,
  projectId,
  taskId,
  members = [],
  canManage = false,
  onUpdated,
  onDeleted,
}) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const { showToast } = useToast();

  const loadTask = useCallback(async () => {
    if (!projectId || !taskId) return;
    setLoading(true);
    try {
      const res = await tasksApi.getById(projectId, taskId);
      const t = res.data;
      setTask(t);
      setTitle(t.title || "");
      setDescription(t.description || "");
      setStatus(t.status || "todo");
      setPriority(t.priority || "medium");
      setAssignedTo(t.assignedTo?._id || "");
      setDueDate(t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : "");
    } catch (err) {
      showToast(err.message || "Failed to load task", "error");
      onClose();
    } finally {
      setLoading(false);
    }
  }, [projectId, taskId, onClose, showToast]);

  useEffect(() => {
    if (open && taskId) {
      loadTask();
    }
  }, [open, taskId, loadTask]);

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (canManage) {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("description", description.trim());
        formData.append("status", status);
        formData.append("priority", priority);
        formData.append("assignedTo", assignedTo || "unassigned");
        formData.append("dueDate", dueDate || "");
        await tasksApi.update(projectId, taskId, formData);
      } else {
        await tasksApi.updateStatus(projectId, taskId, status);
      }
      showToast("Task updated", "success");
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to update task", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAttachments = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    e.target.value = "";
    try {
      const formData = new FormData();
      selected.forEach((f) => formData.append("attachments", f));
      await tasksApi.update(projectId, taskId, formData);
      showToast("Attachment uploaded", "success");
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to upload attachment", "error");
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    try {
      await tasksApi.deleteAttachment(projectId, taskId, attachmentId);
      showToast("Attachment deleted", "success");
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to delete attachment", "error");
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    setAddingSubtask(true);
    try {
      await tasksApi.createSubTask(projectId, taskId, newSubtaskTitle.trim());
      setNewSubtaskTitle("");
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to add subtask", "error");
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (st) => {
    try {
      await tasksApi.updateSubTask(projectId, st._id, {
        isCompleted: !st.isCompleted,
      });
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to update subtask", "error");
    }
  };

  const handleDeleteSubtask = async (subTaskId) => {
    try {
      await tasksApi.deleteSubTask(projectId, subTaskId);
      await loadTask();
      onUpdated?.();
    } catch (err) {
      showToast(err.message || "Failed to delete subtask", "error");
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm("Delete this task and all its subtasks?")) return;
    try {
      await tasksApi.remove(projectId, taskId);
      showToast("Task deleted", "success");
      onDeleted?.(taskId);
      onClose();
    } catch (err) {
      showToast(err.message || "Failed to delete task", "error");
    }
  };

  const subtasks = task?.subtasks || [];
  const completedCount = subtasks.filter((s) => s.isCompleted).length;
  const pct = subtasks.length
    ? Math.round((completedCount / subtasks.length) * 100)
    : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Task Details"
      size="lg"
      footer={
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            alignItems: "center",
          }}
        >
          {canManage ? (
            <button
              type="button"
              className="btn btn-danger-soft btn-sm"
              onClick={handleDeleteTask}
            >
              <Trash2 size={14} /> Delete Task
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
            <button
              type="submit"
              form="task-detail-form"
              className="btn btn-primary"
              disabled={saving || loading}
            >
              <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      }
    >
      {loading || !task ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <form id="task-detail-form" onSubmit={handleSaveTask}>
            <div className="form-group">
              <label className="form-label" htmlFor="detail-title">
                Title
              </label>
              <input
                id="detail-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={!canManage}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="detail-desc">
                Description
              </label>
              <textarea
                id="detail-desc"
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canManage}
                placeholder="No description provided"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="detail-status">
                  Status
                </label>
                <select
                  id="detail-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="detail-priority">
                  Priority
                </label>
                <select
                  id="detail-priority"
                  className="select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  disabled={!canManage}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="detail-assignee">
                  Assigned To
                </label>
                <select
                  id="detail-assignee"
                  className="select"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  disabled={!canManage}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.user?._id} value={m.user?._id}>
                      {m.user?.fullName || m.user?.username} (@{m.user?.username})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="detail-due">
                  Due Date
                </label>
                <input
                  id="detail-due"
                  type="date"
                  className="input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={!canManage}
                />
              </div>
            </div>

            {task.assignedBy && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12.5,
                  color: "var(--text-muted)",
                  marginTop: 6,
                }}
              >
                <Avatar user={task.assignedBy} size={20} />
                <span>
                  Created by{" "}
                  <strong>
                    {task.assignedBy.fullName || task.assignedBy.username}
                  </strong>
                </span>
                <span>•</span>
                <Calendar size={13} />
                <span>{new Date(task.createdAt).toLocaleDateString()}</span>
              </div>
            )}
          </form>

          {/* Subtasks Section */}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 10,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>
                Subtasks ({completedCount}/{subtasks.length})
              </h3>
              {subtasks.length > 0 && (
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {pct}% complete
                </span>
              )}
            </div>

            {subtasks.length > 0 && (
              <div className="progress-track" style={{ marginBottom: 12 }}>
                <div
                  className={`progress-fill ${pct === 100 ? "success" : ""}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {subtasks.map((st) => (
                <div
                  key={st._id}
                  className={`subtask-item ${st.isCompleted ? "completed" : ""}`}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    style={{ width: 26, height: 26 }}
                    onClick={() => handleToggleSubtask(st)}
                    aria-label={
                      st.isCompleted
                        ? "Mark subtask incomplete"
                        : "Mark subtask complete"
                    }
                  >
                    {st.isCompleted ? (
                      <CheckSquare size={17} color="var(--success)" />
                    ) : (
                      <Square size={17} color="var(--text-muted)" />
                    )}
                  </button>
                  <span className="subtask-title">{st.title}</span>
                  {canManage && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      style={{ width: 26, height: 26, color: "var(--danger)" }}
                      onClick={() => handleDeleteSubtask(st._id)}
                      aria-label="Delete subtask"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              {subtasks.length === 0 && (
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                  No subtasks yet.
                </p>
              )}
            </div>

            {canManage && (
              <form
                onSubmit={handleAddSubtask}
                style={{ display: "flex", gap: 8, marginTop: 12 }}
              >
                <input
                  className="input"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                />
                <button
                  type="submit"
                  className="btn btn-secondary"
                  disabled={addingSubtask || !newSubtaskTitle.trim()}
                >
                  <Plus size={15} /> Add
                </button>
              </form>
            )}
          </div>

          {/* Attachments Section */}
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 10,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>
                Attachments ({task.attachments?.length || 0})
              </h3>
              {canManage && (
                <label
                  className="btn btn-secondary btn-sm"
                  style={{ cursor: "pointer" }}
                >
                  <Paperclip size={13} /> Upload
                  <input
                    type="file"
                    multiple
                    onChange={handleUploadAttachments}
                    style={{ display: "none" }}
                  />
                </label>
              )}
            </div>

            {task.attachments && task.attachments.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {task.attachments.map((att) => (
                  <div key={att._id} className="attachment-chip">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        minWidth: 0,
                      }}
                    >
                      <Paperclip size={14} color="var(--text-muted)" />
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate"
                        style={{ color: "var(--primary)", fontWeight: 500 }}
                      >
                        {att.originalName || att.filename || "Attachment"}
                      </a>
                      {att.size && (
                        <span style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                          ({(att.size / 1024).toFixed(1)} KB)
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-icon"
                        style={{ width: 26, height: 26 }}
                        title="Open file"
                      >
                        <ExternalLink size={14} />
                      </a>
                      {canManage && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          style={{
                            width: 26,
                            height: 26,
                            color: "var(--danger)",
                          }}
                          onClick={() => handleDeleteAttachment(att._id)}
                          title="Delete attachment"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                No attachments uploaded.
              </p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
