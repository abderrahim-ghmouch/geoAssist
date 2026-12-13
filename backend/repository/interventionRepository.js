import Intervention, { ACTIVE_STATUSES, STATUS_COMPLETED } from '../models/interventionModel.js'
import Secteur from '../models/secteurModel.js'

const buildClientMatch = (clientId, since) => ({
    client: clientId,
    ...(since && { createdAt: { $gte: since } })
})

// Generate the next unique reference in INT-XXXX format
const generateNextReference = async () => {
    const latest = await Intervention.findOne({ reference: /^INT-\d+$/ })
        .sort({ reference: -1 })
        .select('reference')
        .lean()

    const lastNumber = latest ? parseInt(latest.reference.slice(4), 10) : 0
    const nextNumber = Number.isFinite(lastNumber) ? lastNumber + 1 : 1

    return `INT-${String(nextNumber).padStart(4, '0')}`
}

const createIntervention = async (data) => {
    // Retry once in case of a rare concurrent reference collision
    for (let attempt = 0; attempt < 3; attempt++) {
        const reference = await generateNextReference()
        try {
            const doc = await Intervention.create({ ...data, reference })
            return await Intervention.findById(doc._id)
                .populate('site', 'nom adresse')
                .populate('secteur', 'code libelle')
                .populate('technician', 'firstName lastName')
                .lean()
        } catch (err) {
            if (err.code === 11000 && err.keyPattern?.reference && attempt < 2) {
                continue
            }
            throw err
        }
    }
}

const findAllByClient = async (clientId, status = null) => {
    const filter = { client: clientId }
    if (status) filter.status = status

    return await Intervention.find(filter)
        .sort({ createdAt: -1 })
        .populate('site', 'nom adresse')
        .populate('secteur', 'code libelle')
        .populate('technician', 'firstName lastName')
        .lean()
}

const findByIdAndClient = async (interventionId, clientId) => {
    return await Intervention.findOne({ _id: interventionId, client: clientId })
        .populate('site', 'nom adresse location')
        .populate('secteur', 'code libelle')
        .populate('technician', 'firstName lastName email')
        .populate('history.changedBy', 'firstName lastName role')
        .lean()
}

// Aggregated statistics for one client, optionally limited to interventions created after `since`
const getClientStats = async (clientId, since) => {

    const [result] = await Intervention.aggregate([
        { $match: buildClientMatch(clientId, since) },
        {
            $facet: {
                byStatus: [
                    { $group: { _id: '$status', count: { $sum: 1 } } }
                ],

                bySecteur: [
                    {
                        $group: {
                            _id: '$secteur',
                            total: { $sum: 1 },
                            completed: {
                                $sum: { $cond: [{ $eq: ['$status', STATUS_COMPLETED] }, 1, 0] }
                            },
                            active: {
                                $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] }
                            }
                        }
                    },
                    {
                        $lookup: {
                            from: Secteur.collection.name,
                            localField: '_id',
                            foreignField: '_id',
                            as: 'secteur'
                        }
                    },
                    { $unwind: '$secteur' },
                    {
                        $project: {
                            _id: 0,
                            secteurId: '$_id',
                            code: '$secteur.code',
                            libelle: '$secteur.libelle',
                            total: 1,
                            completed: 1,
                            active: 1
                        }
                    },
                    { $sort: { total: -1, code: 1 } }
                ],

                resolution: [
                    { $match: { status: STATUS_COMPLETED, completedAt: { $ne: null } } },
                    {
                        $group: {
                            _id: null,
                            averageMs: { $avg: { $subtract: ['$completedAt', '$createdAt'] } }
                        }
                    }
                ]
            }
        }
    ])

    return result
}

const findRecentByClient = async (clientId, since, limit = 5) => {
    return await Intervention.find(buildClientMatch(clientId, since))
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('reference titre status createdAt site secteur technician')
        .populate('site', 'nom adresse')
        .populate('secteur', 'code libelle')
        .populate('technician', 'firstName lastName')
}

export {
    createIntervention,
    findAllByClient,
    findByIdAndClient,
    getClientStats,
    findRecentByClient
}
