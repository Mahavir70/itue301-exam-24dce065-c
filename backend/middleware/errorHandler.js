export function fail(status, message) {
  const error = new Error(message);
  error.publicStatus = status;
  throw error;
}

export default function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = error.publicStatus || 500;
  let message = error.publicStatus ? error.message : "The request could not be completed.";
  if (error.name === "ValidationError") {
    status = 400;
    message = Object.keys(error.errors).map(field => `Invalid ${field}.`).join(" ");
  } else if (error.code === 11000) {
    status = 409;
    message = "A record with these details already exists.";
  } else if (error.name === "CastError" || error.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid identifier or request body.";
  } else if (error.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large.";
  }
  if (status === 500) console.error("Request failed:", error.name);
  res.status(status).json({ success: false, message });
}
