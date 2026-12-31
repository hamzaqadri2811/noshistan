import { connection } from "next/server";

export async function GET() {
  await connection();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || anonKey.startsWith("sb_secret_")) {
    return Response.json(
      { configured: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return Response.json(
        { configured: false },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
  } catch {
    return Response.json(
      { configured: false },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return Response.json(
    { configured: true, url, anonKey },
    { headers: { "Cache-Control": "no-store" } },
  );
}
