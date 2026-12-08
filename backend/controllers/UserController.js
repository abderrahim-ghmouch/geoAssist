import jwt from 'jsonwebtoken'

import dotenv from 'dotenv/config'

import bcrypt from 'bcrypt'

import AppError from '../utils/AppError.js';

import {
    findByemail
} from "../repository/userRepository";
import User from '../models/UserModel';


export const login = async function (req,res) {

    const {email, password }=req.body


    try {

        const user = await findByemail(email)

        if (!user) {

           throw new AppError('email not found',401)
            
        }

        const isMatch = await bcrypt.compare(user.password, password)

        if (!isMatch) {
            
            throw new AppError('invalide credinetals', 401)
        }


        const token = jwt.sign({

                userId: user._id,

                Role: user.role,

            }, procces.env.JWT_SECRET,

            {
                expiresIn: procees.env.JWT_EXPIRED_AT
            }
        )

        return res.status(200).json({

            message: 'login is passeed',
            token,
            user: {

                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });
    }

        catch (error) {

        next(error,error.message)
        }
 
}

