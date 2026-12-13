// Minimal CORS handling so the Vite dev server / nginx frontend can reach the API.
// Allowed origins come from CLIENT_URL (comma separated); defaults cover local development.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5371,http://127.0.0.1:5371,http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)

const corsMiddleware = function (req, res, next) {

    const { origin } = req.headers

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Vary', 'Origin')
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS')
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    }

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204)
    }

    next()
}

export default corsMiddleware
