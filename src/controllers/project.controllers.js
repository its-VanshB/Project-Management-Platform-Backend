import mongoose from "mongoose";
import { User } from "../models/user.models.js";
import { ProjectNote } from "../models/note.models.js";
import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { Task } from "../models/task.models.js";
import { SubTask } from "../models/subtask.models.js";
import { ApiResponse } from "../utils/api_response.js";
import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/async_handler.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";

const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const existingProject = await Project.findOne({ name: name.trim() });
  if (existingProject) {
    throw new ApiError(409, "A project with this name already exists");
  }

  const project = await Project.create({
    name: name.trim(),
    description: description?.trim() || "",
    createdBy: new mongoose.Types.ObjectId(req.user._id),
  });

  await ProjectMember.create({
    user: new mongoose.Types.ObjectId(req.user._id),
    project: new mongoose.Types.ObjectId(project._id),
    role: UserRolesEnum.ADMIN,
  });

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        {
          ...project.toObject(),
          members: 1,
          role: UserRolesEnum.ADMIN,
        },
        "Project created successfully",
      ),
    );
});

const getProjectById = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId).populate(
    "createdBy",
    "username fullName email avatar",
  );

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const [memberCount, taskCount, noteCount] = await Promise.all([
    ProjectMember.countDocuments({ project: project._id }),
    Task.countDocuments({ project: project._id }),
    ProjectNote.countDocuments({ project: project._id }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        ...project.toObject(),
        role: req.user.role,
        memberCount,
        taskCount,
        noteCount,
      },
      "Project fetched successfully",
    ),
  );
});

const getProjects = asyncHandler(async (req, res) => {
  const projects = await ProjectMember.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(req.user._id),
      },
    },
    {
      $lookup: {
        from: "projects",
        localField: "project",
        foreignField: "_id",
        as: "projectDetails",
        pipeline: [
          {
            $lookup: {
              from: "projectmembers",
              localField: "_id",
              foreignField: "project",
              as: "projectMembers",
            },
          },
          {
            $lookup: {
              from: "tasks",
              localField: "_id",
              foreignField: "project",
              as: "projectTasks",
            },
          },
          {
            $addFields: {
              members: { $size: "$projectMembers" },
              totalTasks: { $size: "$projectTasks" },
              completedTasks: {
                $size: {
                  $filter: {
                    input: "$projectTasks",
                    as: "t",
                    cond: { $eq: ["$$t.status", "done"] },
                  },
                },
              },
            },
          },
          {
            $project: {
              projectMembers: 0,
              projectTasks: 0,
            },
          },
        ],
      },
    },
    {
      $unwind: "$projectDetails",
    },
    {
      $project: {
        _id: "$projectDetails._id",
        name: "$projectDetails.name",
        description: "$projectDetails.description",
        createdBy: "$projectDetails.createdBy",
        createdAt: "$projectDetails.createdAt",
        updatedAt: "$projectDetails.updatedAt",
        members: "$projectDetails.members",
        totalTasks: "$projectDetails.totalTasks",
        completedTasks: "$projectDetails.completedTasks",
        role: 1,
      },
    },
    {
      $sort: { updatedAt: -1 },
    },
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, projects, "Projects fetched successfully"));
});

const getDashboardStats = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id);

  const memberships = await ProjectMember.find({ user: userId }).select(
    "project role",
  );
  const projectIds = memberships.map((m) => m.project);

  const [allTasks, assignedToMe, recentNotes] = await Promise.all([
    Task.find({ project: { $in: projectIds } })
      .populate("project", "name")
      .populate("assignedTo", "username fullName avatar")
      .sort({ updatedAt: -1 }),
    Task.find({ project: { $in: projectIds }, assignedTo: userId })
      .populate("project", "name")
      .sort({ updatedAt: -1 })
      .limit(10),
    ProjectNote.find({ project: { $in: projectIds } })
      .populate("project", "name")
      .populate("createdBy", "username fullName avatar")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const statusBreakdown = {
    todo: 0,
    in_progress: 0,
    done: 0,
  };

  for (const task of allTasks) {
    if (statusBreakdown[task.status] !== undefined) {
      statusBreakdown[task.status] += 1;
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        totalProjects: projectIds.length,
        totalTasks: allTasks.length,
        assignedTasksCount: assignedToMe.length,
        statusBreakdown,
        myTasks: assignedToMe,
        recentTasks: allTasks.slice(0, 8),
        recentNotes,
      },
      "Dashboard stats fetched successfully",
    ),
  );
});

const updateProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const { projectId } = req.params;

  const duplicate = await Project.findOne({
    name: name.trim(),
    _id: { $ne: projectId },
  });
  if (duplicate) {
    throw new ApiError(409, "Another project with this name already exists");
  }

  const project = await Project.findByIdAndUpdate(
    projectId,
    {
      $set: {
        name: name.trim(),
        description: description?.trim() ?? "",
      },
    },
    { returnDocument: "after" },
  );

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project updated successfully"));
});

const deleteProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findByIdAndDelete(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const tasks = await Task.find({ project: project._id }).select("_id");
  const taskIds = tasks.map((t) => t._id);

  await Promise.all([
    SubTask.deleteMany({ task: { $in: taskIds } }),
    Task.deleteMany({ project: project._id }),
    ProjectNote.deleteMany({ project: project._id }),
    ProjectMember.deleteMany({ project: project._id }),
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, project, "Project deleted successfully"));
});

const addMembersToProject = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const { projectId } = req.params;

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user) {
    throw new ApiError(404, "User with this email does not exist");
  }

  const projectMember = await ProjectMember.findOneAndUpdate(
    {
      user: new mongoose.Types.ObjectId(user._id),
      project: new mongoose.Types.ObjectId(projectId),
    },
    {
      $set: {
        user: new mongoose.Types.ObjectId(user._id),
        project: new mongoose.Types.ObjectId(projectId),
        role,
      },
    },
    {
      returnDocument: "after",
      upsert: true,
    },
  ).populate("user", "username fullName email avatar");

  return res
    .status(201)
    .json(
      new ApiResponse(201, projectMember, "Project member added successfully"),
    );
});

const getProjectMembers = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const project = await Project.findById(projectId);

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const projectMembers = await ProjectMember.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(projectId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "user",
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
      $addFields: {
        user: {
          $arrayElemAt: ["$user", 0],
        },
      },
    },
    {
      $project: {
        _id: 1,
        project: 1,
        user: 1,
        role: 1,
        createdAt: 1,
        updatedAt: 1,
      },
    },
    {
      $sort: { createdAt: 1 },
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projectMembers,
        "Project members fetched successfully",
      ),
    );
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const { newRole } = req.body;
  const { projectId, userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  if (!AvailableUserRole.includes(newRole)) {
    throw new ApiError(400, "Invalid role");
  }

  let projectMember = await ProjectMember.findOne({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId),
  });

  if (!projectMember) {
    throw new ApiError(404, "Project member not found");
  }

  if (
    projectMember.role === UserRolesEnum.ADMIN &&
    newRole !== UserRolesEnum.ADMIN
  ) {
    const adminCount = await ProjectMember.countDocuments({
      project: new mongoose.Types.ObjectId(projectId),
      role: UserRolesEnum.ADMIN,
    });
    if (adminCount <= 1) {
      throw new ApiError(
        400,
        "Cannot demote the last admin of the project. Assign another admin first.",
      );
    }
  }

  projectMember = await ProjectMember.findByIdAndUpdate(
    projectMember._id,
    { role: newRole },
    { returnDocument: "after" },
  ).populate("user", "username fullName email avatar");

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projectMember,
        "Project member role updated successfully",
      ),
    );
});

const deleteMember = asyncHandler(async (req, res) => {
  const { projectId, userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }

  const projectMember = await ProjectMember.findOne({
    user: new mongoose.Types.ObjectId(userId),
    project: new mongoose.Types.ObjectId(projectId),
  });

  if (!projectMember) {
    throw new ApiError(404, "Project member not found");
  }

  if (projectMember.role === UserRolesEnum.ADMIN) {
    const adminCount = await ProjectMember.countDocuments({
      project: new mongoose.Types.ObjectId(projectId),
      role: UserRolesEnum.ADMIN,
    });
    if (adminCount <= 1) {
      throw new ApiError(400, "Cannot remove the last admin of the project");
    }
  }

  await ProjectMember.findByIdAndDelete(projectMember._id);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        projectMember,
        "Project member removed successfully",
      ),
    );
});

export {
  getProjectById,
  getProjects,
  getDashboardStats,
  getProjectMembers,
  createProject,
  updateMemberRole,
  updateProject,
  deleteMember,
  deleteProject,
  addMembersToProject,
};
