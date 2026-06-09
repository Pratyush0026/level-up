const { validationResult } = require('express-validator')

/**
 * Middleware to check express-validator results
 * Must be placed after validation rule arrays in route definitions
 */
module.exports = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg, // first error message
      errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
    })
  }
  next()
}
