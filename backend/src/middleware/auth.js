const jwt = require('jsonwebtoken');
const config = require('../config');
const { AppError } = require('../lib');

// roles kosong = semua pengguna login (staff & owner)
function requireAuth(...roles) {
  return (req, _res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next(new AppError(401, 'Silakan login terlebih dahulu.', 'UNAUTHENTICATED'));
    try {
      const payload = jwt.verify(token, config.jwtSecret);
      if (roles.length && !roles.includes(payload.role)) {
        return next(new AppError(403, 'Akun ini tidak punya akses ke fitur tersebut.', 'FORBIDDEN'));
      }
      req.user = { id: payload.sub, username: payload.username, role: payload.role };
      next();
    } catch {
      next(new AppError(401, 'Sesi login tidak valid atau sudah berakhir.', 'UNAUTHENTICATED'));
    }
  };
}

function signToken(user) {
  return jwt.sign({ username: user.username, role: user.role }, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn,
  });
}

module.exports = { requireAuth, signToken };
