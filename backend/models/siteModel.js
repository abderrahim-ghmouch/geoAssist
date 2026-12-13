import mongoose from 'mongoose'


const siteSchema = new mongoose.Schema({
    

    nom: {
        type: String,
        required: true,
        trim: true
    },

    adresse: {
    type: String,
    required: true,
    trim: true
},
    client: {
        
        type: mongoose.Schema.Types.ObjectId,
        
        ref: 'User',
        required:true
    },
    secteur: {
        
            type: mongoose.Schema.Types.ObjectId,

            ref: 'Secteur',

            required: true

    },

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
                    );
                },
                message: "Invalid GeoJSON coordinates"
            }
        }
    }
}, { timestamps: true })

siteSchema.index({ location: '2dsphere' })

const Site = mongoose.model('Site', siteSchema)

export default Site 