import Site from '../models/siteModel.js'
import Intervention from '../models/interventionModel.js'

const createSite = async (data) => {
    const site = await Site.create(data)
    return await site.populate('secteur', 'code libelle')
}

const findAllByClient = async (clientId) => {
    const [sites, counts] = await Promise.all([
        Site.find({ client: clientId })
            .sort({ createdAt: -1 })
            .populate('secteur', 'code libelle')
            .lean(),
        Intervention.aggregate([
            { $match: { client: clientId } },
            { $group: { _id: '$site', count: { $sum: 1 } } }
        ])
    ])

    const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]))

    return sites.map((site) => ({
        ...site,
        interventionsCount: countMap.get(site._id.toString()) ?? 0
    }))
}

const findByIdAndClient = async (siteId, clientId) => {
    const [site, interventionsCount] = await Promise.all([
        Site.findOne({ _id: siteId, client: clientId })
            .populate('secteur', 'code libelle')
            .lean(),
        Intervention.countDocuments({ site: siteId, client: clientId })
    ])

    if (!site) return null

    return {
        ...site,
        interventionsCount
    }
}

const existsByClient = async (siteId, clientId) => {
    return await Site.exists({
        _id: siteId,
        client: clientId
    })
}

const hasInterventions = async (siteId) => {
    return Boolean(await Intervention.exists({ site: siteId }))
}

const updateSite = async (siteId, clientId, data) => {
    const [updated, interventionsCount] = await Promise.all([
        Site.findOneAndUpdate(
            { _id: siteId, client: clientId },
            { $set: data },
            { new: true, runValidators: true }
        )
            .populate('secteur', 'code libelle')
            .lean(),
        Intervention.countDocuments({ site: siteId, client: clientId })
    ])

    if (!updated) return null

    return {
        ...updated,
        interventionsCount
    }
}

export {
    createSite,
    findAllByClient,
    findByIdAndClient,
    existsByClient,
    hasInterventions,
    updateSite
}
