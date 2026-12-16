import { Platform } from "react-native";

const fallback = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";
const baseUrl = (process.env.EXPO_PUBLIC_API_URL?.trim() || fallback).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api(path, { method = "GET", body, token } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new ApiError(response.status, result?.error?.message ?? "The API could not complete the request.", result?.error?.fields);
    }
    if (!result || !Object.hasOwn(result, "data")) {
      throw new ApiError(response.status, "Gambit received an unexpected response. Check the API address.");
    }
    return result.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, controller.signal.aborted
      ? "The request took too long. Try again."
      : "Could not reach the Gambit API. Check that the server is running and the API address is correct.");
  } finally {
    clearTimeout(timeout);
  }
}
