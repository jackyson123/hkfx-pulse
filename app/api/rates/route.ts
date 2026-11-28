import { NextResponse } from "next/server";
import { getRates } from "@/lib/hkma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const refresh = url.searchParams.get("refresh") === "1";
  const payload = await getRates({ refresh });
  const body = {
    ...payload,
    rowCount: payload.rows.length,
    generatedAt: new Date().toISOString(),
  };
  return NextResponse.json(body, {
    headers: {
      "cache-control": "no-store",
      "x-hkfx-mode": payload.mode,
    },
  });
}
