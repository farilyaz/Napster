import { MarketplaceScopeError } from "@/lib/marketplace/scope";
import { UncertifiedPluginError } from "@/lib/marketplace/catalog";
import { proxyAuthErrorResponse } from "@/lib/proxy/auth";

export function marketplaceErrorResponse(error: unknown) {
    if (error instanceof MarketplaceScopeError || error instanceof UncertifiedPluginError) {
        return Response.json(
            {
                error: {
                    code: error.code,
                    message: error.message,
                },
            },
            { status: error.status }
        );
    }
    return proxyAuthErrorResponse(error);
}
