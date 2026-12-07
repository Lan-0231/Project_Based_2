const { buildSchema, graphql } = require('graphql');
const { bacaBody, kirimJSON, kirimError } = require('../Utils/menu.js');
const { requireAuth, requireRole } = require('../Middleware/middleware.js');
const locationService = require('../Service/location-service.js');
const foodService = require('../Service/food-service.js');
const foodLogService = require('../Service/food-log-service.js');

const schema = buildSchema(`
    type Nutrition {
        calories: Float!
        protein: Float!
        fat: Float!
        carbs: Float!
    }

    input NutritionInput {
        calories: Float!
        protein: Float!
        fat: Float!
        carbs: Float!
    }

    type Weather {
        available: Boolean!
        source: String!
        temperatureC: Float
        windSpeedKmh: Float
        humidityPercent: Float
        condition: String!
        hydrationTip: String!
        observedAt: String
    }

    type Location {
        id: ID!
        name: String!
        area: String!
        category: String!
        latitude: Float!
        longitude: Float!
        weather: Weather
        foods: [Food]
    }

    type Food {
        id: ID!
        name: String!
        brand: String
        category: String!
        locationId: Int!
        portionGram: Float!
        nutrition: Nutrition!
        source: String
        location: Location
    }

    input FoodInput {
        name: String!
        brand: String
        category: String!
        locationId: Int!
        portionGram: Float!
        nutrition: NutritionInput!
    }

    type FoodLog {
        id: ID!
        userId: String!
        username: String!
        foodId: ID
        locationId: Int!
        name: String!
        portionGram: Float!
        nutrition: Nutrition!
        mealTime: String!
        notes: String
        createdAt: String!
        updatedAt: String
        location: Location
        food: Food
    }

    input FoodLogInput {
        name: String!
        locationId: Int!
        foodId: ID
        portionGram: Float!
        nutrition: NutritionInput!
        mealTime: String
        notes: String
    }

    type UntadEnvironment {
        location: String!
        weather: Weather!
    }

    type NutritionSummary {
        date: String!
        username: String!
        itemCount: Int!
        totals: Nutrition!
        untadEnvironment: UntadEnvironment!
    }

    type ActionResult {
        message: String!
        deletedId: ID
        deletedCount: Int
    }

    type Query {
        locations(category: String): [Location]
        location(id: ID!): Location
        foods(locationId: Int, category: String, search: String): [Food]
        food(id: ID!): Food
        foodLogs(date: String): [FoodLog]
        nutritionSummary(date: String): NutritionSummary
    }

    type Mutation {
        createFoodLog(input: FoodLogInput!): FoodLog
        updateFoodLog(id: ID!, input: FoodLogInput!): FoodLog
        deleteFoodLog(id: ID!): ActionResult
        createFood(input: FoodInput!): Food
        deleteFood(id: ID!): ActionResult
    }
`);

const rootValue = {
    locations: async (args) => {
        const { locations } = await locationService.listLocations({ category: args.category });
        return locations;
    },

    location: async (args) => {
        return await locationService.getLocationById(args.id, { includeFoods: true });
    },

    foods: async (args) => {
        return await foodService.listFoods({
            locationId: args.locationId,
            category: args.category,
            search: args.search
        });
    },

    food: async (args) => {
        return await foodService.getFoodById(args.id);
    },

    foodLogs: async (args, context) => {
        requireAuth(context.user);
        return await foodLogService.listFoodLogs(context.user, { date: args.date });
    },

    nutritionSummary: async (args, context) => {
        requireAuth(context.user);
        return await foodLogService.getNutritionSummaryV2(context.user, args.date);
    },

    createFoodLog: async (args, context) => {
        requireAuth(context.user);
        return await foodLogService.createFoodLog(context.user, args.input);
    },

    updateFoodLog: async (args, context) => {
        requireAuth(context.user);
        return await foodLogService.updateFoodLog(context.user, args.id, args.input);
    },

    deleteFoodLog: async (args, context) => {
        requireAuth(context.user);
        return await foodLogService.deleteFoodLog(context.user, args.id);
    },

    createFood: async (args, context) => {
        requireRole(context.user, ['admin']);
        return await foodService.createFood(args.input);
    },

    deleteFood: async (args, context) => {
        requireRole(context.user, ['admin']);
        return await foodService.deleteFood(args.id);
    }
};

async function handleGraphQL(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return kirimError(res, 405, 'Endpoint /graphql hanya menerima method POST');
    }

    const body = await bacaBody(req);
    if (!body || typeof body.query !== 'string' || body.query.trim() === '') {
        return kirimError(res, 400, 'Body request harus berupa JSON dengan field query bertipe string');
    }

    const result = await graphql({
        schema,
        source: body.query,
        rootValue,
        contextValue: { user: req.user },
        variableValues: body.variables || undefined,
        operationName: body.operationName || undefined
    });

    if (Array.isArray(result.errors) && result.errors.length > 0) {
        const authErr = result.errors.find(
            (e) => e.originalError && (e.originalError.statusCode === 401 || e.originalError.statusCode === 403)
        );
        if (authErr) {
            return kirimJSON(res, authErr.originalError.statusCode, {
                error: authErr.message,
                errors: result.errors,
                data: result.data ?? null
            });
        }
    }

    return kirimJSON(res, 200, result);
}

module.exports = {
    handleGraphQL
};
