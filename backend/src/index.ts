import { Env } from "./types";
import {
  handleAdminLogin,
  handleAdminLogout,
  handleDeleteAccount,
  handleUserLogin,
  handleUserLogout,
  handleUserMe,
  handleUserRegister
} from "./routes/authRoutes";
import {
  handleAdminRoutes,
  handleGenerateDocument,
  handlePublicConfig,
  handleSubmitFeedback,
  handleUserDocuments
} from "./routes/apiRoutes";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const allowedOrigin = (env.ALLOWED_ORIGIN || "").replace(/\/$/, "");
    const reqOrigin = (request.headers.get("Origin") || "").replace(/\/$/, "");

    const corsHeaders: Record<string, string> = {
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-CSRF-Token",
      "Access-Control-Allow-Credentials": "true",
      Vary: "Origin"
    };

    if (allowedOrigin && reqOrigin === allowedOrigin) {
      corsHeaders["Access-Control-Allow-Origin"] = allowedOrigin;
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const json = (data: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          ...corsHeaders,
          ...extraHeaders
        }
      });

    try {
      // Public Configuration & Drafting
      if (request.method === "GET" && path === "/api/config") {
        return await handlePublicConfig(env, json);
      }
      if (request.method === "POST" && path === "/api/generate") {
        return await handleGenerateDocument(request, env, json);
      }
      if (request.method === "POST" && path === "/api/feedback") {
        return await handleSubmitFeedback(request, env, json);
      }

      // User Authentication & Account Privacy
      if (request.method === "POST" && path === "/api/auth/register") {
        return await handleUserRegister(request, env, json);
      }
      if (request.method === "POST" && path === "/api/auth/login") {
        return await handleUserLogin(request, env, json);
      }
      if (request.method === "GET" && path === "/api/auth/me") {
        return await handleUserMe(request, env, json);
      }
      if (request.method === "POST" && path === "/api/auth/logout") {
        return await handleUserLogout(request, env, json);
      }
      if (request.method === "DELETE" && path === "/api/account") {
        return await handleDeleteAccount(request, env, json);
      }

      // User Private Document Library
      if (path === "/api/documents") {
        return await handleUserDocuments(request, env, null, json);
      }
      if (path.startsWith("/api/documents/")) {
        const docId = path.slice("/api/documents/".length);
        return await handleUserDocuments(request, env, docId, json);
      }

      // Owner Admin Authentication & SaaS Console
      if (request.method === "POST" && path === "/api/admin/login") {
        return await handleAdminLogin(request, env, json);
      }
      if (request.method === "POST" && path === "/api/admin/logout") {
        return await handleAdminLogout(request, env, json);
      }
      if (path.startsWith("/api/admin/")) {
        const subPath = path.slice("/api/admin".length);
        return await handleAdminRoutes(request, env, subPath, json);
      }

      return json({ error: "Endpoint not found" }, 404);
    } catch (err: any) {
      return json({ error: err?.message || "Internal server error" }, 500);
    }
  }
};
                  
