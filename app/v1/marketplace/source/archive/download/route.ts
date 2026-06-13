import { readR2Object } from "@/lib/marketplace/r2";
import { CURATED_SOURCE_OBJECT_KEY } from "@/lib/marketplace/source-archive";
import { marketplaceErrorResponse } from "@/lib/marketplace/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    try {
        const object = await readR2Object(CURATED_SOURCE_OBJECT_KEY);
        return new Response(object.body, {
            headers: {
                "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
                "Content-Type": "application/zip",
                "Content-Disposition": "attachment; filename=nap-plugins.zip",
            },
        });
    } catch (error) {
        return marketplaceErrorResponse(error);
    }
}
