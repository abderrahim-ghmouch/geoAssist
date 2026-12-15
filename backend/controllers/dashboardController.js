import * as interventionRepository from '../repository/interventionRepository.js'

import { STATUS_TO_KEY } from '../models/interventionModel.js'

import AppError from '../utils/AppError.js'

const DAY_MS = 24 * 60 * 60 * 1000

// Supported statistics periods (null = no lower bound)
const PERIODS = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    all: null
}

export const getClientDashboard = async function (req, res, next) {

    try {

        const period = req.query.period || '30d'

        if (!Object.hasOwn(PERIODS, period)) {
            throw new AppError(`Invalid period. Allowed values: ${Object.keys(PERIODS).join(', ')}`, 400)
        }

        const days = PERIODS[period]
        const since = days ? new Date(Date.now() - days * DAY_MS) : null

        // Client identity always comes from the verified JWT, never from the request
        const clientId = req.user._id

        const [stats, recentInterventions] = await Promise.all([
            interventionRepository.getClientStats(clientId, since),
            interventionRepository.findRecentByClient(clientId, since)
        ])

        const statusDistribution = {
            available: 0,
            assigned: 0,
            inProgress: 0,
            completed: 0
        }

        for (const { _id, count } of stats.byStatus) {
            const key = STATUS_TO_KEY[_id] ?? _id
            if (Object.hasOwn(statusDistribution, key)) {
                statusDistribution[key] = count
            }
        }

        const total = Object.values(statusDistribution).reduce((sum, n) => sum + n, 0)
        const active = statusDistribution.assigned + statusDistribution.inProgress

        const averageMs = stats.resolution[0]?.averageMs
        const averageResolutionHours = averageMs != null
            ? Math.round((averageMs / (60 * 60 * 1000)) * 10) / 10
            : null

        return res.status(200).json({
            status: 'success',
            data: {
                period,
                since,
                totals: {
                    total,
                    completed: statusDistribution.completed,
                    active,
                    available: statusDistribution.available
                },
                statusDistribution,
                averageResolutionHours,
                sectors: stats.bySecteur,
                recentInterventions
            }
        })

    } catch (error) {

        next(error)
    }
}
