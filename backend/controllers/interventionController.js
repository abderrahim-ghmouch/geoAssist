import * as interventionRepository from '../repository/interventionRepository.js'

import Site from '../models/siteModel.js'

import { INTERVENTION_STATUSES, STATUS_AVAILABLE } from '../models/interventionModel.js'

import AppError from '../utils/AppError.js'

export const getInterventions = async function (req, res, next) {

    try {

        const { status } = req.query

        if (status && !INTERVENTION_STATUSES.includes(status)) {
            throw new AppError(
                `Invalid status filter. Allowed values: ${INTERVENTION_STATUSES.join(', ')}`,
                400
            )
        }

        const interventions = await interventionRepository.findAllByClient(
            req.user._id,
            status || null
        )

        return res.status(200).json({
            status: 'success',
            results: interventions.length,
            data: {
                interventions
            }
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
            completedAt: null,
            history: [
                {
                    status: STATUS_AVAILABLE,
                    changedBy: req.user._id,
                    changedAt: new Date()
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

        const intervention = await interventionRepository.findByIdAndClient(
            req.params.id,
            req.user._id
        )

        if (!intervention) {
            throw new AppError('Intervention not found', 404)
        }

        return res.status(200).json({
            status: 'success',
            data: {
                intervention
            }
        })

    } catch (error) {

        next(error)
    }
}
