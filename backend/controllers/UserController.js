import jwt from 'jsonwebtoken'

import dotenv from 'dotenv/config'

import bcrypt from 'bcrypt'

import AppError from '../utils/AppError.js';

import {
    findByemail
} from "../repository/userRepository.js";


export const login = async function (req, res, next) {

    const { email, password } = req.body


    try {

        if (!email || !password) throw new AppError('Email and password are required', 400)
        const user = await findByemail(email)

        if (!user) {

           throw new AppError('email not found',401)
            
        }

        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            
            throw new AppError('invalide credinetals', 401)
        }


        const token = jwt.sign({

                userId: user._id,

                Role: user.role,

            }, process.env.JWT_SECRET,

            {
                expiresIn: process.env.JWT_EXPIRES_IN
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
                role: user.role,
                isAvailable: user.isAvailable,
                location: user.location ?? null,
                locationUpdatedAt: user.locationUpdatedAt ?? null
            }
        });
    }

        catch (error) {

        if (error.statusCode) {

            return res.status(error.statusCode).json({ message: error.message })
        }

        next(error)
        }
 
}
