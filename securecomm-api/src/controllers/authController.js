const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/httpError");
const authService = require("../services/authService");
const { requireEmail, requireIdentifier, requireOtp, requireUsername } = require("../utils/validation");

const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    throw new HttpError(400, "username, email, and password are required.");
  }

  const result = await authService.register({
    username: requireUsername(username),
    email: requireEmail(email),
    password,
  });

  res.status(201).json({
    ok: true,
    message: "Registration successful. Continue with password + OTP login.",
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    throw new HttpError(400, "identifier and password are required.");
  }

  const result = await authService.login({
    identifier: requireIdentifier(identifier),
    password,
  });

  res.status(200).json({
    ok: true,
    message: "Password accepted. Continue with OTP verification.",
    data: result,
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { identifier, otp } = req.body;

  if (!identifier || !otp) {
    throw new HttpError(400, "identifier and otp are required.");
  }

  const result = await authService.verifyOtp({
    identifier: requireIdentifier(identifier),
    otp: requireOtp(otp),
  });

  res.status(200).json({
    ok: true,
    message: "OTP verified. Secure session created.",
    data: result,
  });
});

const logout = asyncHandler(async (req, res) => {
  const header = req.headers.authorization;
  const token = header && header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    throw new HttpError(400, "Authorization token is required for logout.");
  }

  await authService.logout(token);

  res.status(200).json({
    ok: true,
    message: "Session revoked successfully.",
  });
});

module.exports = {
  register,
  login,
  verifyOtp,
  logout,
};
