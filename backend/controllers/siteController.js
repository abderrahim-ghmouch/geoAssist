import * as siteRepository from '../repository/siteRepoistory.js'

import AppError from '../utils/AppError.js'

import Secteur from '../models/secteurModel.js'

const coordinatesDiffer = (currentCoords, nextCoords) => {
    if (!Array.isArray(currentCoords) || !Array.isArray(nextCoords) || nextCoords.length !== 2) {
        return true
    }
    return Number(currentCoords[0]) !== Number(nextCoords[0]) || Number(currentCoords[1]) !== Number(nextCoords[1])
}

export const createSite = async function (req, res, next) {

    try {

        const { nom, adresse, secteur, location } = req.body

        if (!nom || !adresse || !secteur || !location) {
            throw new AppError('All fields (nom, adresse, secteur, location) are required', 400)
        }

        const activeSector = await Secteur.findOne({
            _id: secteur,
            isActive: true
        })

        if (!activeSector) {
            throw new AppError('Sector not found or inactive', 400)
        }

        const site = await siteRepository.createSite({
            nom,
            adresse,
            secteur,
            location,
            client: req.user._id
        })

        return res.status(201).json({
            status: 'success',
            data: {
                site: {
                    ...site.toObject(),
                    interventionsCount: 0
                }
            }
        })
    } catch (error) {

        next(error)
    }
}

export const getSites = async function (req, res, next) {

    try {

        const sites = await siteRepository.findAllByClient(req.user._id)

        return res.status(200).json({
            status: 'success',
            results: sites.length,
            data: {
                sites
            }
        })

    } catch (error) {

        next(error)
    }
}

export const getSiteById = async function (req, res, next) {

    try {

        const site = await siteRepository.findByIdAndClient(req.params.id, req.user._id)

        if (!site) {
            throw new AppError('Site not found', 404)
        }

        return res.status(200).json({
            status: 'success',
            data: {
                site
            }
        })

    } catch (error) {

        next(error)
    }
}

export const updateSite = async function (req, res, next) {

    try {

        const { id } = req.params
        const { nom, adresse, secteur, location } = req.body

        const existingSite = await siteRepository.findByIdAndClient(id, req.user._id)

        if (!existingSite) {
            throw new AppError('Site not found', 404)
        }

        const updateData = {}

        if (nom !== undefined) {
            if (!String(nom).trim()) throw new AppError('Site name cannot be empty', 400)
            updateData.nom = nom
        }

        if (adresse !== undefined) {
            if (!String(adresse).trim()) throw new AppError('Address cannot be empty', 400)
            updateData.adresse = adresse
        }

        const locked = await siteRepository.hasInterventions(id)

        if (secteur !== undefined) {
            const currentSecteurId = existingSite.secteur?._id?.toString() ?? existingSite.secteur?.toString()
            if (secteur.toString() !== currentSecteurId) {
                if (locked) {
                    throw new AppError('Location and sector cannot be modified after the first intervention', 400)
                }

                const activeSector = await Secteur.findOne({ _id: secteur, isActive: true })
                if (!activeSector) {
                    throw new AppError('Sector not found or inactive', 400)
                }

                updateData.secteur = secteur
            }
        }

        if (location !== undefined) {
            if (coordinatesDiffer(existingSite.location?.coordinates, location?.coordinates)) {
                if (locked) {
                    throw new AppError('Location and sector cannot be modified after the first intervention', 400)
                }
                updateData.location = location
            }
        }

        const updatedSite = await siteRepository.updateSite(id, req.user._id, updateData)

        return res.status(200).json({
            status: 'success',
            data: {
                site: updatedSite
            }
        })

    } catch (error) {

        next(error)
    }
}
