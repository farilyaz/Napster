import { handleCliPluginRequest } from "@/lib/marketplace/cli-route";
import { NextRequest } from "next/server";

type RouteContext = {
    params: Promise<{ path?: string[] }>;
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest, context: RouteContext) {
    const params = await context.params;
    return handleCliPluginRequest(request, "plugins", params.path);
}
