import jwt from 'jsonwebtoken';
import UserModel from '../models/UserModel.js';
import AppError from '../utils/AppError.js';

// Verify JWT and identify the authenticated user
export const protect = async (req, res, next) => {
    try {
        

    

        const authHeader = req.headers.authorization;


        if (!authHeader || !authHeader.startsWith('Bearer ')) {
      
            throw new AppError('You are not authenticated', 401)
      
        }

        const token = authHeader.split(' ')[1];



        const decoded = jwt.verify(token, process.env.JWT_SECRET);


        // The login controller signs the token with { userId, Role }
        const user = await UserModel.findById(decoded.userId).select('-password');

        if (!user) {
            throw new AppError('User no longer exists', 401);
        }

        req.user = user;

        // 5. Continue to next middleware/controller
        next()

    } catch (error) {
        if (
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.TokenExpiredError
        ) {
            return next(new AppError('Invalid or expired token', 401));
        }

        next(error);
    }
};



export const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError('You do not have permission to perform this action', 403)
            );
        }

        next();
    };
};
