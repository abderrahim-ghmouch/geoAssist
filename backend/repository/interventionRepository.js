import Intervention, {
    ACTIVE_STATUSES,
    STATUS_AVAILABLE,
    STATUS_ASSIGNED,
    STATUS_COMPLETED
} from '../models/interventionModel.js'
import Site from '../models/siteModel.js'
import Secteur from '../models/secteurModel.js'
import User from '../models/UserModel.js'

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

const populateDetailQuery = (query) =>
    query
        .populate('site', 'nom adresse location')
        .populate('secteur', 'code libelle')
        .populate('client', 'firstName lastName email')
        .populate('technician', 'firstName lastName email')
        .populate('history.changedBy', 'firstName lastName role')
        .populate('notes.author', 'firstName lastName role')

const createIntervention = async (data) => {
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
    return await populateDetailQuery(
        Intervention.findOne({ _id: interventionId, client: clientId })
    ).lean()
}

const findByIdPopulated = async (interventionId) => {
    return await populateDetailQuery(
        Intervention.findById(interventionId)
    ).lean()
}

const findAllByTechnician = async (technicianId, status = null) => {
    const filter = { technician: technicianId }
    if (status) filter.status = status

    return await Intervention.find(filter)
        .sort({ createdAt: -1 })
        .populate('site', 'nom adresse location')
        .populate('secteur', 'code libelle')
        .populate('client', 'firstName lastName email')
        .lean()
}

const findActiveMissionByTechnician = async (technicianId) => {
    return await Intervention.findOne({
        technician: technicianId,
        status: { $in: ACTIVE_STATUSES }
    })
        .populate('site', 'nom adresse location')
        .populate('secteur', 'code libelle')
        .lean()
}

// Geospatial search for open, unassigned interventions sorted by ascending distance (max 5)
const findNearbyOpenInterventions = async (coordinates, radiusKm, limit = 5) => {
    const maxDistanceMeters = radiusKm * 1000

    return await Intervention.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates
                },
                distanceField: 'distanceMeters',
                maxDistance: maxDistanceMeters,
                spherical: true,
                query: {
                    status: STATUS_AVAILABLE,
                    technician: null
                }
            }
        },
        { $sort: { distanceMeters: 1 } },
        { $limit: limit },
        {
            $lookup: {
                from: Site.collection.name,
                localField: 'site',
                foreignField: '_id',
                as: 'site'
            }
        },
        { $unwind: { path: '$site', preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: Secteur.collection.name,
                localField: 'secteur',
                foreignField: '_id',
                as: 'secteur'
            }
        },
        { $unwind: { path: '$secteur', preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: User.collection.name,
                localField: 'client',
                foreignField: '_id',
                as: 'client'
            }
        },
        { $unwind: { path: '$client', preserveNullAndEmptyArrays: true } },
        {
            $project: {
                reference: 1,
                titre: 1,
                description: 1,
                status: 1,
                location: 1,
                createdAt: 1,
                distanceMeters: { $round: ['$distanceMeters', 0] },
                distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
                site: {
                    _id: '$site._id',
                    nom: '$site.nom',
                    adresse: '$site.adresse',
                    location: '$site.location'
                },
                secteur: {
                    _id: '$secteur._id',
                    code: '$secteur.code',
                    libelle: '$secteur.libelle'
                },
                client: {
                    _id: '$client._id',
                    firstName: '$client.firstName',
                    lastName: '$client.lastName'
                }
            }
        }
    ])
}

const countNearbyOpenInterventions = async (coordinates, radiusKm = 5) => {
    const results = await Intervention.aggregate([
        {
            $geoNear: {
                near: {
                    type: 'Point',
                    coordinates
                },
                distanceField: 'distanceMeters',
                maxDistance: radiusKm * 1000,
                spherical: true,
                query: {
                    status: STATUS_AVAILABLE,
                    technician: null
                }
            }
        },
        { $count: 'count' }
    ])

    return results[0]?.count ?? 0
}

