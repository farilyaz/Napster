import { curatedSourceArchiveMetadata } from "@/lib/marketplace/source-archive";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
    return Response.json(curatedSourceArchiveMetadata(), {
        headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" },
    });
}
