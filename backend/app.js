import express from 'express'

import userRouter from './routes/userRoute.js'
import siteRouter from './routes/siteRoute.js'
import secteurRouter from './routes/secteurRoute.js'
import interventionRouter from './routes/interventionRoute.js'
import dashboardRouter from './routes/dashboardRoute.js'

import AppError from './utils/AppError.js'
import errorMiddleware from './middelwaes/errorMiddleware.js'
import corsMiddleware from './middelwaes/corsMiddleware.js'

const app = express()

app.use(corsMiddleware)
app.use(express.json())

app.use('/api', userRouter)
app.use('/api/sites', siteRouter)
app.use('/api/secteurs', secteurRouter)
app.use('/api/interventions', interventionRouter)
app.use('/api/dashboard', dashboardRouter)

// Unknown routes
app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

app.use(errorMiddleware)

export default app
