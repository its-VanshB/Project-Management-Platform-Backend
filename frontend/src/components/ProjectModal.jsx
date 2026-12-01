import { useState, useEffect } from "react";
import Modal from "./Modal";
import { projectsApi } from "../api/client";
import { useToast } from "../context/ToastContext";

export default function ProjectModal({ open, onClose, project, onSaved }) {
  const isEditing = Boolean(project?._id);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    if (open) {
      setName(project?.name || "");
      setDescription(project?.description || "");
      setError("");
    }
  }, [open, project]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = isEditing
        ? await projectsApi.update(project._id, {
            name: name.trim(),
            description: description.trim(),
          })
        : await projectsApi.create({
            name: name.trim(),
            description: description.trim(),
          });
      showToast(
        isEditing ? "Project updated successfully" : "Project created!",
        "success",
      );
      onSaved?.(res.data);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Project" : "Create New Project"}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="project-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save Changes"
                : "Create Project"}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="form-group">
          <label className="form-label" htmlFor="project-name">
            Project Name *
          </label>
          <input
            id="project-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Q4 Mobile Redesign"
            autoFocus
            required
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="project-desc">
            Description
          </label>
          <textarea
            id="project-desc"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe project goals, milestones, and deliverables..."
          />
        </div>
      </form>
    </Modal>
  );
}
