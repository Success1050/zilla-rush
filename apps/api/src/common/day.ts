const DAY_MS = 86_400_000;
/** Midnight UTC of today plus `offset` days. The board resets at midnight UTC (1am in Nigeria). */
export const utcDay = (offset = 0) => new Date((Math.floor(Date.now() / DAY_MS) + offset) * DAY_MS);
