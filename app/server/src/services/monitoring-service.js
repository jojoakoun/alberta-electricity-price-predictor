const { getMonitoringSnapshot } = require("../repositories/monitoring-repository");
const { buildReliabilityReport } = require("../domain/forecast-reliability");

async function getForecastReliability() {
  return buildReliabilityReport(await getMonitoringSnapshot());
}

module.exports = { getForecastReliability };
