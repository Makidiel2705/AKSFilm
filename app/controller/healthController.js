const mongoose = require('mongoose');

// =========================================================================
// CONTROLLER: Quản lý Health Check phục vụ DevOps
// Cung cấp endpoint cho Docker HEALTHCHECK, Kubernetes Liveness/Readiness Probe,
// và các công cụ giám sát hệ thống (Monitoring / Uptime Robot)
// =========================================================================

exports.getHealthCheck = (req, res) => {
    // Trạng thái kết nối MongoDB:
    // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
    const dbStatusMap = {
        0: 'Disconnected',
        1: 'Connected',
        2: 'Connecting',
        3: 'Disconnecting'
    };

    const dbState = mongoose.connection.readyState;
    const isDbConnected = dbState === 1;

    // Trả về status 200 nếu kết nối cơ sở dữ liệu bình thường, ngược lại 503 Service Unavailable
    const httpStatus = isDbConnected ? 200 : 503;

    res.status(httpStatus).json({
        status: isDbConnected ? 'UP' : 'DEGRADED',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        database: {
            status: dbStatusMap[dbState] || 'Unknown',
            readyState: dbState
        },
        system: {
            nodeVersion: process.version,
            memoryUsage: process.memoryUsage(),
            environment: process.env.NODE_ENV || 'development'
        }
    });
};
