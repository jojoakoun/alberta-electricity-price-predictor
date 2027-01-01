const { pool } = require("../db/pool");

// A single database snapshot provides the reporting cutoff and finalized prices.
async function getMonitoringSnapshot() {
  const { rows } = await pool.query(`
    WITH cutoff AS (SELECT statement_timestamp() AS as_of)
    SELECT as_of,
      (SELECT COALESCE(json_agg(o ORDER BY o.issued_at, o.horizon_hours), '[]')
       FROM (
         SELECT f.*, p.actual_price::double precision AS actual_price
         FROM forecast_observations f
         LEFT JOIN hourly_prices p ON p.datetime_utc = f.target_time_utc
           AND f.target_time_utc <= cutoff.as_of
         WHERE f.issued_at > cutoff.as_of - interval '2160 hours'
           AND f.issued_at <= cutoff.as_of
       ) o) AS observations,
      (SELECT COALESCE(json_agg(json_build_object(
         'time', datetime_utc, 'price', actual_price::double precision
       )), '[]')
       FROM hourly_prices
       WHERE datetime_utc > cutoff.as_of - interval '1440 hours'
         AND datetime_utc <= cutoff.as_of AND actual_price IS NOT NULL) AS market
    FROM cutoff;
  `);
  return rows[0];
}

module.exports = { getMonitoringSnapshot };
