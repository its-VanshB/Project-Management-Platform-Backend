import mongoose from "mongoose";
import { ProjectNote } from "../models/note.models.js";
import { Project } from "../models/project.models.js";
import { ApiResponse } from "../utils/api_response.js";
import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/async_handler.js";
import { UserRolesEnum } from "../utils/constants.js";

const getNotes = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const notes = await ProjectNote.find({
    project: new mongoose.Types.ObjectId(projectId),
  })
    .populate("createdBy", "username fullName email avatar")
    .sort({ updatedAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, notes, "Project notes fetched successfully"));
});

const getNoteById = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    throw new ApiError(400, "Invalid note ID");
  }

  const note = await ProjectNote.findOne({
    _id: noteId,
    project: projectId,
  }).populate("createdBy", "username fullName email avatar");

  if (!note) {
    throw new ApiError(404, "Note not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, note, "Note fetched successfully"));
});

const createNote = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { title, content } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const note = await ProjectNote.create({
    project: new mongoose.Types.ObjectId(projectId),
    createdBy: new mongoose.Types.ObjectId(req.user._id),
    title: title?.trim() || "",
    content: content.trim(),
  });

  const populatedNote = await ProjectNote.findById(note._id).populate(
    "createdBy",
    "username fullName email avatar",
  );

  return res
    .status(201)
    .json(new ApiResponse(201, populatedNote, "Note created successfully"));
});

const updateNote = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;
  const { title, content } = req.body;

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    throw new ApiError(400, "Invalid note ID");
  }

  const existingNote = await ProjectNote.findOne({
    _id: noteId,
    project: projectId,
  });

  if (!existingNote) {
    throw new ApiError(404, "Note not found");
  }

  const isAuthor = existingNote.createdBy.toString() === req.user._id.toString();
  const isAdmin = [UserRolesEnum.ADMIN, UserRolesEnum.PROJECT_ADMIN].includes(
    req.user.role,
  );

  if (!isAuthor && !isAdmin) {
    throw new ApiError(403, "You do not have permission to edit this note");
  }

  if (title !== undefined) existingNote.title = title.trim();
  if (content !== undefined) existingNote.content = content.trim();
  await existingNote.save();

  const updatedNote = await ProjectNote.findById(existingNote._id).populate(
    "createdBy",
    "username fullName email avatar",
  );

  return res
    .status(200)
    .json(new ApiResponse(200, updatedNote, "Note updated successfully"));
});

const deleteNote = asyncHandler(async (req, res) => {
  const { projectId, noteId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    throw new ApiError(400, "Invalid note ID");
  }

  const existingNote = await ProjectNote.findOne({
    _id: noteId,
    project: projectId,
  });

  if (!existingNote) {
    throw new ApiError(404, "Note not found");
  }

  const isAuthor = existingNote.createdBy.toString() === req.user._id.toString();
  const isAdmin = [UserRolesEnum.ADMIN, UserRolesEnum.PROJECT_ADMIN].includes(
    req.user.role,
  );

  if (!isAuthor && !isAdmin) {
    throw new ApiError(403, "You do not have permission to delete this note");
  }

  await ProjectNote.findByIdAndDelete(noteId);

  return res
    .status(200)
    .json(new ApiResponse(200, existingNote, "Note deleted successfully"));
});

export { getNotes, getNoteById, createNote, updateNote, deleteNote };
