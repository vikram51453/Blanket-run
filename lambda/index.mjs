
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

import {
  DynamoDBDocumentClient,
  GetCommand,
  ScanCommand,
  TransactWriteCommand
} from "@aws-sdk/lib-dynamodb";

import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHmac
} from "node:crypto";

import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);

// Environment variables
const USERS_TABLE = process.env.USERS_TABLE;
const CENTRES_TABLE = process.env.CENTRES_TABLE;
const SHELTERS_TABLE = process.env.SHELTERS_TABLE;
const DONATIONS_TABLE = process.env.DONATIONS_TABLE;
const INVENTORY_TABLE = process.env.INVENTORY_TABLE;
const REQUESTS_TABLE = process.env.REQUESTS_TABLE;
const ALLOCATIONS_TABLE = process.env.ALLOCATIONS_TABLE;
const DELIVERIES_TABLE = process.env.DELIVERIES_TABLE;
const JWT_SECRET = process.env.JWT_SECRET;

const ALLOWED_TYPES = [
  "Donor",
  "Volunteer",
  "Shelter Coordinator",
  "Collection Centre Manager"
];

// Standard API response
const response = (statusCode, data) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  },
  body: JSON.stringify(data)
});

// Utility functions
const cleanText = (value) =>
  typeof value === "string" ? value.trim() : "";

const userIdFromEmail = (email) =>
  createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");

async function hashPassword(password, salt) {
  const derived = await scrypt(password, salt, 64);
  return derived.toString("hex");
}

// JWT generation
function createToken(user) {
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(
    JSON.stringify({
      alg: "HS256",
      typ: "JWT"
    })
  ).toString("base64url");

  const payload = Buffer.from(
    JSON.stringify({
      sub: user.userId,
      accountType: user.accountType,
      iat: now,
      exp: now + 60 * 60
    })
  ).toString("base64url");

  const content = `${header}.${payload}`;

  const signature = createHmac("sha256", JWT_SECRET)
    .update(content)
    .digest("base64url");

  return `${content}.${signature}`;
}

// JWT verification

function verifyToken(token) {
  try {
    if (typeof token !== "string" || !token) {
      console.error("JWT_DIAGNOSTIC: TOKEN_MISSING");
      return null;
    }

    const parts = token.split(".");

    if (parts.length !== 3) {
      console.error("JWT_DIAGNOSTIC: INVALID_PART_COUNT");
      return null;
    }

    const header = JSON.parse(
      Buffer.from(parts[0], "base64url").toString()
    );

    if (header.alg !== "HS256") {
      console.error("JWT_DIAGNOSTIC: INVALID_ALGORITHM");
      return null;
    }

    const content = `${parts[0]}.${parts[1]}`;

    const expected = createHmac("sha256", JWT_SECRET)
      .update(content)
      .digest();

    const actual = Buffer.from(parts[2], "base64url");

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      console.error("JWT_DIAGNOSTIC: SIGNATURE_MISMATCH");
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString()
    );

    const now = Math.floor(Date.now() / 1000);

    if (!payload.sub || !payload.exp) {
      console.error("JWT_DIAGNOSTIC: MISSING_CLAIMS");
      return null;
    }

    if (payload.exp <= now) {
      console.error("JWT_DIAGNOSTIC: TOKEN_EXPIRED");
      return null;
    }

    console.log("JWT_DIAGNOSTIC: TOKEN_VALID");

    return payload;

  } catch {
    console.error("JWT_DIAGNOSTIC: TOKEN_PARSE_ERROR");
    return null;
  }
}


// Validate centre and shelter details
function validLocationDetails(details) {
  return (
    details &&
    cleanText(details.name) &&
    cleanText(details.address) &&
    cleanText(details.city) &&
    cleanText(details.state) &&
    /^\d{6}$/.test(cleanText(details.pincode)) &&
    cleanText(details.contactPhone) &&
    Number.isInteger(Number(details.capacity)) &&
    Number(details.capacity) > 0
  );
}

function makeLocationDetails(details) {
  return {
    name: cleanText(details.name),
    address: cleanText(details.address),
    city: cleanText(details.city),
    state: cleanText(details.state),
    pincode: cleanText(details.pincode),
    contactPhone: cleanText(details.contactPhone),
    capacity: Number(details.capacity)
  };
}

// Consistent user profile response (never exposes passwordHash or passwordSalt)
function publicUser(user) {
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    accountType: user.accountType,
    accountStatus: user.accountStatus,
    ...(user.city && { city: user.city }),
    ...(user.vehicle && { vehicle: user.vehicle }),
    ...(user.centreId && { centreId: user.centreId }),
    ...(user.shelterId && { shelterId: user.shelterId }),
    ...(user.createdAt && { createdAt: user.createdAt })
  };
}

