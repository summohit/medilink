export function attachUser(req, res, next) {
  const userId = req.header("x-user-id");
  const role = req.header("x-user-role");

  if (userId && role) {
    req.user = { id: userId, role };
  } else {
    req.user = null;
  }

  next();
}

export function requireRole(roles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    return next();
  };
}
