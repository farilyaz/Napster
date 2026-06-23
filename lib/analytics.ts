export type SiteEventProperties = Record<string, string | number | boolean | null | undefined>;

export function trackSiteEvent(name: string, properties: SiteEventProperties = {}) {
    if (typeof window === "undefined") return;

    const path = window.location.pathname;
    const schedule = "requestIdleCallback" in window
        ? (callback: () => void) => window.requestIdleCallback(callback, { timeout: 2000 })
        : (callback: () => void) => window.setTimeout(callback, 0);

    schedule(() => {
        const payload = JSON.stringify({
            name,
            properties,
            path,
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
    });
}
