import mongoose from 'mongoose'

import User from '../models/UserModel.js'


export const findByemail = function (email) {
    
return User.findOne({ email: email.trim().toLowerCase() }).select('+password')

}
