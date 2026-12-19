const { AppError } = require('../lib');

function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const { value, error } = schema.validate(req[source], { abortEarly: false, stripUnknown: true, convert: true });
    if (error) {
      const details = error.details.map((d) => d.message);
      return next(new AppError(400, details[0], 'VALIDATION_ERROR', details));
    }
    req[source] = value;
    next();
  };
}

module.exports = { validate };
