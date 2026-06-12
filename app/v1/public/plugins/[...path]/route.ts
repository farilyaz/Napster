import { handleCliPluginRequest } from "@/lib/marketplace/cli-route";
import { NextRequest } from "next/server";

type RouteContext = {
    params: Promise<{ path?: string[] }>;
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest, context: RouteContext) {
    const params = await context.params;
    return handleCliPluginRequest(request, "public/plugins", params.path);
}

export async function POST(request: NextRequest, context: RouteContext) {
    const params = await context.params;
    return handleCliPluginRequest(request, "public/plugins", params.path);
}
