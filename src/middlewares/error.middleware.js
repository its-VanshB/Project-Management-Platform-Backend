import mongoose from "mongoose";
import multer from "multer";
import { ApiError } from "../utils/api_error.js";

export const errorHandler = (err, req, res, next) => {
  let error = err;

  if (error instanceof multer.MulterError) {
    error = new ApiError(
      400,
      error.code === "LIMIT_FILE_SIZE"
        ? "File is too large. Maximum size is 5MB."
        : error.message,
    );
  } else if (error?.code === 11000) {
    const duplicateFields = Object.keys(error.keyPattern || {});
    const fieldLabel = duplicateFields.join(", ") || "field";
    error = new ApiError(
      409,
      `A record with this ${fieldLabel} already exists`,
    );
  } else if (error instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid ${error.path}: ${error.value}`);
  } else if (error instanceof mongoose.Error.ValidationError) {
    const extractedErrors = Object.values(error.errors).map((e) => ({
      [e.path]: e.message,
    }));
    error = new ApiError(422, "Validation failed", extractedErrors);
  } else if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = error.message || "Internal server error";
    error = new ApiError(statusCode, message, error?.errors || [], error.stack);
  }

  const response = {
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors || [],
    success: false,
    ...(process.env.NODE_ENV === "development" ? { stack: error.stack } : {}),
  };

  return res.status(error.statusCode).json(response);
};
