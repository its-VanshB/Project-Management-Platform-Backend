import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./data_base_connection.js";
import { User } from "../models/user.models.js";
import { Project } from "../models/project.models.js";
import { ProjectMember } from "../models/projectmember.models.js";
import { Task } from "../models/task.models.js";
import { SubTask } from "../models/subtask.models.js";
import { ProjectNote } from "../models/note.models.js";
import {
  UserRolesEnum,
  TaskStatusEnum,
  TaskPriorityEnum,
} from "../utils/constants.js";

const DEMO_PASSWORD = "Demo@123";

const DEMO_USERS = [
  {
    fullName: "Alex Rivera",
    username: "demo",
    email: "demo@projectflow.dev",
    password: DEMO_PASSWORD,
    isEmailVerified: true,
  },
  {
    fullName: "Priya Sharma",
    username: "priya",
    email: "priya@projectflow.dev",
    password: DEMO_PASSWORD,
    isEmailVerified: true,
  },
  {
    fullName: "Marcus Chen",
    username: "marcus",
    email: "marcus@projectflow.dev",
    password: DEMO_PASSWORD,
    isEmailVerified: true,
  },
  {
    fullName: "Sara Jenkins",
    username: "sara",
    email: "sara@projectflow.dev",
    password: DEMO_PASSWORD,
    isEmailVerified: true,
  },
];

const DEMO_PROJECT_NAMES = [
  "CloudSync SaaS Redesign",
  "Mobile Banking App v2",
  "AI Analytics Pipeline",
];

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

