export default function authorize(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    res.status(403).json({ success: false, message: "Your role cannot perform this action." });
  };
}
