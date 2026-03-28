function notFoundMiddleware(req, res, next) {
  res.status(404).json({
    ok: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorMiddleware(error, req, res, next) {
  const statusCode = error.statusCode || 500;

  res.status(statusCode).json({
    ok: false,
    message: error.message || "Internal server error",
  });
}

module.exports = {
  notFoundMiddleware,
  errorMiddleware,
};
