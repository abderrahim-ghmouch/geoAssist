import User from '../models/UserModel.js'

export const findByemail = function (email) {
    return User.findOne({ email: email.trim().toLowerCase() }).select('+password')
}

export const findTechnicianById = async function (technicianId) {
    return await User.findOne({ _id: technicianId, role: 'Technician' })
        .select('-password -claimingLock')
        .lean()
}

export const updateTechnicianPosition = async function (technicianId, location) {
    return await User.findOneAndUpdate(
        { _id: technicianId, role: 'Technician' },
        {
            $set: {
                location,
                locationUpdatedAt: new Date()
            }
        },
        { new: true, runValidators: true }
    )
        .select('-password -claimingLock')
        .lean()
}

export const updateTechnicianAvailability = async function (technicianId, isAvailable) {
    return await User.findOneAndUpdate(
        { _id: technicianId, role: 'Technician' },
        { $set: { isAvailable } },
        { new: true, runValidators: true }
    )
        .select('-password -claimingLock')
        .lean()
}

export const acquireClaimLock = async function (technicianId) {
    return await User.findOneAndUpdate(
        {
            _id: technicianId,
            role: 'Technician',
            claimingLock: { $ne: true }
        },
        { $set: { claimingLock: true } },
        { new: true }
    ).lean()
}

export const releaseClaimLock = async function (technicianId) {
    await User.updateOne(
        { _id: technicianId },
        { $set: { claimingLock: false } }
    )
}
