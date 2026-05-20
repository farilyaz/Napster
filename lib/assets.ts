export const ASSET_VERSION = "2026-05-20-refresh-1";

export function assetPath(path: string) {
    return `${path}?v=${ASSET_VERSION}`;
}
