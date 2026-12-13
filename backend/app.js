import express from 'express'
import swaggerUi from 'swagger-ui-express'

import swaggerSpec from './config/swagger.js'
import userRouter from './routes/userRoute.js'
import siteRouter from './routes/siteRoute.js'
import secteurRouter from './routes/secteurRoute.js'
import interventionRouter from './routes/interventionRoute.js'
import technicienRouter from './routes/technicienRoute.js'
import dashboardRouter from './routes/dashboardRoute.js'

import AppError from './utils/AppError.js'
import errorMiddleware from './middelwaes/errorMiddleware.js'
import corsMiddleware from './middelwaes/corsMiddleware.js'

const app = express()

app.use(corsMiddleware)
app.use(express.json())

// Interactive Swagger UI & raw OpenAPI JSON spec
app.get('/api-docs.json', (req, res) => res.status(200).json(swaggerSpec))
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'GeoAssist API Docs'
}))

app.use('/api', userRouter)
app.use('/api/sites', siteRouter)
app.use('/api/secteurs', secteurRouter)
app.use('/api/interventions', interventionRouter)
app.use('/api/techniciens', technicienRouter)

app.use('/api/dashboard', dashboardRouter)

// Unknown routes
app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404))
})

app.use(errorMiddleware)

export default app
