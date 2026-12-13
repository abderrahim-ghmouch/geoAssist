import dotenv from 'dotenv'

import path from 'path'

import { fileURLToPath } from 'url'

import mongoose from "mongoose"
import bcrypt from "bcrypt"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../.env') })
dotenv.config()

import connectDB from "./config/db.js"
import User from "./models/UserModel.js"
import Secteur from "./models/secteurModel.js"
import Site from "./models/siteModel.js"
import Intervention from "./models/interventionModel.js"

// seed user

const users = [{
        firstName: "islam",
        lastName: "machachev",
        email: "islam2009@gmail.com",
        password: "Client123!",
        role: "Client"
    },
    {
        firstName: "innas",
        lastName: "salli",
        email: "innas2008@gmail.com",
        password: "Technician123!",
        role: "Technician",
        isAvailable: true,
        location: {
            type: "Point",
            coordinates: [-9.2368, 32.2995]
        }
    },
    {
        firstName: "ahmed",
        lastName: "ali",
        email: "ahmed@example.com",
        password: "Client123!",
        role: "Client"
    },
    {
        firstName: "youssef",
        lastName: "karim",
        email: "youssef@example.com",
        password: "Technician123!",
        role: "Technician",
        isAvailable: true,
        location: {
            type: "Point",
            coordinates: [-9.2390, 32.2975]
        }
    }
]

// 2. Sectors
const secteursData = [{
        code: "SAFI-NORD",
        libelle: "Safi Nord",
        isActive: true
    },
    {
        code: "SAFI-CENTRE",
        libelle: "Safi Centre",
        isActive: true
    },
    {
        code: "SAFI-SUD",
        libelle: "Safi Sud",
        isActive: true
    }
]

// 3. Sites
const seedSites = async () => {
    const clients = await User.find({
        role: "Client"
    })
    const secteurs = await Secteur.find()

    if (clients.length < 2 || secteurs.length < 3) {
        throw new Error("Seed clients and sectors before seeding sites.")
    }

    const secteurMap = Object.fromEntries(
        secteurs.map(s => [s.code, s._id])
    )

    const sites = [{
            nom: "Usine Nord",
            adresse: "Zone industrielle Nord, Safi",
            client: clients[0]._id,
            secteur: secteurMap["SAFI-NORD"],
            location: {
                type: "Point",
                coordinates: [-9.2372, 32.2994]
            }
        },
        {
            nom: "Entrepôt Nord",
            adresse: "Route de Marrakech, Safi",
            client: clients[0]._id,
            secteur: secteurMap["SAFI-NORD"],
            location: {
                type: "Point",
                coordinates: [-9.2300, 32.3050]
            }
        },
        {
            nom: "Atelier Centre",
            adresse: "Centre-ville, Safi",
            client: clients[0]._id,
            secteur: secteurMap["SAFI-CENTRE"],
            location: {
                type: "Point",
                coordinates: [-9.2370, 32.2990]
            }
        },
        {
            nom: "Usine Centre",
            adresse: "Avenue Hassan II, Safi",
            client: clients[1]._id,
            secteur: secteurMap["SAFI-CENTRE"],
            location: {
                type: "Point",
                coordinates: [-9.2400, 32.2960]
            }
        },
        {
            nom: "Dépôt Sud",
            adresse: "Route de Jorf, Safi",
            client: clients[1]._id,
            secteur: secteurMap["SAFI-SUD"],
            location: {
                type: "Point",
                coordinates: [-9.2450, 32.2900]
            }
        },
        {
            nom: "Atelier Sud",
            adresse: "Zone Sud, Safi",
            client: clients[1]._id,
            secteur: secteurMap["SAFI-SUD"],
            location: {
                type: "Point",
                coordinates: [-9.2500, 32.2850]
            }
        }
    ]

    for (const site of sites) {
        await Site.updateOne({
            nom: site.nom,
            client: site.client
        }, {
            $setOnInsert: site
        }, {
            upsert: true
        })
    }

    console.log("Sites seeded successfully")
}
// seed users
const seedUsers = async () => {
    for (const user of users) {
        const hashedPassword = await bcrypt.hash(user.password, 10)

        const techDefaults = user.role === "Technician" && user.location ? {
            isAvailable: user.isAvailable ?? true,
            location: user.location,
            locationUpdatedAt: new Date()
        } : {}

        const result = await User.updateOne({
            email: user.email
        }, {
            ...(Object.keys(techDefaults).length > 0 ? { $set: techDefaults } : {}),
            $setOnInsert: {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                password: hashedPassword
            }
        }, {
            upsert: true
        })

        console.log(
            result.upsertedCount > 0 ?
            `Created: ${user.email}` :
            `Already exists: ${user.email}`
        )
    }
}

// seed sectors
const seedSecteurs = async () => {
    for (const secteur of secteursData) {
        await Secteur.updateOne({
            code: secteur.code
        }, {
            $setOnInsert: secteur
        }, {
            upsert: true
        })
    }

    console.log("Secteurs seeded successfully")
}

// seed interventions (dates are relative to now so every dashboard period has data)
const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000

