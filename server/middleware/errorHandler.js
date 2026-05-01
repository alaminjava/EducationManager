function errorHandler(error, _req, res, next) {
  void next;

  if (error.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }

  return res.status(500).json({
    message: error.message || "Server error.",
  });
}

module.exports = errorHandler;
