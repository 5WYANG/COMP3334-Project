const HttpError = require("./httpError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,32}$/;
const OTP_PATTERN = /^\d{6}$/;

function requireStringField(value, name, options = {}) {
  const {
    min = 1,
    max = 255,
    pattern = null,
    trim = true,
  } = options;

  if (typeof value !== "string") {
    throw new HttpError(400, `${name} must be a string.`);
  }

  const normalized = trim ? value.trim() : value;
  if (normalized.length < min) {
    throw new HttpError(400, `${name} must be at least ${min} characters.`);
  }

  if (normalized.length > max) {
    throw new HttpError(400, `${name} must be at most ${max} characters.`);
  }

  if (pattern && !pattern.test(normalized)) {
    throw new HttpError(400, `${name} format is invalid.`);
  }

  return normalized;
}

function optionalPositiveInteger(value, name, options = {}) {
  const { min = 1, max = Number.MAX_SAFE_INTEGER } = options;
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const normalized = Number(value);
  if (!Number.isInteger(normalized) || normalized < min || normalized > max) {
    throw new HttpError(400, `${name} must be an integer between ${min} and ${max}.`);
  }

  return normalized;
}

function requireIdentifier(value, name = "identifier") {
  return requireStringField(value, name, { min: 3, max: 255 });
}

function requireEmail(value, name = "email") {
  return requireStringField(value, name, {
    min: 5,
    max: 255,
    pattern: EMAIL_PATTERN,
  });
}

function requireUsername(value, name = "username") {
  return requireStringField(value, name, {
    min: 3,
    max: 32,
    pattern: USERNAME_PATTERN,
  });
}

function requireOtp(value) {
  return requireStringField(value, "otp", {
    min: 6,
    max: 6,
    pattern: OTP_PATTERN,
  });
}

function ensureJsonSize(value, name, maxBytes) {
  const serialized = JSON.stringify(value ?? null);
  const size = Buffer.byteLength(serialized, "utf8");
  if (size > maxBytes) {
    throw new HttpError(400, `${name} exceeds the maximum allowed size.`);
  }

  return value;
}

module.exports = {
  ensureJsonSize,
  optionalPositiveInteger,
  requireEmail,
  requireIdentifier,
  requireOtp,
  requireStringField,
  requireUsername,
};
