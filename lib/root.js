// 202135978 성현준

const db = require('./db');
var sanitizeHtml = require('sanitize-html'); 

function authIsOwner(req, res) {
    var name = 'Guest';
    var login = false;
    var cls = 'NON';

    if (req.session.is_logined) {
        name = req.session.name;
        login = true;
        cls = req.session.cls;
    }

    return { name, login, cls };
}

module.exports = {
    home: (req, res) => {
        var { login, name, cls } = authIsOwner(req, res);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM product;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                body: 'product.ejs',
                cls: cls,
                boardtypes: results[0],
                products: results[1],
                codes: results[2],
                hideButtons: true
            };

            res.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    categoryview: (req, res) => {
        var { login, name, cls } = authIsOwner(req, res);

        var categ = req.params.categ;
        var main_id = categ.substring(0, 4);
        var sub_id = categ.substring(4, 8);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';
        var sql3 = 'SELECT * FROM product WHERE main_id = "' + main_id + '" AND sub_id = "' + sub_id + '";';

        db.query(sql1 + sql2 + sql3, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'product.ejs',
                boardtypes: results[0],
                codes: results[1],
                products: results[2],
                hideButtons: true
            };

            res.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    search: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var keyword = sanitizeHtml(req.body.search);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';
        var sql3 = `
            SELECT * FROM product 
            WHERE name LIKE ? 
            OR brand LIKE ? 
            OR supplier LIKE ?;
        `;

        var likeVal = `%${keyword}%`;

        db.query(sql1 + sql2 + sql3, [likeVal, likeVal, likeVal], (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'product.ejs',
                boardtypes: results[0],
                codes: results[1],
                products: results[2],
                hideButtons: true
            };

            res.render('mainFrame', context);
        });
    },

    detail: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var prodId = req.params.prodId;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';
        var sql3 = 'SELECT * FROM product WHERE prod_id = ?;';

        db.query(sql1 + sql2 + sql3, [prodId], (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'productDetail.ejs',
                boardtypes: results[0],
                codes: results[1],
                pDetail: results[2],
                p: (cls === 'CST' ? 'Y' : 'N')
            };

            res.render('mainFrame', context);
        });
    },

    cartview: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = `
            SELECT c.cart_id, c.loginid, p.name AS customer_name, c.prod_id, pr.name AS product_name, c.date
            FROM cart c
            JOIN person p ON c.loginid = p.loginid
            JOIN product pr ON c.prod_id = pr.prod_id
            ORDER BY c.date DESC;
        `;

        db.query(sql1 + sql2 + sql3, (error, results) => {
            if (error) {
                console.error(error);
                return res.status(500).send("장바구니 조회 중 오류 발생");
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'cartView.ejs',
                boardtypes: results[0],
                codes: results[1],      
                carts: results[2]       
            };

            res.render('mainFrame', context);
        });
    },

    cartupdate: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const cartId = req.params.cartId;

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = 'SELECT * FROM cart WHERE cart_id = ?;';
        const sql4 = 'SELECT loginid, name FROM person WHERE class = "CST";';
        const sql5 = 'SELECT prod_id, name FROM product;';

        db.query(sql1 + sql2 + sql3 + sql4 + sql5, [cartId], (err, results) => {
            if (err || results[2].length === 0) {
                console.error(err || '해당 cart 없음');
                return res.status(500).send('오류 발생 또는 해당 cart 없음');
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'cartU.ejs',
                boardtypes: results[0],
                codes: results[1],
                cart: results[2][0],
                persons: results[3],
                products: results[4],
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error(err);
                    return res.status(500).send('템플릿 렌더링 오류');
                }
                res.end(html);
            });
        });
    },


    cartupdate_process: (req, res) => {
        const { cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const cart_id = sanitizeHtml(req.body.cart_id);
        const loginid = sanitizeHtml(req.body.loginid);
        const prod_id = sanitizeHtml(req.body.prod_id);
        const date = sanitizeHtml(req.body.date);

        if (!cart_id || !loginid || !prod_id || !date) {
            return res.send("모든 값을 정확히 입력해주세요.");
        }

        const sql = `
            UPDATE cart 
            SET loginid = ?, prod_id = ?, date = ?
            WHERE cart_id = ?
        `;

        db.query(sql, [loginid, prod_id, date, cart_id], (err, result) => {
            if (err) {
                console.error("장바구니 수정 오류:", err);
                return res.status(500).send("DB 수정 중 오류 발생");
            }

            res.redirect('/cartview');
        });
    },

    cartdelete: (req, res) => {
        const { cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const cartId = req.params.cartId;

        const sql = 'DELETE FROM cart WHERE cart_id = ?;';
        db.query(sql, [cartId], (err, result) => {
            if (err) {
                console.error('장바구니 삭제 오류:', err);
                return res.status(500).send('장바구니 삭제 중 오류 발생');
            }

            res.redirect('/cartview');
        });
    },

    purchaseview: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = `
            SELECT 
                p.purchase_id,
                p.loginid,
                per.name AS customer_name,
                p.prod_id,
                pr.name AS product_name,
                p.date,
                p.price,
                p.point,
                p.qty,
                p.total,
                p.payYN,
                p.cancel,
                p.refund
            FROM purchase p
            JOIN person per ON p.loginid = per.loginid
            JOIN product pr ON p.prod_id = pr.prod_id
            ORDER BY p.date DESC;
        `;

        db.query(sql1 + sql2 + sql3, (err, results) => {
            if (err) {
                console.error("구매 조회 오류:", err);
                return res.status(500).send("구매 목록 조회 중 오류 발생");
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                boardtypes: results[0],
                codes: results[1],
                purchases: results[2],
                body: 'purchaseView.ejs'
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error("템플릿 렌더링 오류:", err);
                    return res.status(500).send("템플릿 렌더링 중 오류 발생");
                }
                res.end(html);
            });
        });
    },

    purchaseupdate: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");
        const purchaseId = req.params.purchaseId;

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = 'SELECT * FROM purchase WHERE purchase_id = ?;';
        const sql4 = 'SELECT loginid, name FROM person WHERE class = "CST";';
        const sql5 = 'SELECT prod_id, name FROM product;';

        db.query(sql1 + sql2 + sql3 + sql4 + sql5, [purchaseId], (err, results) => {
            if (err || results[2].length === 0) {
                console.error(err || '해당 purchase 없음');
                return res.status(500).send('오류 발생 또는 해당 purchase 없음');
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'purchaseU.ejs',      
                boardtypes: results[0],
                codes: results[1],
                purchase: results[2][0],
                persons: results[3],              
                products: results[4],       
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error(err);
                    return res.status(500).send('템플릿 렌더링 오류');
                }
                res.end(html);
            });
        });
    },

    purchaseupdate_process: (req, res) => {
        const { cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const sanitize = sanitizeHtml;

        const purchase_id = sanitize(req.body.purchase_id);
        const loginid = sanitize(req.body.loginid);
        const prod_id = sanitize(req.body.prod_id);
        const date = sanitize(req.body.date);
        const price = parseInt(req.body.price);
        const point = parseInt(req.body.point);
        const qty = parseInt(req.body.qty);
        const total = parseInt(req.body.total);
        const payYN = sanitize(req.body.payYN);
        const cancel = sanitize(req.body.cancel);
        const refund = sanitize(req.body.refund);

        if (!purchase_id || !loginid || !prod_id || !date) {
            return res.status(400).send("모든 값을 정확히 입력해주세요.");
        }

        const sql = `
            UPDATE purchase
            SET loginid = ?, prod_id = ?, date = ?, price = ?, point = ?, qty = ?, total = ?, payYN = ?, cancel = ?, refund = ?
            WHERE purchase_id = ?
        `;

        db.query(sql, [loginid, prod_id, date, price, point, qty, total, payYN, cancel, refund, purchase_id], (err, result) => {
            if (err) {
                console.error("구매 수정 오류:", err);
                return res.status(500).send("구매 수정 중 오류 발생");
            }

            res.redirect('/purchaseview');
        });
    },

    purchasedelete: (req, res) => {
        const { cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const purchaseId = req.params.purchaseId;

        const sql = `DELETE FROM purchase WHERE purchase_id = ?`;

        db.query(sql, [purchaseId], (err, result) => {
            if (err) {
                console.error("구매 삭제 오류:", err);
                return res.status(500).send("구매 삭제 중 오류 발생");
            }

            res.redirect('/purchaseview');
        });
    },

    customeranal: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'CEO') return res.status(403).send("경영진만 접근 가능합니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = `
            SELECT address, ROUND((COUNT(*) / (SELECT COUNT(*) FROM person)) * 100, 2) AS rate 
            FROM person 
            GROUP BY address;
        `;

        db.query(sql1 + sql2 + sql3, (err, results) => {
            if (err) {
                console.error("고객 분포 조회 오류:", err);
                return res.status(500).send("고객 분포 조회 중 오류 발생");
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                boardtypes: results[0],
                codes: results[1],
                percentage: results[2],
                body: 'analCustomer.ejs'
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error("템플릿 렌더링 오류:", err);
                    return res.status(500).send("템플릿 렌더링 중 오류 발생");
                }
                res.end(html);
            });
        });
    }


};
