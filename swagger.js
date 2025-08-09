const swaggerJSDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SafeSea API',
      version: '1.0.0',
      description: 'API documentation for the SafeSea application',
    },
    tags: [
      {
        name: 'General',
        description: 'General endpoints',
      },
      {
        name: 'Admin',
        description: 'Admin-only endpoints',
      },
      {
        name: 'IoT',
        description: 'Endpoints for IoT devices',
      },
    ],
    servers: [
      {
        url: 'http://localhost:3000',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        GeneralStatus: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
            },
            message: {
              type: 'string',
            },
          },
        },
        HealthStatus: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
            },
            service: {
              type: 'string',
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
            },
          },
        },
        WeatherData: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
            },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  Temperature: {
                    type: 'number',
                  },
                  Humidity: {
                    type: 'number',
                  },
                  WindSpeed: {
                    type: 'number',
                  },
                  Timestamp: {
                    type: 'string',
                    format: 'date-time',
                  },
                  BoatID: {
                    type: 'integer',
                  },
                  LCDStatus: {
                    type: 'string',
                  },
                  BuoyLocation: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
        LocationData: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
            },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  Latitude: {
                    type: 'number',
                  },
                  Longitude: {
                    type: 'number',
                  },
                  Timestamp: {
                    type: 'string',
                    format: 'date-time',
                  },
                  BoatID: {
                    type: 'integer',
                  },
                },
              },
            },
          },
        },
        AlertData: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
            },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  AlertID: {
                    type: 'integer',
                  },
                  Message: {
                    type: 'string',
                  },
                  AlertTime: {
                    type: 'string',
                    format: 'date-time',
                  },
                  BoatID: {
                    type: 'integer',
                  },
                  LCDStatus: {
                    type: 'string',
                  },
                },
              },
            },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    paths: {
      '/': {
        get: {
          summary: 'Check API status',
          tags: ['General'],
          responses: {
            200: {
              description: 'API is running',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GeneralStatus',
                  },
                },
              },
            },
          },
        },
      },
      '/health': {
        get: {
          summary: 'Health check',
          tags: ['General'],
          responses: {
            200: {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/HealthStatus',
                  },
                },
              },
            },
          },
        },
      },
      '/login': {
        post: {
          summary: 'Login a user',
          tags: ['General'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    username: {
                      type: 'string',
                    },
                    password: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Successful login, returns a JWT token',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                      },
                      token: {
                        type: 'string',
                      },
                      user: {
                        type: 'object',
                        properties: {
                          id: {
                            type: 'integer',
                          },
                          username: {
                            type: 'string',
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: {
              description: 'Invalid credentials',
            },
          },
        },
      },
      '/weather': {
        get: {
          summary: 'Get weather data',
          tags: ['Admin'],
          security: [
            {
              bearerAuth: [],
            },
          ],
          responses: {
            200: {
              description: 'Weather data',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/WeatherData',
                  },
                },
              },
            },
            500: {
              description: 'Error fetching weather data',
            },
          },
        },
      },
      '/locations': {
        get: {
          summary: 'Get boat locations',
          tags: ['Admin'],
          security: [
            {
              bearerAuth: [],
            },
          ],
          responses: {
            200: {
              description: 'Boat locations',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/LocationData',
                  },
                },
              },
            },
            500: {
              description: 'Error fetching locations',
            },
          },
        },
      },
      '/alerts': {
        get: {
          summary: 'Get active alerts',
          tags: ['Admin'],
          security: [
            {
              bearerAuth: [],
            },
          ],
          responses: {
            200: {
              description: 'Active alerts',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/AlertData',
                  },
                },
              },
            },
            500: {
              description: 'Error fetching alerts',
            },
          },
        },
      },
      '/alerts/{id}/acknowledge': {
        post: {
          summary: 'Acknowledge an alert',
          tags: ['Admin'],
          security: [
            {
              bearerAuth: [],
            },
          ],
          parameters: [
            {
              in: 'path',
              name: 'id',
              required: true,
              schema: {
                type: 'integer',
              },
            },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    responseMessage: {
                      type: 'string',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Alert acknowledged',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GeneralStatus',
                  },
                },
              },
            },
            500: {
              description: 'Error acknowledging alert',
            },
          },
        },
      },
      '/create-user': {
        post: {
          summary: 'Create a new user (temporary)',
          tags: ['Admin'],
          responses: {
            200: {
              description: 'User created',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GeneralStatus',
                  },
                },
              },
            },
            400: {
              description: 'User already exists',
            },
            500: {
              description: 'Error creating user',
            },
          },
        },
      },
      '/iot/data': {
        post: {
          summary: 'Submit IoT data from device',
          tags: ['IoT'],
          security: [
            {
              bearerAuth: [],
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    boatId: {
                      type: 'integer',
                    },
                    temperature: {
                      type: 'number',
                    },
                    humidity: {
                      type: 'number',
                    },
                    windSpeed: {
                      type: 'number',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Data submitted successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GeneralStatus',
                  },
                },
              },
            },
            500: {
              description: 'Error submitting data',
            },
          },
        },
      },
      '/iot/health': {
        get: {
          summary: 'Check IoT endpoint status',
          tags: ['IoT'],
          responses: {
            200: {
              description: 'IoT endpoint is running',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/GeneralStatus',
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    swaggerOptions: {
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  }));
};