// Atomic assignment: succeeds ONLY if the intervention is still unassigned and available
const claimInterventionAtomically = async (interventionId, technicianId) => {
    const now = new Date()

    const updated = await populateDetailQuery(
        Intervention.findOneAndUpdate(
            {
                _id: interventionId,
                status: STATUS_AVAILABLE,
                technician: null
            },
            {
                $set: {
                    technician: technicianId,
                    status: STATUS_ASSIGNED,
                    claimedAt: now
                },
                $push: {
                    history: {
                        status: STATUS_ASSIGNED,
                        changedBy: technicianId,
                        changedAt: now,
                        note: 'Prise en charge — statut Affectée.'
                    }
                }
            },
            { new: true, runValidators: true }
        )
    ).lean()

    return updated
}

const updateStatusByTechnician = async (interventionId, technicianId, nextStatus, historyNote) => {
    const now = new Date()
    const setFields = { status: nextStatus }

    if (nextStatus === STATUS_COMPLETED) {
        setFields.completedAt = now
    }

    return await populateDetailQuery(
        Intervention.findOneAndUpdate(
            {
                _id: interventionId,
                technician: technicianId
            },
            {
                $set: setFields,
                $push: {
                    history: {
                        status: nextStatus,
                        changedBy: technicianId,
                        changedAt: now,
                        note: historyNote
                    }
                }
            },
            { new: true, runValidators: true }
        )
    ).lean()
}

const addNoteByTechnician = async (interventionId, technicianId, content) => {
    const now = new Date()

    return await populateDetailQuery(
        Intervention.findOneAndUpdate(
            {
                _id: interventionId,
                technician: technicianId
            },
            {
                $push: {
                    notes: {
                        content,
                        author: technicianId,
                        createdAt: now
                    }
                }
            },
            { new: true, runValidators: true }
        )
    ).lean()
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

const getTechnicianDashboardData = async (technicianId) => {
    const [activeMission, completedCount, recentInterventions] = await Promise.all([
        findActiveMissionByTechnician(technicianId),
        Intervention.countDocuments({ technician: technicianId, status: STATUS_COMPLETED }),
        Intervention.find({ technician: technicianId })
            .sort({ updatedAt: -1 })
            .limit(8)
            .select('reference titre status history notes createdAt updatedAt')
            .populate('history.changedBy', 'firstName lastName role')
            .populate('notes.author', 'firstName lastName role')
            .lean()
    ])

    // Flatten history + notes into a single recent activity feed sorted newest-first
    const events = []

    for (const inv of recentInterventions) {
        for (const h of inv.history ?? []) {
            events.push({
                type: 'status',
                interventionId: inv._id,
                reference: inv.reference,
                titre: inv.titre,
                status: h.status,
                text: h.note || defaultHistoryLabel(h.status),
                author: h.changedBy ?? null,
                at: h.changedAt
            })
        }

        for (const n of inv.notes ?? []) {
            events.push({
                type: 'note',
                interventionId: inv._id,
                reference: inv.reference,
                titre: inv.titre,
                text: n.content,
                author: n.author ?? null,
                at: n.createdAt
            })
        }
    }

    events.sort((a, b) => new Date(b.at) - new Date(a.at))

    return {
        activeMission,
        completedCount,
        recentActivity: events.slice(0, 8)
    }
}

const defaultHistoryLabel = (status) => {
    if (status === STATUS_AVAILABLE) return 'Intervention créée.'
    if (status === STATUS_ASSIGNED) return 'Prise en charge — statut Affectée.'
    if (status === 'En cours') return 'Intervention démarrée — statut En cours.'
    if (status === STATUS_COMPLETED) return 'Intervention terminée — statut Terminée.'
    return `Statut : ${status}`
}

export {
    createIntervention,
    findAllByClient,
    findByIdAndClient,
    findByIdPopulated,
    findAllByTechnician,
    findActiveMissionByTechnician,
    findNearbyOpenInterventions,
    countNearbyOpenInterventions,
    claimInterventionAtomically,
    updateStatusByTechnician,
    addNoteByTechnician,
    getClientStats,
    findRecentByClient,
    getTechnicianDashboardData
}
