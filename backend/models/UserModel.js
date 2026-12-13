import mongoose from 'mongoose'

const locationSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['Point'],
        required: true
    },
    coordinates: {
        type: [Number],
        required: true,
        validate: {
            validator: function (coordinates) {
                return (
                    Array.isArray(coordinates) &&
                    coordinates.length === 2 &&
                    coordinates.every(Number.isFinite) &&
                    coordinates[0] >= -180 &&
                    coordinates[0] <= 180 &&
                    coordinates[1] >= -90 &&
                    coordinates[1] <= 90
                )
            },
            message: 'Invalid GeoJSON coordinates'
        }
    }
}, { _id: false })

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
    },

    // Technician availability and last shared GeoJSON position
    isAvailable: {
        type: Boolean,
        default: true
    },

    location: {
        type: locationSchema,
        default: undefined
    },

    locationUpdatedAt: {
        type: Date,
        default: null
    },

    // Internal atomic guard preventing concurrent mission claims by the same technician
    claimingLock: {
        type: Boolean,
        default: false,
        select: false
    }

}, {
    timestamps: true
})

usershema.index({ location: '2dsphere' }, { sparse: true })

const User = mongoose.model('User', usershema)

export default User
