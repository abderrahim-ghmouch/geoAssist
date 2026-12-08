import express from 'express'

import {login} from '../controllers/UserController'


const router=express.Router()




router.post('/login',login)
    
export default router
