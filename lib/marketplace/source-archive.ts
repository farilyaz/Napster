export const CURATED_SOURCE_OBJECT_KEY = "marketplace/source/nap-plugins.zip";
export const CURATED_SOURCE_DOWNLOAD_URL =
    "https://nap-code.com/v1/marketplace/source/archive/download";

export function curatedSourceArchiveMetadata() {
    return {
        download_url: CURATED_SOURCE_DOWNLOAD_URL,
        scope: { included: 30, excluded: 143, total: 173 },
    };
}
