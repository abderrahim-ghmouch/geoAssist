import mongoose from "mongoose";

const secteurSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },

    libelle: {
        type: String,
        required: true,
        trim: true
    },

    isActive: {
        type: Boolean,
        default: true
    }
});

const Secteur = mongoose.model("Secteur", secteurSchema);

export default Secteur;
