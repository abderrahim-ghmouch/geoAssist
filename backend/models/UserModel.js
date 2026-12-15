import mongoose from 'mongoose'

const usershema = new mongoose.Schema({
    

    firstName: {
        type: String,
        required: true,
        trim: true
    },

    lastName: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: ['Client', 'Technician'],
        required: true
    }
          

}, {
    
    timestamps: true
});

const User = mongoose.model('User', usershema)

export default User

