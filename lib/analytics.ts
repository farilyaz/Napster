export type SiteEventProperties = Record<string, string | number | boolean | null | undefined>;

export function trackSiteEvent(name: string, properties: SiteEventProperties = {}) {
    if (typeof window === "undefined") return;

    const payload = JSON.stringify({
        name,
        properties,
        path: window.location.pathname,
        timestamp: new Date().toISOString(),
    });

    if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/analytics", new Blob([payload], { type: "application/json" }));
        return;
    }

    fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
    }).catch(() => undefined);
}
