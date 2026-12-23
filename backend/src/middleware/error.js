const { AppError } = require('../lib');

function notFound(_req, _res, next) {
  next(new AppError(404, 'Endpoint tidak ditemukan.', 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') err = new AppError(400, 'Format JSON tidak valid.', 'BAD_JSON');
  if (err.type === 'entity.too.large') err = new AppError(413, 'Data terlalu besar.', 'TOO_LARGE');
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    success: false,
    code: err.code || 'INTERNAL_ERROR',
    // AppError sengaja ditulis ramah pengguna (mis. layanan AI mati); hanya error tak terduga yang disamarkan
    message: status >= 500 && !(err instanceof AppError) ? 'Terjadi kesalahan pada server. Coba lagi sebentar lagi.' : err.message,
    details: err.details,
  });
}

module.exports = { notFound, errorHandler };
