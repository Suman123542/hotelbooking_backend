function errorHandler(err, _req, res, _next) {
  // eslint-disable-next-line no-console
  console.error(err);
  const status = err.statusCode || 500;
  const message = err.message || "Something went wrong on the server.";
  res.status(status).json({ message });
}

module.exports = errorHandler;
