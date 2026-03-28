const bcrypt = require("bcryptjs");
const HttpError = require("../utils/httpError");
const userModel = require("../models/userModel");
const sessionModel = require("../models/sessionModel");
const { generateOtpSecret, verifyOtpToken } = require("./otpService");
const { createAuthToken, hashToken, computeExpiryDate } = require("./tokenService");
 
function validatePasswordPolicy(password) {
  if (typeof password !== "string" || password.length < 10 || password.length > 128) {
    throw new HttpError(400, "Password must be between 10 and 128 characters.");
  }

  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    throw new HttpError(400, "Password must include uppercase, lowercase, and numeric characters.");
  }
}

async function register({ username, email, password }) {
  validatePasswordPolicy(password);
  const existingUsername = await userModel.findByIdentifier(username);
  if (existingUsername) {
    throw new HttpError(409, "Username is already in use.");
  }

  const existingEmail = await userModel.findByIdentifier(email);
  if (existingEmail) {
    throw new HttpError(409, "Email is already in use.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const totpSecret = generateOtpSecret(email);

  const user = await userModel.createUser({
    username,
    email,
    passwordHash,
    totpSecret,
    totpEnabled: true,
  });

  return {
    user,
    otpBootstrapSecret: totpSecret,
  };
}

async function login({ identifier, password }) {
  const user = await userModel.findByIdentifier(identifier);
  if (!user) {
    throw new HttpError(401, "Invalid username/email or password.");
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    throw new HttpError(401, "Invalid username/email or password.");
  }

  return {
    userId: user.id,
    identifier: user.username || user.email,
    otpRequired: Boolean(user.totp_enabled),
  };
}

async function verifyOtp({ identifier, otp }) {
  const user = await userModel.findByIdentifier(identifier);
  if (!user) {
    throw new HttpError(401, "User not found for OTP verification.");
  }

  if (!user.totp_enabled) {
    throw new HttpError(400, "OTP must be enabled for this account.");
  }

  const otpValid = verifyOtpToken({ token: otp, secret: user.totp_secret });
  if (!otpValid) {
    throw new HttpError(401, "Invalid OTP code.");
  }

  const token = createAuthToken({
    sub: user.id,
    username: user.username,
    email: user.email,
  });
  const tokenHash = hashToken(token);
  const expiresAt = computeExpiryDate();

  await sessionModel.createSession({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
    },
  };
}

async function logout(token) {
  const tokenHash = hashToken(token);
  await sessionModel.revokeSessionByTokenHash(tokenHash);
}

module.exports = {
  register,
  login,
  verifyOtp,
  logout,
  validatePasswordPolicy,
};
