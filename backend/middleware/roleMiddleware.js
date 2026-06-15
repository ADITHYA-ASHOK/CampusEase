// backend/middleware/roleMiddleware.js
// Concept: Role-Based Access Control (RBAC) middleware to enforce security boundaries.

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // req.user is populated by the preceding 'protect' middleware
    if (!req.user) {
      return res.status(401).json({
        message: "Not Authenticated: User context missing",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Access denied for role: ${req.user.role}`,
      });
    }

    next();
  };
};

module.exports = { authorizeRoles };
