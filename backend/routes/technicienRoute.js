import express from 'express'

import { protect, restrictTo } from '../middelwaes/authMilddelware.js'

import {
    getMyProfile,
    updateMyPosition,
    updateMyDisponibilite,
    getTechnicianDashboard
} from '../controllers/technicienController.js'

const router = express.Router()

router.use(protect)
router.use(restrictTo('Technician'))

router.get('/me', getMyProfile)
router.get('/me/dashboard', getTechnicianDashboard)
router.patch('/me/position', updateMyPosition)
router.patch('/me/disponibilite', updateMyDisponibilite)

export default router
