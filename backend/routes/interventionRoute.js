import express from 'express'

import { protect, restrictTo } from '../middelwaes/authMilddelware.js'

import {
    getInterventions,
    createIntervention,
    getInterventionById
} from '../controllers/interventionController.js'

const router = express.Router()

router.use(protect)
router.use(restrictTo('Client'))

router.get('/', getInterventions)
router.post('/', createIntervention)
router.get('/:id', getInterventionById)

export default router
