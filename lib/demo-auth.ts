// Demo dashboard data is a local development aid only. Production must always
// render authenticated setup states backed by real account data.
export const demoAuthBypassEnabled =
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_NAP_DASHBOARD_DEMO === "1";