async function seed() {
  await connectDB();

  console.log("Cleaning existing demo data (preserving non-demo accounts)...");
  const existingProjects = await Project.find({
    name: { $in: DEMO_PROJECT_NAMES },
  }).select("_id");
  const existingProjectIds = existingProjects.map((p) => p._id);

  if (existingProjectIds.length > 0) {
    const existingTasks = await Task.find({
      project: { $in: existingProjectIds },
    }).select("_id");
    const existingTaskIds = existingTasks.map((t) => t._id);

    await Promise.all([
      SubTask.deleteMany({ task: { $in: existingTaskIds } }),
      Task.deleteMany({ project: { $in: existingProjectIds } }),
      ProjectNote.deleteMany({ project: { $in: existingProjectIds } }),
      ProjectMember.deleteMany({ project: { $in: existingProjectIds } }),
      Project.deleteMany({ _id: { $in: existingProjectIds } }),
    ]);
  }

  await User.deleteMany({
    email: { $in: DEMO_USERS.map((u) => u.email) },
  });

  console.log("Creating demo team users...");
  const usersByUsername = {};
  for (const userData of DEMO_USERS) {
    const created = await User.create(userData);
    usersByUsername[created.username] = created;
  }

  const alex = usersByUsername.demo;
  const priya = usersByUsername.priya;
  const marcus = usersByUsername.marcus;
  const sara = usersByUsername.sara;

  const projectsBlueprint = [
    {
      name: "CloudSync SaaS Redesign",
      description:
        "Modernize the CloudSync web workspace with a real-time Kanban board, role-based access control, and sub-second page transitions.",
      createdBy: alex._id,
      members: [
        { user: alex._id, role: UserRolesEnum.ADMIN },
        { user: priya._id, role: UserRolesEnum.PROJECT_ADMIN },
        { user: marcus._id, role: UserRolesEnum.MEMBER },
        { user: sara._id, role: UserRolesEnum.MEMBER },
      ],
      tasks: [
        {
          title: "Design unified token system & dark/light color palette",
          description:
            "Establish semantic CSS custom properties for surfaces, borders, badges, and status indicators with WCAG AA contrast compliance.",
          status: TaskStatusEnum.DONE,
          priority: TaskPriorityEnum.HIGH,
          assignedTo: marcus._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(-4),
          subtasks: [
            { title: "Audit contrast ratios for all status pills", isCompleted: true },
            { title: "Finalize spacing & elevation scale", isCompleted: true },
            { title: "Deliver Figma component handoff", isCompleted: true },
          ],
        },
        {
          title: "Implement JWT access & refresh token rotation",
          description:
            "Add HttpOnly cookie issuance, automatic silent refresh on 401 responses, and invalidation on logout.",
          status: TaskStatusEnum.DONE,
          priority: TaskPriorityEnum.URGENT,
          assignedTo: priya._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(-2),
          subtasks: [
            { title: "Add refresh-token rotation controller", isCompleted: true },
            { title: "Wire single-flight refresh lock in frontend API client", isCompleted: true },
          ],
        },
        {
          title: "Build drag-and-drop Kanban board with optimistic updates",
          description:
            "Allow team members to drag task cards across To Do, In Progress, and Done columns with instant UI feedback and rollback on failure.",
          status: TaskStatusEnum.IN_PROGRESS,
          priority: TaskPriorityEnum.HIGH,
          assignedTo: alex._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(3),
          subtasks: [
            { title: "Implement drag state & drop zone highlight", isCompleted: true },
            { title: "Connect PATCH /status endpoint", isCompleted: true },
            { title: "Add keyboard accessibility fallback", isCompleted: false },
          ],
        },
        {
          title: "Set up automated E2E regression test suite",
          description:
            "Cover auth flows, RBAC permission boundaries, task/subtask CRUD, and project cascade deletion against staging MongoDB.",
          status: TaskStatusEnum.IN_PROGRESS,
          priority: TaskPriorityEnum.MEDIUM,
          assignedTo: sara._id,
          assignedBy: priya._id,
          dueDate: daysFromNow(5),
          subtasks: [
            { title: "Verify member cannot delete admin-only resources", isCompleted: true },
            { title: "Add attachment upload & cleanup assertions", isCompleted: false },
          ],
        },
        {
          title: "Optimize dashboard aggregation pipeline indexes",
          description:
            "Add compound MongoDB indexes on ProjectMember(user, project) and Task(project, status) to keep P95 latency under 50ms.",
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.MEDIUM,
          assignedTo: priya._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(8),
          subtasks: [
            { title: "Run explain() on getProjects aggregation", isCompleted: false },
            { title: "Benchmark with 10k synthetic tasks", isCompleted: false },
          ],
        },
        {
          title: "Prepare production launch checklist & runbook",
          description:
            "Document environment variables, rollback steps, and monitoring alerts for the v2 release.",
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.LOW,
          assignedTo: alex._id,
          assignedBy: priya._id,
          dueDate: daysFromNow(12),
          subtasks: [],
        },
      ],
      notes: [
        {
          title: "Sprint 14 Architecture Decisions",
          content:
            "We standardized on Express 5 + Mongoose 9 with unified single-domain routing on Vercel (/api/* -> serverless Express, /* -> Vite React SPA). This eliminates third-party cookie issues in Safari and simplifies deployment configuration.",
          createdBy: alex._id,
        },
        {
          title: "RBAC Permission Matrix Sign-off",
          content:
            "Admin: full project & member lifecycle control.\nProject Admin: create/edit/delete tasks, subtasks, attachments, and moderate notes.\nMember: view workspace, drag task statuses, check off subtasks, and author notes.",
          createdBy: priya._id,
        },
        {
          title: "Design QA Feedback",
          content:
            "Sidebar collapses cleanly into a slide-over drawer below 768px. Kanban columns stack vertically on mobile/tablet so task cards remain easy to tap and read.",
          createdBy: marcus._id,
        },
      ],
    },
    {
      name: "Mobile Banking App v2",
      description:
        "Next-generation consumer banking experience featuring biometric login, instant peer transfers, and real-time spending insights.",
      createdBy: alex._id,
      members: [
        { user: alex._id, role: UserRolesEnum.ADMIN },
        { user: marcus._id, role: UserRolesEnum.PROJECT_ADMIN },
        { user: priya._id, role: UserRolesEnum.MEMBER },
        { user: sara._id, role: UserRolesEnum.MEMBER },
      ],
      tasks: [
        {
          title: "Integrate Passkey & WebAuthn biometric sign-in",
          description:
            "Support FaceID and TouchID authentication backed by FIDO2 challenge verification.",
          status: TaskStatusEnum.DONE,
          priority: TaskPriorityEnum.URGENT,
          assignedTo: priya._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(-5),
          subtasks: [
            { title: "Implement challenge generation endpoint", isCompleted: true },
            { title: "Verify signature replay protection", isCompleted: true },
          ],
        },
        {
          title: "Redesign instant transfer confirmation flow",
          description:
            "Reduce transfer steps from 5 screens to 2 while adding clear recipient verification and daily limit indicators.",
          status: TaskStatusEnum.IN_PROGRESS,
          priority: TaskPriorityEnum.HIGH,
          assignedTo: marcus._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(4),
          subtasks: [
            { title: "Prototype swipe-to-confirm interaction", isCompleted: true },
            { title: "Add insufficient-balance inline recovery state", isCompleted: false },
          ],
        },
        {
          title: "PCI-DSS security audit & penetration test prep",
          description:
            "Complete OWASP Mobile Top 10 checklist, rotate staging secrets, and verify rate limiting on auth endpoints.",
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.URGENT,
          assignedTo: alex._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(6),
          subtasks: [
            { title: "Run dependency vulnerability audit", isCompleted: true },
            { title: "Review API response headers & CSP policy", isCompleted: false },
          ],
        },
        {
          title: "Build monthly spending category breakdown widget",
          description:
            "Aggregate merchant MCC codes into interactive visual spending categories with budget alerts.",
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.MEDIUM,
          assignedTo: sara._id,
          assignedBy: marcus._id,
          dueDate: daysFromNow(10),
          subtasks: [],
        },
      ],
      notes: [
        {
          title: "Compliance & Audit Window",
          content:
            "External security auditors start review next Monday. Freeze all schema-breaking changes to transfer endpoints by Friday 5 PM.",
          createdBy: alex._id,
        },
        {
          title: "Beta Cohort Feedback Summary",
          content:
            "92% of beta testers completed their first transfer in under 15 seconds. Top request: export monthly statements as CSV/PDF.",
          createdBy: sara._id,
        },
      ],
    },
    {
      name: "AI Analytics Pipeline",
      description:
        "Real-time event ingestion, anomaly detection, and executive KPI reporting pipeline for enterprise workspaces.",
      createdBy: priya._id,
      members: [
        { user: priya._id, role: UserRolesEnum.ADMIN },
        { user: alex._id, role: UserRolesEnum.PROJECT_ADMIN },
        { user: sara._id, role: UserRolesEnum.MEMBER },
      ],
      tasks: [
        {
          title: "Deploy streaming event collector workers",
          description:
            "Ingest product telemetry events with idempotency keys and dead-letter retry queues.",
          status: TaskStatusEnum.DONE,
          priority: TaskPriorityEnum.HIGH,
          assignedTo: priya._id,
          assignedBy: priya._id,
          dueDate: daysFromNow(-3),
          subtasks: [
            { title: "Configure batch flush intervals", isCompleted: true },
            { title: "Verify dead-letter alerting", isCompleted: true },
          ],
        },
        {
          title: "Implement weekly anomaly detection digest",
          description:
            "Automatically flag >20% conversion drops or latency spikes and post actionable summaries.",
          status: TaskStatusEnum.IN_PROGRESS,
          priority: TaskPriorityEnum.HIGH,
          assignedTo: alex._id,
          assignedBy: priya._id,
          dueDate: daysFromNow(2),
          subtasks: [
            { title: "Tune rolling z-score threshold", isCompleted: true },
            { title: "Build digest preview template", isCompleted: false },
          ],
        },
        {
          title: "Add CSV & JSON export for custom date ranges",
          description:
            "Let analysts export filtered metric snapshots with streaming downloads to keep memory bounded.",
          status: TaskStatusEnum.TODO,
          priority: TaskPriorityEnum.MEDIUM,
          assignedTo: sara._id,
          assignedBy: alex._id,
          dueDate: daysFromNow(9),
          subtasks: [],
        },
      ],
      notes: [
        {
          title: "Latency SLA Target",
          content:
            "Pipeline end-to-end lag is currently averaging 1.4s against our 5s SLA. Next milestone is partitioning high-volume tenants.",
          createdBy: priya._id,
        },
        {
          title: "Data Retention Policy",
          content:
            "Raw event payloads retained for 30 days; hourly rollups retained for 24 months.",
          createdBy: alex._id,
        },
      ],
    },
  ];

  let totalTasks = 0;
  let totalSubtasks = 0;
  let totalNotes = 0;

  for (const projData of projectsBlueprint) {
    const project = await Project.create({
      name: projData.name,
      description: projData.description,
      createdBy: projData.createdBy,
    });

    await ProjectMember.insertMany(
      projData.members.map((m) => ({
        project: project._id,
        user: m.user,
        role: m.role,
      })),
    );

    for (const taskData of projData.tasks) {
      const task = await Task.create({
        title: taskData.title,
        description: taskData.description,
        project: project._id,
        assignedTo: taskData.assignedTo,
        assignedBy: taskData.assignedBy,
        status: taskData.status,
        priority: taskData.priority,
        dueDate: taskData.dueDate,
      });
      totalTasks += 1;

      if (taskData.subtasks.length > 0) {
        await SubTask.insertMany(
          taskData.subtasks.map((st) => ({
            title: st.title,
            task: task._id,
            isCompleted: st.isCompleted,
            createdBy: taskData.assignedBy,
          })),
        );
        totalSubtasks += taskData.subtasks.length;
      }
    }

    if (projData.notes.length > 0) {
      await ProjectNote.insertMany(
        projData.notes.map((n) => ({
          project: project._id,
          title: n.title,
          content: n.content,
          createdBy: n.createdBy,
        })),
      );
      totalNotes += projData.notes.length;
    }
  }

  console.log("Demo data seeded successfully!");
  console.log(
    `Created: ${DEMO_USERS.length} users, ${projectsBlueprint.length} projects, ${totalTasks} tasks, ${totalSubtasks} subtasks, ${totalNotes} notes.`,
  );
  console.log("Primary Demo Login -> demo@projectflow.dev / Demo@123");
}

seed()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
