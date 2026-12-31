import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAuthConfiguration } from "@/lib/supabase-config";

export async function proxy(request: NextRequest) {
  const { url, anonKey } = getSupabaseAuthConfiguration();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: [
    "/login",
    "/admin/:path*",
    "/kitchen/:path*",
    "/waiter/:path*",
    "/cashier/:path*",
    "/api/admin/:path*",
    "/api/kitchen/:path*",
    "/api/waiter/:path*",
    "/api/cashier/:path*",
  ],
};
