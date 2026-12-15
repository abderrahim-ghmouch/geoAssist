import express from 'express'

import { protect, restrictTo } from '../middelwaes/authMilddelware.js'

import { getClientDashboard } from '../controllers/dashboardController.js'

const router = express.Router()

router.use(protect)

router.get('/client', restrictTo('Client'), getClientDashboard)

export default router
