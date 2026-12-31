jest.mock("../src/repositories/monitoring-repository", () => ({
  getMonitoringSnapshot: jest.fn(),
}));

const request = require("supertest");
const { createApp } = require("../src/app");
const { getMonitoringSnapshot } = require("../src/repositories/monitoring-repository");

test("publishes a read-only aggregate report with an honest empty status", async () => {
  getMonitoringSnapshot.mockResolvedValue({
    as_of: "2026-12-30T12:00:00Z", observations: [], market: [],
  });
  const response = await request(createApp()).get("/api/v1/forecast-reliability");
  expect(response.status).toBe(200);
  expect(response.body.status).toBe("awaiting_observations");
  expect(response.body.recordedForecasts).toBe(0);
  expect(response.body).not.toHaveProperty("observations");
});
