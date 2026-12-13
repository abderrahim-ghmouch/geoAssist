import * as userRepository from '../repository/userRepository.js'
import * as interventionRepository from '../repository/interventionRepository.js'
import AppError from '../utils/AppError.js'

const extractGeoJSONPoint = (body) => {
    if (!body || typeof body !== 'object') return null

    const candidate = body.location ?? body

    if (candidate.type !== undefined && candidate.type !== 'Point') {
        return null
    }

    let coordinates = candidate.coordinates
    if (!coordinates && candidate.longitude !== undefined && candidate.latitude !== undefined) {
        coordinates = [Number(candidate.longitude), Number(candidate.latitude)]
    }

    if (
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every((n) => typeof n === 'number' && Number.isFinite(n)) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90
    ) {
        return null
    }

    return {
        type: 'Point',
        coordinates: [coordinates[0], coordinates[1]]
    }
}

export const getMyProfile = async function (req, res, next) {
    try {
        const technician = await userRepository.findTechnicianById(req.user._id)

        if (!technician) {
            throw new AppError('Technician not found', 404)
        }

        return res.status(200).json({
            status: 'success',
            data: { technician }
        })
    } catch (error) {
        next(error)
    }
}

export const updateMyPosition = async function (req, res, next) {
    try {
        const point = extractGeoJSONPoint(req.body)

        if (!point) {
            throw new AppError(
                'Invalid GeoJSON Point. Expected { type: "Point", coordinates: [longitude, latitude] }',
                400
            )
        }

        const technician = await userRepository.updateTechnicianPosition(req.user._id, point)

        return res.status(200).json({
            status: 'success',
            data: { technician }
        })
    } catch (error) {
        next(error)
    }
}

export const updateMyDisponibilite = async function (req, res, next) {
    try {
        const raw = req.body?.isAvailable ?? req.body?.disponible

        if (typeof raw !== 'boolean') {
            throw new AppError('Field isAvailable (boolean) is required', 400)
        }

        const technician = await userRepository.updateTechnicianAvailability(req.user._id, raw)

        return res.status(200).json({
            status: 'success',
            data: { technician }
        })
    } catch (error) {
        next(error)
    }
}

export const getTechnicianDashboard = async function (req, res, next) {
    try {
        const technician = await userRepository.findTechnicianById(req.user._id)

        if (!technician) {
            throw new AppError('Technician not found', 404)
        }

        const hasValidPosition =
            Array.isArray(technician.location?.coordinates) &&
            technician.location.coordinates.length === 2

        const [dashboardData, nearbyWithin5km] = await Promise.all([
            interventionRepository.getTechnicianDashboardData(req.user._id),
            hasValidPosition
                ? interventionRepository.countNearbyOpenInterventions(technician.location.coordinates, 5)
                : Promise.resolve(0)
        ])

        return res.status(200).json({
            status: 'success',
            data: {
                technician,
                activeMission: dashboardData.activeMission,
                counts: {
                    activeMissions: dashboardData.activeMission ? 1 : 0,
                    completedInterventions: dashboardData.completedCount,
                    nearbyWithin5km
                },
                recentActivity: dashboardData.recentActivity
            }
        })
    } catch (error) {
        next(error)
    }
}
