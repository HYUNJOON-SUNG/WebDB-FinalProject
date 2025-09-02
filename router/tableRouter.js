// 202135978 성현준

const express = require('express');
const router = express.Router();
const table = require('../lib/table');

router.get('/', (req, res) => {
    table.manage(req, res);
});

router.get('/view/:table', (req, res) => {
    table.viewTable(req, res);
});

module.exports = router;
