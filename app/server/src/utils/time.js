const ALBERTA_TIME_ZONE = "America/Edmonton";

// Older ICU releases still move Alberta's clocks back in November 2026.
// Preserve historical DST and apply permanent Alberta Time when needed.
const ABT_START = Date.UTC(2026, 10, 1, 8);

const supportsABT = new Intl.DateTimeFormat("en-GB", {
  timeZone: ALBERTA_TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
}).format(new Date("2026-12-31T12:00:00Z")) === "06";

function getAlbertaTimeZone(value) {
  return !supportsABT && new Date(value).getTime() >= ABT_START
    ? "Etc/GMT+6"
    : ALBERTA_TIME_ZONE;
}


function formatAlbertaTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new TypeError("A valid timestamp is required.");
  }

  // IANA timezone conversion keeps Alberta daylight-saving changes out of the
  // client and avoids fixed-offset timestamp errors.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: getAlbertaTimeZone(date),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

module.exports = {
  ALBERTA_TIME_ZONE,
  getAlbertaTimeZone,
  formatAlbertaTime,
};