// Extract Bearer token from request headers
function extractBearerToken(event) {
  const headers = event.headers || {};
  const auth = headers.authorization || headers.Authorization || "";
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

// Admin authentication & authorization guard
async function requireAdmin(event) {
  const token = extractBearerToken(event);
  const payload = verifyToken(token);

  if (!payload) {
    return {
      ok: false,
      res: response(401, {
        success: false,
        message: "Invalid or expired login token."
      })
    };
  }

  const result = await db.send(
    new GetCommand({
      TableName: USERS_TABLE,
      Key: { userId: payload.sub }
    })
  );

  const user = result.Item;

  if (!user || user.accountStatus !== "ACTIVE") {
    return {
      ok: false,
      res: response(401, {
        success: false,
        message: "Account not available."
      })
    };
  }

  if (payload.accountType !== user.accountType) {
    return {
      ok: false,
      res: response(401, {
        success: false,
        message: "Account permissions have changed. Please log in again."
      })
    };
  }

  if (user.accountType !== "Admin") {
    return {
      ok: false,
      res: response(403, {
        success: false,
        message: "Admin access required."
      })
    };
  }

  return { ok: true, user };
}

// Safe DynamoDB paginated scan helper (no GSIs assumed)
async function scanTablePaginated(tableName, resourceLabel, queryParams = {}, transformFn = (item) => item) {
  if (!tableName) {
    return response(500, {
      success: false,
      message: `${resourceLabel} table is not configured.`
    });
  }

  let limit = 100;
  if (queryParams.limit !== undefined) {
    const parsed = Number(queryParams.limit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 500) {
      return response(400, {
        success: false,
        message: "Query parameter 'limit' must be a whole number between 1 and 500."
      });
    }
    limit = parsed;
  }

  let exclusiveStartKey;
  if (queryParams.nextKey) {
    try {
      exclusiveStartKey = JSON.parse(
        Buffer.from(String(queryParams.nextKey), "base64url").toString("utf8")
      );
    } catch {
      return response(400, {
        success: false,
        message: "Invalid pagination 'nextKey' parameter."
      });
    }
  }

  const scanAll = String(queryParams.all || "").toLowerCase() === "true";
  const items = [];
  let lastKey = exclusiveStartKey;

  do {
    const result = await db.send(
      new ScanCommand({
        TableName: tableName,
        Limit: limit,
        ...(lastKey && { ExclusiveStartKey: lastKey })
      })
    );

    if (Array.isArray(result.Items)) {
      for (const item of result.Items) {
        items.push(transformFn(item));
      }
    }

    lastKey = result.LastEvaluatedKey;
  } while (scanAll && lastKey && items.length < 2000);

  const nextKey = lastKey
    ? Buffer.from(JSON.stringify(lastKey), "utf8").toString("base64url")
    : null;

  return {
    ok: true,
    items,
    nextKey
  };
}

// Main Lambda handler
export const handler = async (event) => {
  try {

    // Configuration validation
    if (
      !USERS_TABLE ||
      !JWT_SECRET ||
      JWT_SECRET.length < 32
    ) {
      return response(500, {
        success: false,
        message: "Authentication configuration is incomplete."
      });
    }

    const method =
      event.requestContext?.http?.method ||
      event.httpMethod ||
      "POST";

    const path = event.rawPath || event.path || "/";

    // CORS preflight
    if (method === "OPTIONS") {
      return response(200, {
        success: true
      });
    }

    // Parse request body
    let body = {};

    try {
      body = typeof event.body === "string"
        ? JSON.parse(event.body || "{}")
        : event.body || {};
    } catch {
      return response(400, {
        success: false,
        message: "Invalid JSON request body."
      });
    }

    // ==========================================
    // REGISTER
    // ==========================================

    if (
      method === "POST" &&
      path === "/auth/register"
    ) {

      const {
        name,
        email,
        password,
        accountType,
        phone,
        city,
        vehicle,
        centreDetails,
        shelterDetails
      } = body;

      // Required fields
      if (
        !name ||
        !email ||
        !password ||
        !accountType
      ) {
        return response(400, {
          success: false,
          message: "All required account fields must be provided."
        });
      }

      // Prevent public Admin registration
      if (!ALLOWED_TYPES.includes(accountType)) {
        return response(400, {
          success: false,
          message: "Invalid account type."
        });
      }

      // Validate password
      if (
        typeof password !== "string" ||
        password.length < 12
      ) {
        return response(400, {
          success: false,
          message: "Password must contain at least 12 characters."
        });
      }

      const normalizedEmail = cleanText(email).toLowerCase();

      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ) {
        return response(400, {
          success: false,
          message: "Enter a valid email address."
        });
      }

      // Donor and Volunteer city validation
      if (
        accountType === "Donor" ||
        accountType === "Volunteer"
      ) {
        if (!cleanText(city)) {
          return response(400, {
            success: false,
            message: "City is required for this account type."
          });
        }
      }

      // Validate centre details
      if (accountType === "Collection Centre Manager") {

        if (!CENTRES_TABLE) {
          return response(500, {
            success: false,
            message: "Collection Centre table is not configured."
          });
        }

        if (!validLocationDetails(centreDetails)) {
          return response(400, {
            success: false,
            message:
              "Complete all required collection centre details. Capacity must be a positive whole number and PIN code must contain 6 digits."
          });
        }
      }

      // Validate shelter details
      if (accountType === "Shelter Coordinator") {

        if (!SHELTERS_TABLE) {
          return response(500, {
            success: false,
            message: "Shelter table is not configured."
          });
        }

        if (!validLocationDetails(shelterDetails)) {
          return response(400, {
            success: false,
            message:
              "Complete all required shelter details. Capacity must be a positive whole number and PIN code must contain 6 digits."
          });
        }
      }

      // Generate account credentials
      const userId = userIdFromEmail(normalizedEmail);

      const salt = randomBytes(16).toString("hex");

      const passwordHash = await hashPassword(
        password,
        salt
      );

      // Create user record
      const user = {
        userId,
        name: cleanText(name),
        email: normalizedEmail,
        phone: cleanText(phone),
        accountType,
        passwordHash,
        passwordSalt: salt,
        accountStatus: "ACTIVE",
        createdAt: new Date().toISOString()
      };

      // Save optional Donor/Volunteer fields
      if (
        accountType === "Donor" ||
        accountType === "Volunteer"
      ) {
        user.city = cleanText(city);
      }

      if (accountType === "Volunteer") {
        const vehicleValue = cleanText(vehicle);

        if (vehicleValue) {
          user.vehicle = vehicleValue;
        }
      }

      // Prepare atomic transaction
      const transactionItems = [
        {
          Put: {
            TableName: USERS_TABLE,
            Item: user,
            ConditionExpression: "attribute_not_exists(userId)"
          }
        }
      ];

      let locationRecord = null;

      // Collection Centre Manager registration
      if (accountType === "Collection Centre Manager") {

        const centreId =
          `CTR-${randomUUID().toUpperCase()}`;

        const details = makeLocationDetails(centreDetails);

        locationRecord = {
          centreId,
          centreName: details.name,
          address: details.address,
          city: details.city,
          state: details.state,
          pincode: details.pincode,
          contactPhone: details.contactPhone,
          capacity: details.capacity,
          managerUserId: userId,
          managerName: user.name,
          managerEmail: normalizedEmail,
          status: "ACTIVE",
          createdAt: new Date().toISOString()
        };

        user.centreId = centreId;

        transactionItems.push({
          Put: {
            TableName: CENTRES_TABLE,
            Item: locationRecord,
            ConditionExpression: "attribute_not_exists(centreId)"
          }
        });
      }

      // Shelter Coordinator registration
      if (accountType === "Shelter Coordinator") {

        const shelterId =
          `SHL-${randomUUID().toUpperCase()}`;

        const details = makeLocationDetails(shelterDetails);

        locationRecord = {
          shelterId,
          shelterName: details.name,
          address: details.address,
          city: details.city,
          state: details.state,
          pincode: details.pincode,
          contactPhone: details.contactPhone,
          capacity: details.capacity,
          coordinatorUserId: userId,
          coordinatorName: user.name,
          coordinatorEmail: normalizedEmail,
          status: "ACTIVE",
          createdAt: new Date().toISOString()
        };

        user.shelterId = shelterId;

        transactionItems.push({
          Put: {
            TableName: SHELTERS_TABLE,
            Item: locationRecord,
            ConditionExpression: "attribute_not_exists(shelterId)"
          }
        });
      }

      // Save account and location atomically
      await db.send(
        new TransactWriteCommand({
          TransactItems: transactionItems
        })
      );

      return response(201, {
        success: true,
        message: "Account created successfully.",
        user: publicUser(user),
        ...(locationRecord && {
          location: locationRecord
        })
      });
    }

    // ==========================================
    // LOGIN
    // ==========================================

    if (
      method === "POST" &&
      path === "/auth/login"
    ) {

      const { email, password } = body;

      if (!email || !password) {
        return response(400, {
          success: false,
          message: "Email and password are required."
        });
      }

      const normalizedEmail = cleanText(email).toLowerCase();

      const userId = userIdFromEmail(normalizedEmail);

      const result = await db.send(
        new GetCommand({
          TableName: USERS_TABLE,
          Key: { userId }
        })
      );

      const user = result.Item;

      if (!user) {
        return response(401, {
          success: false,
          message: "Invalid email or password."
        });
      }

      const suppliedHash = await hashPassword(
        password,
        user.passwordSalt
      );

      const expected = Buffer.from(
        user.passwordHash,
        "hex"
      );

      const actual = Buffer.from(
        suppliedHash,
        "hex"
      );

      if (
        expected.length !== actual.length ||
        !timingSafeEqual(expected, actual)
      ) {
        return response(401, {
          success: false,
          message: "Invalid email or password."
        });
      }

      if (user.accountStatus !== "ACTIVE") {
        return response(403, {
          success: false,
          message: "This account is not active."
        });
      }

      return response(200, {
        success: true,
        message: "Login successful.",
        token: createToken(user),
        user: publicUser(user)
      });
    }

    // ==========================================
    // GET CURRENT USER PROFILE
    // ==========================================

    if (
      method === "GET" &&
      path === "/auth/me"
    ) {

      const headers = event.headers || {};

      const auth =
        headers.authorization ||
        headers.Authorization ||
        "";

      const token = auth.startsWith("Bearer ")
        ? auth.slice(7).trim()
        : "";

      const payload = verifyToken(token);

      if (!payload) {
        return response(401, {
          success: false,
          message: "Invalid or expired login token."
        });
      }

      const result = await db.send(
        new GetCommand({
          TableName: USERS_TABLE,
          Key: {
            userId: payload.sub
          }
        })
      );

      const user = result.Item;

      if (
        !user ||
        user.accountStatus !== "ACTIVE"
      ) {
        return response(401, {
          success: false,
          message: "Account not available."
        });
      }

      // Ensure token role still matches current account role
      if (payload.accountType !== user.accountType) {
        return response(401, {
          success: false,
          message: "Account permissions have changed. Please log in again."
        });
      }

      return response(200, {
        success: true,
        user: publicUser(user)
      });
    }

    // ==========================================
    // ADMIN READ ENDPOINTS (PHASE 2 - STAGE 1)
    // ==========================================

    const ADMIN_READ_ROUTES = {
      "/admin/users": {
        table: USERS_TABLE,
        label: "Users",
        key: "users",
        transform: publicUser
      },
      "/admin/centres": {
        table: CENTRES_TABLE,
        label: "Collection Centre",
        key: "centres"
      },
      "/admin/shelters": {
        table: SHELTERS_TABLE,
        label: "Shelter",
        key: "shelters"
      },
      "/admin/donations": {
        table: DONATIONS_TABLE,
        label: "Donations",
        key: "donations"
      },
      "/admin/inventory": {
        table: INVENTORY_TABLE,
        label: "Inventory",
        key: "inventory"
      },
      "/admin/requests": {
        table: REQUESTS_TABLE,
        label: "Shelter Requests",
        key: "requests"
      },
      "/admin/allocations": {
        table: ALLOCATIONS_TABLE,
        label: "Allocations",
        key: "allocations"
      },
      "/admin/deliveries": {
        table: DELIVERIES_TABLE,
        label: "Delivery Tasks",
        key: "deliveries"
      }
    };

    if (method === "GET" && ADMIN_READ_ROUTES[path]) {
      const authCheck = await requireAdmin(event);
      if (!authCheck.ok) {
        return authCheck.res;
      }

      const routeCfg = ADMIN_READ_ROUTES[path];
      const queryParams = event.queryStringParameters || {};
      const scanResult = await scanTablePaginated(
        routeCfg.table,
        routeCfg.label,
        queryParams,
        routeCfg.transform
      );

      if (!scanResult.ok) {
        return scanResult;
      }

      return response(200, {
        success: true,
        [routeCfg.key]: scanResult.items,
        count: scanResult.items.length,
        ...(scanResult.nextKey && { nextKey: scanResult.nextKey })
      });
    }

    // Unknown endpoint
    return response(404, {
      success: false,
      message: "API endpoint not found."
    });

  } catch (error) {

    console.error(
      "Blanket Run API error:",
      error
    );

    if (
      error.name === "ConditionalCheckFailedException" ||
      error.name === "TransactionCanceledException"
    ) {
      return response(409, {
        success: false,
        message:
          "This email may already be registered, or the registration could not be completed. Check the account and try again."
      });
    }

    return response(500, {
      success: false,
      message: "Server error. Please try again."
    });
  }
};
