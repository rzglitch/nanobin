import dotenv from 'dotenv';

dotenv.config();

const BASE_URL =
  process.env.API_BASE_URL || "http://localhost:3000";

/**
 * Common HTTP request handler
 */
async function request(path, {
  method = "GET",
  headers = {},
  body
} = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await response.text();

  let data;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || `HTTP ${response.status}`
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

/**
 * Health Check
 */
export async function healthCheck() {
  return await request("/health");
}

/**
 * Control Plane API
 */
export const AdminAPI = {

  /**
   * Create an application and issue a JWT
   */
  async createApp(appId, expiresIn = "30d") {
    return await request("/admin/apps", {
      method: "POST",
      headers: {
        "x-admin-key": process.env.ADMIN_API_KEY
      },
      body: {
        appId,
        expiresIn
      }
    });
  },

  /**
   * Delete an application and its namespace
   */
  async deleteApp(appId) {
    return await request(
      `/admin/apps/${encodeURIComponent(appId)}`,
      {
        method: "DELETE",
        headers: {
          "x-admin-key": process.env.ADMIN_API_KEY
        },
        body: {}
      }
    );
  },

  /**
   * Get an application and issue a JWT
   */
  async getApp(appId, expiresIn = "30d") {
    return await request(`/admin/apps/${appId}?expiresIn=${expiresIn}`, {
      method: "GET",
      headers: {
        "x-admin-key": process.env.ADMIN_API_KEY
      }
    });
  }
};

/**
 * Data Plane API
 */
export class DatabaseClient {

  constructor(token) {
    if (!token) {
      throw new Error("APP_JWT token is required");
    }

    this.token = token;
  }

  /**
   * Execute DDL schema statements
   */
  async schema(statements) {
    return await request("/api/db/schema", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`
      },
      body: { statements }
    });
  }

  /**
   * Execute a single parameterized SQL query
   */
  async query(sql, args = []) {
    return await request("/api/db/query", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`
      },
      body: {
        sql,
        args
      }
    });
  }

  /**
   * Execute a transactional batch
   */
  async batch(statements, mode = "write") {
    return await request("/api/db/query", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`
      },
      body: {
        mode,
        statements
      }
    });
  }
}
