import mongoose from 'mongoose'

export const STATUS_AVAILABLE = 'À prendre en charge'
export const STATUS_ASSIGNED = 'Affectée'
export const STATUS_IN_PROGRESS = 'En cours'
export const STATUS_COMPLETED = 'Terminée'

export const INTERVENTION_STATUSES = [
    STATUS_AVAILABLE,
    STATUS_ASSIGNED,
    STATUS_IN_PROGRESS,
    STATUS_COMPLETED
]

export const ACTIVE_STATUSES = [STATUS_ASSIGNED, STATUS_IN_PROGRESS]

// Mapping between canonical French status values and dashboard/CSS keys
export const STATUS_TO_KEY = {
    [STATUS_AVAILABLE]: 'available',
    [STATUS_ASSIGNED]: 'assigned',
    [STATUS_IN_PROGRESS]: 'inProgress',
    [STATUS_COMPLETED]: 'completed'
}

const historySchema = new mongoose.Schema({

    status: {
        type: String,
        enum: INTERVENTION_STATUSES,
        required: true
    },

    changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    changedAt: {
        type: Date,
        default: Date.now
    },

    note: {
        type: String,
        trim: true
    }
}, { _id: false })

const noteSchema = new mongoose.Schema({

    content: {
        type: String,
        required: true,
        trim: true
    },

    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
})

const interventionSchema = new mongoose.Schema({

    reference: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    titre: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true,
        default: ''
    },

    site: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Site',
        required: true
    },

    // Owner of the site, always derived server-side from the authenticated user
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // Inherited automatically from the site at creation time
    secteur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Secteur',
        required: true
    },

    // Inherited automatically from the site at creation time (GeoJSON Point)
    location: {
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
    },

    status: {
        type: String,
        enum: INTERVENTION_STATUSES,
        default: STATUS_AVAILABLE
    },

    technician: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },

    claimedAt: {
        type: Date,
        default: null
    },

    completedAt: {
        type: Date,
        default: null
    },

    history: {
        type: [historySchema],
        default: []
    },

    notes: {
        type: [noteSchema],
        default: []
    }

}, { timestamps: true })

interventionSchema.index({ client: 1, createdAt: -1 })
interventionSchema.index({ technician: 1, status: 1, createdAt: -1 })
interventionSchema.index({ status: 1 })
interventionSchema.index({ site: 1 })
interventionSchema.index({ location: '2dsphere' })

const Intervention = mongoose.model('Intervention', interventionSchema)

export default Intervention
