const express = require('express');
const router = express.Router();
const { getTour, createTour, getTourbyID, updateTourbyID, deleteTourbyID, getTourStat } = require(`${__dirname}/../controller/tourController.js`);

router.param('id', (req, res, next, val) => {
    console.log(`id: ${val}`);
    next();
});

router.route('/')
    .get(getTour) // GetTour: middleware
    .post(createTour);

router.route('/:id')
    .get(getTourbyID)
    .patch(updateTourbyID)
    .delete(deleteTourbyID);

module.exports = router;