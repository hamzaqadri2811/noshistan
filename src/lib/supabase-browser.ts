"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
let clientPromise: Promise<SupabaseClient | null> | null = null;

function isBrowserConfig(
  value: unknown,
): value is { configured: true; url: string; anonKey: string } {
  if (
    typeof value !== "object" ||
    value === null ||
    !("configured" in value) ||
    value.configured !== true ||
    !("url" in value) ||
    typeof value.url !== "string" ||
    !("anonKey" in value) ||
    typeof value.anonKey !== "string" ||
    value.anonKey.startsWith("sb_secret_")
  ) {
    return false;
  }
  try {
    const parsedUrl = new URL(value.url);
    return parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabaseBrowserClient(): Promise<SupabaseClient | null> {
  if (client) {
    return Promise.resolve(client);
  }

  if (!clientPromise) {
    clientPromise = (async () => {
      const response = await fetch("/api/supabase/config", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(
          `Supabase browser configuration failed with HTTP ${response.status}.`,
        );
      }

      const configuration: unknown = await response.json();
      if (
        typeof configuration === "object" &&
        configuration !== null &&
        "configured" in configuration &&
        configuration.configured === false
      ) {
        return null;
      }
      if (!isBrowserConfig(configuration)) {
        throw new Error("Supabase returned invalid browser configuration.");
      }

      client = createBrowserClient(configuration.url, configuration.anonKey);
      return client;
    })();
  }

  return clientPromise;
}
