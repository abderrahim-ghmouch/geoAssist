// eslint-disable-next-line no-unused-vars
const errorMiddelware = function (err, req, res, next) {

    let statusCode = err.statusCode || 500
    let message = err.message || 'Something went wrong'

    // Mongoose: invalid ObjectId
    if (err.name === 'CastError') {
        statusCode = 400
        message = `Invalid ${err.path}: ${err.value}`
    }

    // Mongoose: schema validation failure
    if (err.name === 'ValidationError') {
        statusCode = 400
        message = Object.values(err.errors).map(e => e.message).join(', ')
    }

    if (statusCode === 500) {
        console.error(err)
        message = 'Internal server error'
    }

    res.status(statusCode).json({
        status: `${statusCode}`.startsWith('4') ? 'fail' : 'error',
        message
    })
}

export default errorMiddelware
