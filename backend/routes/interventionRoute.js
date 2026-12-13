import express from 'express'

import { protect, restrictTo } from '../middelwaes/authMilddelware.js'

import {
    getInterventions,
    createIntervention,
    getNearbyInterventions,
    getInterventionById,
    claimIntervention,
    updateInterventionStatus,
    addInterventionNote
} from '../controllers/interventionController.js'

const router = express.Router()

router.use(protect)

// Nearby geospatial search must come BEFORE /:id
router.get('/proches', restrictTo('Technician'), getNearbyInterventions)

// Listing: Client sees own requests; Technician sees own assigned missions
router.get('/', restrictTo('Client', 'Technician'), getInterventions)

// Creation: Client only
router.post('/', restrictTo('Client'), createIntervention)

//Technician actions on a specific intervention
router.patch('/:id/prise-en-charge', restrictTo('Technician'), claimIntervention)
router.patch('/:id/statut', restrictTo('Technician'), updateInterventionStatus)
router.post('/:id/notes', restrictTo('Technician'), addInterventionNote)

// Detail view: Client (own) or Technician (assigned or open unassigned)
router.get('/:id', restrictTo('Client', 'Technician'), getInterventionById)

export default router
