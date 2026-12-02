import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { Task } from "../models/task.models.js";
import { SubTask } from "../models/subtask.models.js";
import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { ApiResponse } from "../utils/api_response.js";
import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/async_handler.js";
import {
  AvailableTaskStatuses,
  TaskStatusEnum,
  TaskPriorityEnum,
  UserRolesEnum,
} from "../utils/constants.js";
import { uploadDir } from "../middlewares/multer.middleware.js";

const buildAttachmentObjects = (req, files = []) => {
  const serverUrl = process.env.SERVER_URL?.replace(/\/$/, "");
  return files.map((file) => ({
    url: serverUrl
      ? `${serverUrl}/images/${file.filename}`
      : `/images/${file.filename}`,
    originalName: file.originalname,
    filename: file.filename,
    mimetype: file.mimetype,
    size: file.size,
  }));
};

const safeUnlinkAttachment = (filename) => {
  if (!filename) return;
  const filePath = path.resolve(uploadDir, filename);
  fs.promises.unlink(filePath).catch(() => {});
};

const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, status, priority, dueDate } =
    req.body;
  const { projectId } = req.params;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  let validAssignedTo = null;
  if (assignedTo && assignedTo !== "unassigned") {
    if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
      throw new ApiError(400, "Invalid assignedTo user ID");
    }
    const isMember = await ProjectMember.exists({
      project: projectId,
      user: assignedTo,
    });
    if (!isMember) {
      throw new ApiError(400, "Assigned user is not a member of this project");
    }
    validAssignedTo = new mongoose.Types.ObjectId(assignedTo);
  }

  const attachments = buildAttachmentObjects(req, req.files || []);

  const task = await Task.create({
    title: title.trim(),
    description: description?.trim() || "",
    project: new mongoose.Types.ObjectId(projectId),
    assignedTo: validAssignedTo,
    assignedBy: new mongoose.Types.ObjectId(req.user._id),
    status: status || TaskStatusEnum.TODO,
    priority: priority || TaskPriorityEnum.MEDIUM,
    dueDate: dueDate ? new Date(dueDate) : null,
    attachments,
  });

  const populatedTask = await Task.findById(task._id)
    .populate("assignedTo", "avatar username fullName email")
    .populate("assignedBy", "avatar username fullName email");

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        {
          ...populatedTask.toObject(),
          subtasksCount: 0,
          completedSubtasksCount: 0,
        },
        "Task created successfully",
      ),
    );
});

const getTasks = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { status, priority, assignedTo, search } = req.query;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const matchStage = {
    project: new mongoose.Types.ObjectId(projectId),
  };

  if (status && AvailableTaskStatuses.includes(status)) {
    matchStage.status = status;
  }
  if (priority) {
    matchStage.priority = priority;
  }
  if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo)) {
    matchStage.assignedTo = new mongoose.Types.ObjectId(assignedTo);
  }
  if (search && search.trim()) {
    matchStage.$or = [
      { title: { $regex: search.trim(), $options: "i" } },
      { description: { $regex: search.trim(), $options: "i" } },
    ];
  }

  const tasks = await Task.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: "users",
        localField: "assignedTo",
        foreignField: "_id",
        as: "assignedTo",
        pipeline: [
          {
            $project: {
              _id: 1,
              username: 1,
              fullName: 1,
              email: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "assignedBy",
        foreignField: "_id",
        as: "assignedBy",
        pipeline: [
          {
            $project: {
              _id: 1,
              username: 1,
              fullName: 1,
              email: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "subtasks",
        localField: "_id",
        foreignField: "task",
        as: "subtasksList",
      },
    },
    {
      $addFields: {
        assignedTo: { $arrayElemAt: ["$assignedTo", 0] },
        assignedBy: { $arrayElemAt: ["$assignedBy", 0] },
        subtasksCount: { $size: "$subtasksList" },
        completedSubtasksCount: {
          $size: {
            $filter: {
              input: "$subtasksList",
              as: "st",
              cond: { $eq: ["$$st.isCompleted", true] },
            },
          },
        },
      },
    },
    {
      $project: {
        subtasksList: 0,
      },
    },
    {
      $sort: { createdAt: -1 },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, tasks, "Tasks fetched successfully"));
});

const getTaskById = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  const task = await Task.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(taskId),
        project: new mongoose.Types.ObjectId(projectId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "assignedTo",
        foreignField: "_id",
        as: "assignedTo",
        pipeline: [
          {
            $project: {
              _id: 1,
              username: 1,
              avatar: 1,
              fullName: 1,
              email: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "assignedBy",
        foreignField: "_id",
        as: "assignedBy",
        pipeline: [
          {
            $project: {
              _id: 1,
              username: 1,
              avatar: 1,
              fullName: 1,
              email: 1,
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "subtasks",
        localField: "_id",
        foreignField: "task",
        as: "subtasks",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "createdBy",
              foreignField: "_id",
              as: "createdBy",
              pipeline: [
                {
                  $project: {
                    _id: 1,
                    username: 1,
                    avatar: 1,
                    fullName: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              createdBy: {
                $arrayElemAt: ["$createdBy", 0],
              },
            },
          },
          {
            $sort: { createdAt: 1 },
          },
        ],
      },
    },
    {
      $addFields: {
        assignedTo: {
          $arrayElemAt: ["$assignedTo", 0],
        },
        assignedBy: {
          $arrayElemAt: ["$assignedBy", 0],
        },
      },
    },
  ]);

  if (!task || task.length === 0) {
    throw new ApiError(404, "Task not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, task[0], "Task fetched successfully"));
});

const updateTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title, description, assignedTo, status, priority, dueDate } =
    req.body;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  const existingTask = await Task.findOne({
    _id: taskId,
    project: projectId,
  });

  if (!existingTask) {
    throw new ApiError(404, "Task not found");
  }

  if (title !== undefined) existingTask.title = title.trim();
  if (description !== undefined) existingTask.description = description.trim();
  if (status !== undefined) existingTask.status = status;
  if (priority !== undefined) existingTask.priority = priority;
  if (dueDate !== undefined) {
    existingTask.dueDate = dueDate ? new Date(dueDate) : null;
  }

  if (assignedTo !== undefined) {
    if (!assignedTo || assignedTo === "unassigned") {
      existingTask.assignedTo = null;
    } else {
      if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
        throw new ApiError(400, "Invalid assignedTo user ID");
      }
      const isMember = await ProjectMember.exists({
        project: projectId,
        user: assignedTo,
      });
      if (!isMember) {
        throw new ApiError(
          400,
          "Assigned user is not a member of this project",
        );
      }
      existingTask.assignedTo = new mongoose.Types.ObjectId(assignedTo);
    }
  }

  if (req.files && req.files.length > 0) {
    const newAttachments = buildAttachmentObjects(req, req.files);
    existingTask.attachments.push(...newAttachments);
  }

  await existingTask.save();

  const updatedTask = await Task.findById(existingTask._id)
    .populate("assignedTo", "avatar username fullName email")
    .populate("assignedBy", "avatar username fullName email");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedTask, "Task updated successfully"));
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  if (!AvailableTaskStatuses.includes(status)) {
    throw new ApiError(400, "Invalid task status");
  }

  const task = await Task.findOneAndUpdate(
    { _id: taskId, project: projectId },
    { $set: { status } },
    { returnDocument: "after" },
  )
    .populate("assignedTo", "avatar username fullName email")
    .populate("assignedBy", "avatar username fullName email");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task status updated successfully"));
});

