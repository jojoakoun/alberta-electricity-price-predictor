const express = require("express");
const { getForecastReliability } = require("../services/monitoring-service");

const router = express.Router();
router.get("/forecast-reliability", async (req, res, next) => {
  try {
    res.json(await getForecastReliability());
  } catch (error) {
    next(error);
  }
});

module.exports = { forecastReliabilityRouter: router };
