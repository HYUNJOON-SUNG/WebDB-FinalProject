// 202135978 성현준

const express = require('express');
const router = express.Router();
const purchase = require('../lib/purchase');

router.get('/', (req, res) => {
    purchase.purchase(req, res);
});

router.get('/detail/:prodId', (req, res) => {
    purchase.purchasedetail(req, res);
});

router.post('/purchase_process', (req, res) => {
    purchase.purchase_process(req, res);
});

router.get('/cancel/:purchaseId', (req, res) => {
    purchase.cancel(req, res);
});

router.post('/cart_process', (req, res) => {
    purchase.cart_process(req, res);
});

router.get('/cart', (req, res) => {
    purchase.cart(req, res);
});

router.post('/cart_order', (req, res) => {
    purchase.cart_order(req, res);
});

router.post('/cart_delete', (req, res) => {
    purchase.cart_delete(req, res);
});

module.exports = router;