const express = require('express');
const router = express.Router();
const healthController = require('../controller/healthController');

// =========================================================================
// ROUTE: Health check dành cho DevOps
// Phục vụ Docker HEALTHCHECK, Kubernetes Liveness/Readiness Probe, CI/CD Pipeline
// =========================================================================
router.get('/', healthController.getHealthCheck);

module.exports = router;
