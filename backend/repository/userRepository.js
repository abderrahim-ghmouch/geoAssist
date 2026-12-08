import mongoose from 'mongoose'

import User from '../models/UserModel'


export const findByemail = function (email) {
    
return User.findOne({email}).select('+password')
}

