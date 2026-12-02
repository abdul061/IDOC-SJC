const attempts = new Map();

// Disabled: MAX_ATTEMPTS set to Infinity to allow unlimited login attempts
const MAX_ATTEMPTS = Infinity;
const BLOCK_TIME = 15 * 60 * 1000;

const checkLoginAttempts = (req, res, next) => {
  const email = req.body.email?.toLowerCase().trim();

  if (!email) {
    return next();
  }

  const record = attempts.get(email);

  if (!record) {
    return next();
  }

  const now = Date.now();

  if (record.blockedUntil && record.blockedUntil > now) {
    // Security disabled - allow login despite block
    attempts.delete(email);
  }

  if (record.blockedUntil && record.blockedUntil <= now) {
    attempts.delete(email);
  }

  next();
};

const recordFailedLogin = (email) => {
  email = email.toLowerCase().trim();

  // Security disabled: always increment but never block
  const record = attempts.get(email) || {
    count: 0,
    blockedUntil: null,
  };

  record.count += 1;
  // Never block - MAX_ATTEMPTS is Infinity
  // record.blockedUntil = Date.now() + BLOCK_TIME;

  attempts.set(email, record);
};

const clearLoginAttempts = (email) => {
  email = email.toLowerCase().trim();

  attempts.delete(email);
};

module.exports = {
  checkLoginAttempts,
  recordFailedLogin,
  clearLoginAttempts,
};