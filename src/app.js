import "dotenv/config";
import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./db/data_base_connection.js";
import { uploadDir } from "./middlewares/multer.middleware.js";
import healthCheckRouter from "./routes/healthcheck.routes.js";
import authRouter from "./routes/auth.routes.js";
import projectRouter from "./routes/project.routes.js";
import taskRouter from "./routes/task.routes.js";
import noteRouter from "./routes/note.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

// Trust Vercel / reverse proxy headers (X-Forwarded-Proto, X-Forwarded-Host)
app.set("trust proxy", 1);

// CORS configuration
const configuredOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((o) => o.trim().replace(/\/$/, ""))
      .filter(Boolean)
  : ["http://localhost:5173"];

app.use((req, res, next) => {
  const sameHostOrigin = req.get("host")
    ? `${req.protocol}://${req.get("host")}`
    : null;

  return cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin?.replace(/\/$/, "");
      if (
        !normalizedOrigin ||
        configuredOrigins.includes("*") ||
        configuredOrigins.includes(normalizedOrigin) ||
        (sameHostOrigin && normalizedOrigin === sameHostOrigin)
      ) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "OPTIONS", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })(req, res, next);
});

// Basic middlewares
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use("/images", express.static(uploadDir));
app.use(express.static("public"));
app.use(cookieParser());

// Ensure MongoDB connection is ready for serverless invocations
const ensureDBConnected = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
};

// API Routes
app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth", ensureDBConnected, authRouter);
app.use("/api/v1/projects", ensureDBConnected, projectRouter);
app.use("/api/v1/tasks", ensureDBConnected, taskRouter);
app.use("/api/v1/notes", ensureDBConnected, noteRouter);

// Serve built frontend locally when running unified Express server (skipped on Vercel Services)
const frontendDistPath = path.resolve("./frontend/dist");
if (!process.env.VERCEL && fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get(/^\/(?!api\/).*/, (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.json({
      status: "ok",
      message: "ProjectFlow API is running",
      docs: "/api/v1/healthcheck",
    });
  });
}

// Global error handler
app.use(errorHandler);

export default app;