const interventionsData = [
    { reference: "INT-0401", titre: "Panne compresseur ligne 2", site: "Usine Nord", client: "islam2009@gmail.com", status: "Terminée", technician: "innas2008@gmail.com", daysAgo: 2, resolvedAfterHours: 5 },
    {
        reference: "INT-0402",
        titre: "Fuite hydraulique quai B",
        site: "Entrepôt Nord",
        client: "islam2009@gmail.com",
        status: "En cours",
        technician: "innas2008@gmail.com",
        daysAgo: 1,
        notes: [
            "En route vers le quai B. Arrivée estimée dans 15 minutes.",
            "Fuite identifiée sur le flexible principal, remplacement du raccord en cours."
        ]
    },
    { reference: "INT-0403", titre: "Contrôle tableau électrique", site: "Atelier Centre", client: "islam2009@gmail.com", status: "À prendre en charge", daysAgo: 4 },
    { reference: "INT-0404", titre: "Remplacement capteurs", site: "Atelier Centre", client: "islam2009@gmail.com", status: "À prendre en charge", daysAgo: 6 },
    { reference: "INT-0405", titre: "Maintenance préventive chaudière", site: "Usine Nord", client: "islam2009@gmail.com", status: "Terminée", technician: "youssef@example.com", daysAgo: 18, resolvedAfterHours: 26 },
    { reference: "INT-0406", titre: "Réparation porte sectionnelle", site: "Entrepôt Nord", client: "islam2009@gmail.com", status: "À prendre en charge", daysAgo: 25 },
    { reference: "INT-0407", titre: "Audit éclairage", site: "Atelier Centre", client: "islam2009@gmail.com", status: "Terminée", technician: "innas2008@gmail.com", daysAgo: 60, resolvedAfterHours: 9 },
    { reference: "INT-0408", titre: "Inspection toiture", site: "Usine Nord", client: "islam2009@gmail.com", status: "Terminée", technician: "youssef@example.com", daysAgo: 120, resolvedAfterHours: 48 },
    { reference: "INT-0409", titre: "Panne climatisation", site: "Usine Centre", client: "ahmed@example.com", status: "À prendre en charge", daysAgo: 3 },
    { reference: "INT-0410", titre: "Révision groupe électrogène", site: "Dépôt Sud", client: "ahmed@example.com", status: "Terminée", technician: "youssef@example.com", daysAgo: 12, resolvedAfterHours: 7 },
    { reference: "INT-0411", titre: "Fuite toiture atelier", site: "Atelier Sud", client: "ahmed@example.com", status: "À prendre en charge", daysAgo: 8 }
]

const STATUS_FLOW = ["À prendre en charge", "Affectée", "En cours", "Terminée"]

const HISTORY_NOTES = {
    "À prendre en charge": "Intervention créée.",
    "Affectée": "Prise en charge — statut Affectée.",
    "En cours": "Intervention démarrée — statut En cours.",
    "Terminée": "Intervention terminée — statut Terminée."
}

const seedInterventions = async () => {
    const users = await User.find({})
    const userMap = Object.fromEntries(users.map(u => [u.email, u]))

    for (const data of interventionsData) {
        const client = userMap[data.client]
        const site = client && await Site.findOne({ nom: data.site, client: client._id })

        if (!site) {
            console.warn(`Skipping intervention "${data.titre}": site not found`)
            continue
        }

        const technician = data.technician ? userMap[data.technician] : null
        const createdAt = new Date(Date.now() - data.daysAgo * DAY)
        const claimedAt = technician ? new Date(createdAt.getTime() + HOUR) : null
        const completedAt = data.status === "Terminée" ?
            new Date(createdAt.getTime() + data.resolvedAfterHours * HOUR) :
            null

        // Build a coherent history up to the current status
        const steps = STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(data.status) + 1)
        const history = steps.map((status, index) => ({
            status,
            changedBy: status === "À prendre en charge" ? client._id : technician?._id,
            changedAt: status === "Terminée" ?
                completedAt :
                new Date(createdAt.getTime() + index * HOUR),
            note: HISTORY_NOTES[status]
        }))

        const notes = (data.notes ?? []).map((content, idx) => ({
            content,
            author: technician?._id ?? client._id,
            createdAt: new Date(createdAt.getTime() + (2.5 + idx) * HOUR)
        }))

        await Intervention.updateOne({
            titre: data.titre,
            site: site._id
        }, {
            $set: {
                reference: data.reference,
                location: site.location,
                status: data.status,
                technician: technician?._id ?? null,
                claimedAt,
                completedAt,
                history,
                notes
            },
            $setOnInsert: {
                titre: data.titre,
                description: `${data.titre} - ${site.nom}`,
                site: site._id,
                client: client._id,
                secteur: site.secteur,
                createdAt,
                updatedAt: completedAt ?? createdAt
            }
        }, {
            upsert: true,
            timestamps: false
        })
    }

    console.log("Interventions seeded successfully")
}

const seedDatabase = async () => {
    try {
        await connectDB()

        await seedUsers()
        await seedSecteurs()
        await seedSites()
        await seedInterventions()

        console.log("Database seeded successfully")
    } catch (error) {
        console.error("Seeding failed:", error)
        process.exitCode = 1
    } finally {
        await mongoose.disconnect()
    }
}

seedDatabase()