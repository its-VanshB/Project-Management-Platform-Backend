import { Router } from "express";
import {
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
} from "../controllers/task.controller.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
  createTaskValidator,
  updateTaskValidator,
  createSubTaskValidator,
  updateSubTaskValidator,
} from "../validators/index.js";
import {
  verifyJWT,
  validateProjectPermission,
} from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { AvailableUserRole, UserRolesEnum } from "../utils/constants.js";

const router = Router();

router.use(verifyJWT);

const adminAndProjectAdmin = [UserRolesEnum.ADMIN, UserRolesEnum.PROJECT_ADMIN];

// Project Tasks
router
  .route("/:projectId")
  .get(validateProjectPermission(AvailableUserRole), getTasks)
  .post(
    validateProjectPermission(adminAndProjectAdmin),
    upload.array("attachments", 5),
    createTaskValidator(),
    validate,
    createTask,
  );

router
  .route("/:projectId/t/:taskId")
  .get(validateProjectPermission(AvailableUserRole), getTaskById)
  .put(
    validateProjectPermission(adminAndProjectAdmin),
    upload.array("attachments", 5),
    updateTaskValidator(),
    validate,
    updateTask,
  )
  .delete(validateProjectPermission(adminAndProjectAdmin), deleteTask);

router
  .route("/:projectId/t/:taskId/status")
  .patch(validateProjectPermission(AvailableUserRole), updateTaskStatus);

router
  .route("/:projectId/t/:taskId/attachments/:attachmentId")
  .delete(
    validateProjectPermission(adminAndProjectAdmin),
    deleteTaskAttachment,
  );

// Task Subtasks
router
  .route("/:projectId/t/:taskId/subtasks")
  .post(
    validateProjectPermission(adminAndProjectAdmin),
    createSubTaskValidator(),
    validate,
    createSubTask,
  );

router
  .route("/:projectId/st/:subTaskId")
  .put(
    validateProjectPermission(AvailableUserRole),
    updateSubTaskValidator(),
    validate,
    updateSubTask,
  )
  .delete(validateProjectPermission(adminAndProjectAdmin), deleteSubTask);

export default router;
