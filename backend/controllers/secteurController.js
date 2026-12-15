import Secteur from '../models/secteurModel.js'

export const getSecteurs = async function (req, res, next) {

    try {

        const [secteurs, inactiveCount] = await Promise.all([
            Secteur.find({ isActive: true }).sort({ libelle: 1 }).lean(),
            Secteur.countDocuments({ isActive: false })
        ])

        return res.status(200).json({
            status: 'success',
            results: secteurs.length,
            inactiveCount,
            data: {
                secteurs
            }
        })

    } catch (error) {

        next(error)
    }
}
