import * as interventionRepository from '../repository/interventionRepository.js'
import * as userRepository from '../repository/userRepository.js'

import Site from '../models/siteModel.js'

import {
    INTERVENTION_STATUSES,
    ACTIVE_STATUSES,
    STATUS_AVAILABLE,
    STATUS_ASSIGNED,
    STATUS_IN_PROGRESS,
    STATUS_COMPLETED
} from '../models/interventionModel.js'

import AppError from '../utils/AppError.js'

// Allowed status transitions for an assigned technician
const ALLOWED_TRANSITIONS = {
    [STATUS_ASSIGNED]: [STATUS_IN_PROGRESS],
    [STATUS_IN_PROGRESS]: [STATUS_COMPLETED],
    [STATUS_COMPLETED]: []
}

const TRANSITION_HISTORY_NOTE = {
    [STATUS_IN_PROGRESS]: 'Intervention démarrée — statut En cours.',
    [STATUS_COMPLETED]: 'Intervention terminée — statut Terminée.'
}

// Spherical Haversine distance in kilometers between two [lng, lat] pairs
const computeDistanceKm = (coordsA, coordsB) => {
    if (!Array.isArray(coordsA) || coordsA.length !== 2 || !Array.isArray(coordsB) || coordsB.length !== 2) {
        return null
    }

    const toRad = (deg) => (deg * Math.PI) / 180
    const [lng1, lat1] = coordsA
    const [lng2, lat2] = coordsB

    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2

    const earthRadiusKm = 6371
    return Math.round(earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100
}

export const getInterventions = async function (req, res, next) {

    try {

        const { status } = req.query

        if (status && !INTERVENTION_STATUSES.includes(status)) {
            throw new AppError(
                `Invalid status filter. Allowed values: ${INTERVENTION_STATUSES.join(', ')}`,
                400
            )
        }

        // Client listing (unchanged behavior)
        if (req.user.role === 'Client') {
            const interventions = await interventionRepository.findAllByClient(
                req.user._id,
                status || null
            )

            return res.status(200).json({
                status: 'success',
                results: interventions.length,
                data: { interventions }
            })
        }

        // Technician listing: interventions assigned to the authenticated technician
        const rawInterventions = await interventionRepository.findAllByTechnician(
            req.user._id,
            status || null
        )

        const techCoords = req.user.location?.coordinates

        // Put active mission first, then newest first
        const sorted = [...rawInterventions].sort((a, b) => {
            const aActive = ACTIVE_STATUSES.includes(a.status) ? 1 : 0
            const bActive = ACTIVE_STATUSES.includes(b.status) ? 1 : 0
            if (aActive !== bActive) return bActive - aActive
            return new Date(b.createdAt) - new Date(a.createdAt)
        })

        const interventions = sorted.map((inv) => ({
            ...inv,
            distanceKm: ACTIVE_STATUSES.includes(inv.status)
                ? computeDistanceKm(techCoords, inv.location?.coordinates)
                : null
        }))

        return res.status(200).json({
            status: 'success',
            results: interventions.length,
            data: { interventions }
        })

    } catch (error) {

        next(error)
    }
}

export const createIntervention = async function (req, res, next) {

    try {

        const { titre, description, site, status, technician } = req.body

        if (status !== undefined || technician !== undefined) {
            throw new AppError('Clients cannot set intervention status or assign a technician', 403)
        }

        if (!titre || !String(titre).trim()) {
            throw new AppError('Intervention title (titre) is required', 400)
        }

        if (!site) {
            throw new AppError('Site is required', 400)
        }

        // Enforce ownership: the site must belong to the authenticated Client
        const ownedSite = await Site.findOne({
            _id: site,
            client: req.user._id
        }).lean()

        if (!ownedSite) {
            throw new AppError('Site not found or does not belong to you', 404)
        }

        const intervention = await interventionRepository.createIntervention({
            titre: String(titre).trim(),
            description: description ? String(description).trim() : '',
            client: req.user._id,
            site: ownedSite._id,
            secteur: ownedSite.secteur,
            location: ownedSite.location,
            status: STATUS_AVAILABLE,
            technician: null,
            claimedAt: null,
            completedAt: null,
            history: [
                {
                    status: STATUS_AVAILABLE,
                    changedBy: req.user._id,
                    changedAt: new Date(),
                    note: 'Intervention créée.'
                }
            ]
        })

        return res.status(201).json({
            status: 'success',
            data: {
                intervention
            }
        })

    } catch (error) {

        next(error)
    }
}

export const getInterventionById = async function (req, res, next) {

    try {

        if (req.user.role === 'Client') {
            const intervention = await interventionRepository.findByIdAndClient(
                req.params.id,
                req.user._id
            )

            if (!intervention) {
                throw new AppError('Intervention not found', 404)
            }

            return res.status(200).json({
                status: 'success',
                data: { intervention }
            })
        }

        // Technician: can inspect an intervention assigned to them OR an unassigned open intervention
        const intervention = await interventionRepository.findByIdPopulated(req.params.id)

        if (!intervention) {
            throw new AppError('Intervention not found', 404)
        }

        const assignedTechId = intervention.technician?._id?.toString() ?? intervention.technician?.toString() ?? null
        const isAssignedToMe = assignedTechId === req.user._id.toString()
        const isOpenUnassigned = assignedTechId === null && intervention.status === STATUS_AVAILABLE

        if (!isAssignedToMe && !isOpenUnassigned) {
            throw new AppError('You do not have access to this intervention', 403)
        }

        const distanceKm = computeDistanceKm(
            req.user.location?.coordinates,
            intervention.location?.coordinates
        )

        return res.status(200).json({
            status: 'success',
            data: {
                intervention: {
                    ...intervention,
                    distanceKm
                }
            }
        })

    } catch (error) {

        next(error)
    }
}

export const getNearbyInterventions = async function (req, res, next) {

    try {

        const rawRadius = req.query.radius ?? req.query.rayon ?? '5'
        const radiusKm = Number(rawRadius)

        if (!Number.isFinite(radiusKm) || radiusKm < 0.1 || radiusKm > 50) {
            throw new AppError('Search radius must be a number between 0.1 and 50 km', 400)
        }

        // Rule 1: technician must be available
        if (!req.user.isAvailable) {
            throw new AppError(
                'Vous devez être disponible pour rechercher des interventions à proximité.',
                403
            )
        }

        // Rule 2: technician must have shared a valid GeoJSON position
        const coords = req.user.location?.coordinates
        if (!Array.isArray(coords) || coords.length !== 2 || !coords.every(Number.isFinite)) {
            throw new AppError(
                'Veuillez d’abord définir votre position géographique.',
                400
            )
        }

        // Rule 3: technician must not have an active mission
        const activeMission = await interventionRepository.findActiveMissionByTechnician(req.user._id)
        if (activeMission) {
            throw new AppError(
                `Vous avez déjà une mission active (${activeMission.reference}). Terminez-la avant d’en rechercher une autre.`,
                409
            )
        }

        const interventions = await interventionRepository.findNearbyOpenInterventions(coords, radiusKm, 5)

        return res.status(200).json({
            status: 'success',
            results: interventions.length,
            data: {
                radiusKm,
                technicianLocation: req.user.location,
                interventions
            }
        })

    } catch (error) {

        next(error)
    }
}

export const claimIntervention = async function (req, res, next) {

    try {

        if (!req.user.isAvailable) {
            throw new AppError(
                'Passez en statut disponible avant de prendre en charge une intervention.',
                403
            )
        }

        // Per-technician atomic lock prevents the same technician from claiming 2 missions concurrently
        const lockedTech = await userRepository.acquireClaimLock(req.user._id)
        if (!lockedTech) {
            throw new AppError('Une prise en charge est déjà en cours pour votre compte.', 409)
        }

        try {
            const activeMission = await interventionRepository.findActiveMissionByTechnician(req.user._id)
            if (activeMission) {
                throw new AppError(
                    `Vous avez déjà une mission active (${activeMission.reference}). Terminez-la avant d’en prendre une autre.`,
                    409
                )
            }

            // Atomic claim: succeeds only if status === 'À prendre en charge' && technician === null
            const claimed = await interventionRepository.claimInterventionAtomically(
                req.params.id,
                req.user._id
            )

            if (!claimed) {
                const exists = await interventionRepository.findByIdPopulated(req.params.id)
                if (!exists) {
                    throw new AppError('Intervention not found', 404)
                }
                throw new AppError('Cette intervention a déjà été prise en charge par un autre technicien.', 409)
            }

            return res.status(200).json({
                status: 'success',
                data: { intervention: claimed }
            })
        } finally {
            await userRepository.releaseClaimLock(req.user._id)
        }

    } catch (error) {

        next(error)
    }
}

export const updateInterventionStatus = async function (req, res, next) {

    try {

        const nextStatus = req.body?.status ?? req.body?.statut

        if (!nextStatus || !INTERVENTION_STATUSES.includes(nextStatus)) {
            throw new AppError(
                `Invalid status. Allowed values: ${INTERVENTION_STATUSES.join(', ')}`,
                400
            )
        }

        const existing = await interventionRepository.findByIdPopulated(req.params.id)

        if (!existing) {
            throw new AppError('Intervention not found', 404)
        }

        const assignedTechId = existing.technician?._id?.toString() ?? existing.technician?.toString() ?? null
        if (assignedTechId !== req.user._id.toString()) {
            throw new AppError('Seul le technicien affecté peut modifier le statut de cette intervention.', 403)
        }

        const allowedNext = ALLOWED_TRANSITIONS[existing.status] ?? []
        if (!allowedNext.includes(nextStatus)) {
            throw new AppError(
                `Transition de statut invalide : « ${existing.status} » vers « ${nextStatus} ».`,
                400
            )
        }

        const updated = await interventionRepository.updateStatusByTechnician(
            req.params.id,
            req.user._id,
            nextStatus,
            TRANSITION_HISTORY_NOTE[nextStatus]
        )

        return res.status(200).json({
            status: 'success',
            data: { intervention: updated }
        })

    } catch (error) {

        next(error)
    }
}

export const addInterventionNote = async function (req, res, next) {

    try {

        const rawContent = req.body?.content ?? req.body?.note
        const content = rawContent !== undefined ? String(rawContent).trim() : ''

        if (!content) {
            throw new AppError('Le contenu de la note est obligatoire.', 400)
        }

        const existing = await interventionRepository.findByIdPopulated(req.params.id)

        if (!existing) {
            throw new AppError('Intervention not found', 404)
        }

        const assignedTechId = existing.technician?._id?.toString() ?? existing.technician?.toString() ?? null
        if (assignedTechId !== req.user._id.toString()) {
            throw new AppError('Seul le technicien affecté peut ajouter une note à cette intervention.', 403)
        }

        if (existing.status === STATUS_COMPLETED) {
            throw new AppError('Intervention terminée : le journal est en lecture seule.', 400)
        }

        const updated = await interventionRepository.addNoteByTechnician(
            req.params.id,
            req.user._id,
            content
        )

        return res.status(201).json({
            status: 'success',
            data: { intervention: updated }
        })

    } catch (error) {

        next(error)
    }
}