const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const { projectId, taskId, attachmentId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  const task = await Task.findOne({ _id: taskId, project: projectId });
  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const attachment = task.attachments.id(attachmentId);
  if (!attachment) {
    throw new ApiError(404, "Attachment not found");
  }

  const filename = attachment.filename;
  task.attachments.pull({ _id: attachmentId });
  await task.save();

  safeUnlinkAttachment(filename);

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Attachment removed successfully"));
});

const deleteTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  const task = await Task.findOneAndDelete({
    _id: taskId,
    project: projectId,
  });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  if (Array.isArray(task.attachments)) {
    for (const att of task.attachments) {
      safeUnlinkAttachment(att.filename);
    }
  }

  await SubTask.deleteMany({ task: task._id });

  return res
    .status(200)
    .json(new ApiResponse(200, task, "Task deleted successfully"));
});

const createSubTask = asyncHandler(async (req, res) => {
  const { projectId, taskId } = req.params;
  const { title } = req.body;

  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    throw new ApiError(400, "Invalid task ID");
  }

  const task = await Task.findOne({ _id: taskId, project: projectId });
  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const subTask = await SubTask.create({
    title: title.trim(),
    task: new mongoose.Types.ObjectId(taskId),
    createdBy: new mongoose.Types.ObjectId(req.user._id),
  });

  const populatedSubTask = await SubTask.findById(subTask._id).populate(
    "createdBy",
    "username fullName avatar",
  );

  return res
    .status(201)
    .json(
      new ApiResponse(201, populatedSubTask, "Subtask created successfully"),
    );
});

const updateSubTask = asyncHandler(async (req, res) => {
  const { projectId, subTaskId } = req.params;
  const { title, isCompleted } = req.body;

  if (!mongoose.Types.ObjectId.isValid(subTaskId)) {
    throw new ApiError(400, "Invalid subtask ID");
  }

  const subTask = await SubTask.findById(subTaskId);
  if (!subTask) {
    throw new ApiError(404, "Subtask not found");
  }

  const parentTask = await Task.findOne({
    _id: subTask.task,
    project: projectId,
  });
  if (!parentTask) {
    throw new ApiError(404, "Subtask does not belong to this project");
  }

  const isPrivileged = [
    UserRolesEnum.ADMIN,
    UserRolesEnum.PROJECT_ADMIN,
  ].includes(req.user.role);

  if (title !== undefined) {
    if (!isPrivileged) {
      throw new ApiError(
        403,
        "Only admins or project admins can rename subtasks",
      );
    }
    subTask.title = title.trim();
  }

  if (typeof isCompleted === "boolean") {
    subTask.isCompleted = isCompleted;
  }

  await subTask.save();

  const populatedSubTask = await SubTask.findById(subTask._id).populate(
    "createdBy",
    "username fullName avatar",
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, populatedSubTask, "Subtask updated successfully"),
    );
});

const deleteSubTask = asyncHandler(async (req, res) => {
  const { projectId, subTaskId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(subTaskId)) {
    throw new ApiError(400, "Invalid subtask ID");
  }

  const subTask = await SubTask.findById(subTaskId);
  if (!subTask) {
    throw new ApiError(404, "Subtask not found");
  }

  const parentTask = await Task.findOne({
    _id: subTask.task,
    project: projectId,
  });
  if (!parentTask) {
    throw new ApiError(404, "Subtask does not belong to this project");
  }

  await SubTask.findByIdAndDelete(subTaskId);

  return res
    .status(200)
    .json(new ApiResponse(200, subTask, "Subtask deleted successfully"));
});

export {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTaskAttachment,
  deleteTask,
  createSubTask,
  updateSubTask,
  deleteSubTask,
};
