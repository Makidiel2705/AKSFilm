const express = require('express');
const router = express.Router();
const { register } = require('../utils/metrics');

// =========================================================================
// ROUTE: Prometheus Metrics Endpoint (/metrics)
// Cung cấp dữ liệu metrics định dạng OpenMetrics/Prometheus cho Prometheus Server scrape
// =========================================================================
router.get('/', async (req, res, next) => {
    try {
        res.set('Content-Type', register.contentType);
        res.status(200).send(await register.metrics());
    } catch (err) {
        next(err);
    }
});

module.exports = router;
