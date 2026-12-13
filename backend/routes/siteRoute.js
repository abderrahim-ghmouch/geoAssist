import express from 'express'

import { protect, restrictTo } from '../middelwaes/authMilddelware.js'

import {
    createSite,
    getSites,
    getSiteById,
    updateSite
} from '../controllers/siteController.js'

const router = express.Router()

router.use(protect)
router.use(restrictTo('Client'))

router.get('/', getSites)
router.get('/:id', getSiteById)
router.post('/', createSite)
router.patch('/:id', updateSite)

export default router
