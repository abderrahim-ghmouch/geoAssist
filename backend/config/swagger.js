const swaggerSpec = {
    openapi: '3.0.3',
    info: {
        title: 'GeoAssist API',
        version: '1.0.0',
        description:
            'Geolocated field intervention management API for Clients and Technicians. ' +
            'All geospatial positions use GeoJSON Point format (`[longitude, latitude]`).'
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local / Docker development server'
        }
    ],
    tags: [
        { name: 'Auth', description: 'Authentication and JWT session' },
        { name: 'Dashboard', description: 'Aggregated Client statistics' },
        { name: 'Secteurs', description: 'Geographic sectors' },
        { name: 'Sites', description: 'Client sites management (GeoJSON)' },
        { name: 'Interventions', description: 'Client requests & Technician mission lifecycle' },
        { name: 'Techniciens', description: 'Technician availability, GeoJSON position & dashboard' }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
                description: 'Paste the JWT token returned by `POST /api/login`.'
            }
        },
        schemas: {
            ErrorResponse: {
                type: 'object',
                properties: {
                    status: { type: 'string', example: 'fail' },
                    message: { type: 'string', example: 'You are not authenticated' }
                }
            },
            GeoJSONPoint: {
                type: 'object',
                required: ['type', 'coordinates'],
                description: 'GeoJSON Point — longitude FIRST, latitude SECOND.',
                properties: {
                    type: { type: 'string', enum: ['Point'], example: 'Point' },
                    coordinates: {
                        type: 'array',
                        minItems: 2,
                        maxItems: 2,
                        items: { type: 'number' },
                        example: [-9.2372, 32.2994]
                    }
                }
            },
            UserSummary: {
                type: 'object',
                properties: {
                    id: { type: 'string', example: '6b1a8e1e321fde7bbe3ddcd1' },
                    firstName: { type: 'string', example: 'islam' },
                    lastName: { type: 'string', example: 'machachev' },
                    email: { type: 'string', format: 'email', example: 'islam2009@gmail.com' },
                    role: { type: 'string', enum: ['Client', 'Technician'], example: 'Client' },
                    isAvailable: { type: 'boolean', example: true },
                    location: { $ref: '#/components/schemas/GeoJSONPoint', nullable: true },
                    locationUpdatedAt: { type: 'string', format: 'date-time', nullable: true }
                }
            },
            Secteur: {
                type: 'object',
                properties: {
                    _id: { type: 'string', example: '6b1a8e1e321fde7bbe3ddcd5' },
                    code: { type: 'string', example: 'SAFI-NORD' },
                    libelle: { type: 'string', example: 'Safi Nord' },
                    isActive: { type: 'boolean', example: true }
                }
            },
            Site: {
                type: 'object',
                properties: {
                    _id: { type: 'string', example: '6b1a8e3b321fde7bbe3ddcd8' },
                    nom: { type: 'string', example: 'Usine Nord' },
                    adresse: { type: 'string', example: 'Zone industrielle Nord, Safi' },
                    client: { type: 'string', example: '6b1a8e1e321fde7bbe3ddcd1' },
                    secteur: { $ref: '#/components/schemas/Secteur' },
                    location: { $ref: '#/components/schemas/GeoJSONPoint' },
                    interventionsCount: { type: 'integer', example: 3 },
                    createdAt: { type: 'string', format: 'date-time' },
                    updatedAt: { type: 'string', format: 'date-time' }
                }
            },
            InterventionStatus: {
                type: 'string',
                enum: ['À prendre en charge', 'Affectée', 'En cours', 'Terminée'],
                example: 'À prendre en charge'
            },
            InterventionHistoryEntry: {
                type: 'object',
                properties: {
                    status: { $ref: '#/components/schemas/InterventionStatus' },
                    changedBy: {
                        type: 'object',
                        nullable: true,
                        properties: {
                            _id: { type: 'string' },
                            firstName: { type: 'string' },
                            lastName: { type: 'string' },
                            role: { type: 'string' }
                        }
                    },
                    changedAt: { type: 'string', format: 'date-time' },
                    note: { type: 'string', example: 'Prise en charge — statut Affectée.' }
                }
            },
            InterventionNote: {
                type: 'object',
                properties: {
                    _id: { type: 'string' },
                    content: { type: 'string', example: 'Arrivé sur site, diagnostic en cours.' },
                    author: {
                        type: 'object',
                        properties: {
                            _id: { type: 'string' },
                            firstName: { type: 'string' },
                            lastName: { type: 'string' },
                            role: { type: 'string' }
                        }
                    },
                    createdAt: { type: 'string', format: 'date-time' }
                }
            },
            Intervention: {
                type: 'object',
                properties: {
                    _id: { type: 'string', example: '6b202b0b8fce6733a9f1fd26' },
                    reference: { type: 'string', example: 'INT-0402' },
                    titre: { type: 'string', example: 'Fuite hydraulique quai B' },
                    description: { type: 'string', example: 'Fuite hydraulique quai B - Entrepôt Nord' },
                    status: { $ref: '#/components/schemas/InterventionStatus' },
                    site: {
                        type: 'object',
                        properties: {
                            _id: { type: 'string' },
                            nom: { type: 'string', example: 'Entrepôt Nord' },
                            adresse: { type: 'string', example: 'Route de Marrakech, Safi' }
                        }
                    },
                    secteur: {
                        type: 'object',
                        properties: {
                            _id: { type: 'string' },
                            code: { type: 'string', example: 'SAFI-NORD' },
                            libelle: { type: 'string', example: 'Safi Nord' }
                        }
                    },
                    location: { $ref: '#/components/schemas/GeoJSONPoint' },
                    client: { type: 'object', nullable: true },
                    technician: { type: 'object', nullable: true },
                    claimedAt: { type: 'string', format: 'date-time', nullable: true },
                    completedAt: { type: 'string', format: 'date-time', nullable: true },
                    distanceKm: { type: 'number', nullable: true, example: 1.4 },
                    history: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/InterventionHistoryEntry' }
                    },
                    notes: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/InterventionNote' }
                    },
                    createdAt: { type: 'string', format: 'date-time' },
                    updatedAt: { type: 'string', format: 'date-time' }
                }
            }
        }
    },
    paths: {
        '/api/login': {
            post: {
                tags: ['Auth'],
                summary: 'Authenticate a Client or Technician and obtain a JWT',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string', format: 'email', example: 'islam2009@gmail.com' },
                                    password: { type: 'string', example: 'Client123!' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: {
                        description: 'Authenticated successfully',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        message: { type: 'string', example: 'login is passeed' },
                                        token: { type: 'string' },
                                        user: { $ref: '#/components/schemas/UserSummary' }
                                    }
                                }
                            }
                        }
                    },
                    400: { description: 'Missing email or password', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
                    401: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } }
                }
            }
        },

        '/api/dashboard/client': {
            get: {
                tags: ['Dashboard'],
                summary: 'Get aggregated statistics and recent interventions for the authenticated Client',
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: 'period',
                        in: 'query',
                        description: 'Statistics time window',
                        schema: { type: 'string', enum: ['7d', '30d', '90d', 'all'], default: '30d' }
                    }
                ],
                responses: {
                    200: { description: 'Client dashboard metrics' },
                    400: { description: 'Invalid period parameter' },
                    401: { description: 'Unauthenticated' },
                    403: { description: 'Forbidden (requires Client role)' }
                }
            }
        },

        '/api/secteurs': {
            get: {
                tags: ['Secteurs'],
                summary: 'List active geographic sectors',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'List of active sectors',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'success' },
                                        results: { type: 'integer', example: 3 },
                                        inactiveCount: { type: 'integer', example: 0 },
                                        data: {
                                            type: 'object',
                                            properties: {
                                                secteurs: {
                                                    type: 'array',
                                                    items: { $ref: '#/components/schemas/Secteur' }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    401: { description: 'Unauthenticated' }
                }
            }
        },

        '/api/sites': {
            get: {
                tags: ['Sites'],
                summary: 'List all sites belonging to the authenticated Client',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'Client sites with intervention counts',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'success' },
                                        results: { type: 'integer' },
                                        data: {
                                            type: 'object',
                                            properties: {
                                                sites: { type: 'array', items: { $ref: '#/components/schemas/Site' } }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    401: { description: 'Unauthenticated' },
                    403: { description: 'Forbidden (requires Client role)' }
                }
            },
            post: {
                tags: ['Sites'],
                summary: 'Create a new site for the authenticated Client',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['nom', 'adresse', 'secteur', 'location'],
                                properties: {
                                    nom: { type: 'string', example: 'Entrepôt Portuaire' },
                                    adresse: { type: 'string', example: 'Zone Portuaire, Safi' },
                                    secteur: { type: 'string', example: '6b1a8e1e321fde7bbe3ddcd5' },
                                    location: { $ref: '#/components/schemas/GeoJSONPoint' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Site created' },
                    400: { description: 'Validation error or inactive sector' },
                    401: { description: 'Unauthenticated' },
                    403: { description: 'Forbidden (requires Client role)' }
                }
            }
        },

        '/api/sites/{id}': {
            get: {
                tags: ['Sites'],
                summary: 'Get details of a single site owned by the authenticated Client',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Site details' },
                    404: { description: 'Site not found or not owned by Client' }
                }
            },
            patch: {
                tags: ['Sites'],
                summary: 'Update a Client site (sector & location become immutable after the first intervention)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    nom: { type: 'string' },
                                    adresse: { type: 'string' },
                                    secteur: { type: 'string' },
                                    location: { $ref: '#/components/schemas/GeoJSONPoint' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Site updated' },
                    400: { description: 'Attempted to modify locked location/sector after first intervention' },
                    404: { description: 'Site not found' }
                }
            }
        },

        '/api/interventions': {
            get: {
                tags: ['Interventions'],
                summary: 'List interventions (Client: own requests; Technician: own assigned missions)',
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: 'status',
                        in: 'query',
                        required: false,
                        schema: { $ref: '#/components/schemas/InterventionStatus' }
                    }
                ],
                responses: {
                    200: {
                        description: 'List of interventions',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'success' },
                                        results: { type: 'integer' },
                                        data: {
                                            type: 'object',
                                            properties: {
                                                interventions: {
                                                    type: 'array',
                                                    items: { $ref: '#/components/schemas/Intervention' }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    },
                    401: { description: 'Unauthenticated' }
                }
            },
            post: {
                tags: ['Interventions'],
                summary: 'Create a new intervention for an owned site (Client only)',
                description:
                    'Automatically assigns the authenticated Client, generates a unique `INT-XXXX` reference, ' +
                    'sets status to `À prendre en charge`, and inherits `secteur` and GeoJSON `location` from the Site.',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['titre', 'site'],
                                properties: {
                                    titre: { type: 'string', example: 'Groupe frigorifique en panne' },
                                    description: { type: 'string', example: 'Température chambre froide 2 en hausse.' },
                                    site: { type: 'string', example: '6b1a8e3b321fde7bbe3ddcd8' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Intervention created' },
                    400: { description: 'Missing required fields' },
                    403: { description: 'Forbidden (Client only, or attempted to supply status/technician)' },
                    404: { description: 'Site not found or does not belong to Client' }
                }
            }
        },

        '/api/interventions/proches': {
            get: {
                tags: ['Interventions'],
                summary: 'Geospatial $geoNear search for nearby open interventions (Technician only)',
                description:
                    'Returns at most 5 unassigned interventions (`À prendre en charge`) sorted by ascending distance. ' +
                    'Requires an available Technician with a valid GeoJSON position and no active mission.',
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: 'rayon',
                        in: 'query',
                        description: 'Search radius in kilometers (0.1 to 50)',
                        schema: { type: 'number', minimum: 0.1, maximum: 50, default: 5 }
                    }
                ],
                responses: {
                    200: { description: 'Up to 5 nearby open interventions sorted by distance' },
                    400: { description: 'Invalid radius or Technician has not shared position yet' },
                    403: { description: 'Technician is unavailable or user is not a Technician' },
                    409: { description: 'Technician already has an active mission' }
                }
            }
        },

        '/api/interventions/{id}': {
            get: {
                tags: ['Interventions'],
                summary: 'Get full intervention details, history, and activity journal',
                description:
                    'Accessible by the owning Client, the assigned Technician, or any Technician inspecting an unassigned open intervention.',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Intervention details' },
                    403: { description: 'Intervention is assigned to another Technician' },
                    404: { description: 'Intervention not found' }
                }
            }
        },

        '/api/interventions/{id}/prise-en-charge': {
            patch: {
                tags: ['Interventions'],
                summary: 'Atomically claim an open intervention (Technician only)',
                description:
                    'Atomically transitions an unassigned intervention from `À prendre en charge` to `Affectée`. ' +
                    'Prevents race conditions between concurrent Technicians and blocks claiming if the Technician already has an active mission.',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: {
                    200: { description: 'Intervention assigned to Technician' },
                    403: { description: 'Technician unavailable or non-Technician role' },
                    404: { description: 'Intervention not found' },
                    409: { description: 'Already claimed by another Technician, or Technician already has an active mission' }
                }
            }
        },

        '/api/interventions/{id}/statut': {
            patch: {
                tags: ['Interventions'],
                summary: 'Advance intervention status (`Affectée` -> `En cours` -> `Terminée`)',
                description: 'Only the assigned Technician can update the intervention status.',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['status'],
                                properties: {
                                    status: {
                                        type: 'string',
                                        enum: ['En cours', 'Terminée'],
                                        example: 'En cours'
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Status updated and recorded in history' },
                    400: { description: 'Invalid status transition' },
                    403: { description: 'Not the assigned Technician' },
                    404: { description: 'Intervention not found' }
                }
            }
        },

        '/api/interventions/{id}/notes': {
            post: {
                tags: ['Interventions'],
                summary: 'Append a note to the intervention activity journal (assigned Technician only)',
                security: [{ bearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['content'],
                                properties: {
                                    content: {
                                        type: 'string',
                                        example: 'Fuite localisée sur le détendeur principal, remplacement en cours.'
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Note added to journal' },
                    400: { description: 'Empty note or intervention already completed (journal read-only)' },
                    403: { description: 'Not the assigned Technician' },
                    404: { description: 'Intervention not found' }
                }
            }
        },

        '/api/techniciens/me': {
            get: {
                tags: ['Techniciens'],
                summary: 'Get authenticated Technician profile, availability and GeoJSON position',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: 'Technician profile' },
                    403: { description: 'Forbidden (requires Technician role)' }
                }
            }
        },

        '/api/techniciens/me/dashboard': {
            get: {
                tags: ['Techniciens'],
                summary: 'Get Technician dashboard summary (active mission, completed count, nearby count, recent activity)',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: 'Technician dashboard data' },
                    403: { description: 'Forbidden (requires Technician role)' }
                }
            }
        },

        '/api/techniciens/me/position': {
            patch: {
                tags: ['Techniciens'],
                summary: 'Update authenticated Technician geographical position (GeoJSON Point)',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['location'],
                                properties: {
                                    location: { $ref: '#/components/schemas/GeoJSONPoint' }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Position updated' },
                    400: { description: 'Invalid GeoJSON coordinates' },
                    403: { description: 'Forbidden (requires Technician role)' }
                }
            }
        },

        '/api/techniciens/me/disponibilite': {
            patch: {
                tags: ['Techniciens'],
                summary: 'Toggle authenticated Technician availability (`isAvailable`)',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['isAvailable'],
                                properties: {
                                    isAvailable: { type: 'boolean', example: true }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: { description: 'Availability updated' },
                    400: { description: 'isAvailable must be a boolean' },
                    403: { description: 'Forbidden (requires Technician role)' }
                }
            }
        }
    }
}

export default swaggerSpec
