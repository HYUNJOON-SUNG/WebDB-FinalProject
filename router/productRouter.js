// 202135978 성현준

const express = require('express');
const router = express.Router();
const product = require('../lib/product');

router.get('/view', (req, res) => {
    product.view(req, res);
});

router.get('/create', (req, res) => {
    product.create(req, res);
});

router.post('/create_process', (req, res) => {
    product.create_process(req, res);
});

router.get('/update/:prodId', (req, res) => {
    product.update(req, res);
});

router.post('/update_process', (req, res) => {
    product.update_process(req, res);
});

router.get('/delete/:prodId', (req, res) => {
    product.delete_process(req, res);
});


module.exports = router;