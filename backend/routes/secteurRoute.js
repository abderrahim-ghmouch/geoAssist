import express from 'express'

import { protect } from '../middelwaes/authMilddelware.js'

import { getSecteurs } from '../controllers/secteurController.js'

const router = express.Router()

router.use(protect)

router.get('/', getSecteurs)

export default router
