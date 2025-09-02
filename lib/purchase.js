// 202135978 성현준

const db = require('./db');
var sanitizeHtml = require('sanitize-html'); 

function authIsOwner(req, res) {
    var name = 'Guest';
    var login = false;
    var cls = 'NON';
    var loginid = null;

    if (req.session.is_logined) {
        name = req.session.name;
        login = true;
        cls = req.session.cls;
        loginid = req.session.loginid;
    }

    return { name, login, cls, loginid };
}

module.exports = {
    purchasedetail: (req, res) => {
        const prodId = req.params.prodId;
        const { name, login, cls, loginid } = authIsOwner(req, res);

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM product WHERE prod_id = ?;';
        const sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [prodId], (err, results) => {
            if (err || results[1].length === 0) {
                console.error(err || '상품 없음');
                return res.status(500).send('오류 발생 또는 상품 없음');
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'purchaseDetail.ejs',
                boardtypes: results[0],
                pDetail: results[1],
                codes: results[2]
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

    purchase_process: (req, res) => {
        const { loginid, cls } = authIsOwner(req, res);

        if (!loginid) return res.send("로그인이 필요합니다.");
        if (cls !== 'CST') return res.send("고객(CST) 권한만 구매할 수 있습니다.");

        const prod_id = sanitizeHtml(req.body.prod_id);
        const qty = parseInt(req.body.qty);

        if (!prod_id || !qty || qty <= 0) {
            return res.send("상품 정보 또는 수량이 잘못되었습니다.");
        }

        const sql1 = `SELECT price FROM product WHERE prod_id = ?`;
        db.query(sql1, [prod_id], (err, result) => {
            if (err || result.length === 0) {
                console.error(err || '상품 없음');
                return res.send("상품 정보를 불러올 수 없습니다.");
            }

            const price = result[0].price;
            const total = price * qty;

            const now = new Date();
            const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} : ${String(now.getHours()).padStart(2, '0')}시 ${String(now.getMinutes()).padStart(2, '0')}분 ${String(now.getSeconds()).padStart(2, '0')}초`;

            const sql2 = `
                INSERT INTO purchase (loginid, prod_id, date, price, point, qty, total)
                VALUES (?, ?, ?, ?, 0, ?, ?)
            `;

            db.query(sql2, [loginid, prod_id, date, price, qty, total], (err2) => {
                if (err2) {
                    console.error(err2);
                    return res.send("구매 등록 중 오류 발생");
                }

                res.redirect('/purchase');
            });
        });
    },

    purchase: (req, res) => {
        const { loginid, name, login, cls } = authIsOwner(req, res);

        if (!loginid) return res.send("로그인이 필요합니다.");
        if (cls !== 'CST') return res.send("고객(CST) 권한만 이용할 수 있습니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = `
            SELECT p.purchase_id, pr.name, pr.image, p.price, p.qty, p.total, p.date, p.cancel
            FROM purchase p
            JOIN product pr ON p.prod_id = pr.prod_id
            WHERE p.loginid = ?
            ORDER BY p.purchase_id DESC;
        `;
        const sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [loginid], (err, results) => {
            if (err) {
                console.error(err);
                return res.send("DB 조회 중 오류 발생");
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'purchase.ejs',
                boardtypes: results[0],
                purchases: results[1],
                codes: results[2]
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error(err);
                    return res.status(500).send("화면 렌더링 실패");
                }
                res.end(html);
            });
        });
    },

    cancel: (req, res) => {
        const { loginid } = authIsOwner(req, res);
        if (!loginid) return res.send("로그인이 필요합니다.");

        const purchaseId = req.params.purchaseId;
        const sql = `UPDATE purchase SET cancel = 'Y' WHERE purchase_id = ?`;

        db.query(sql, [purchaseId], (err) => {
            if (err) {
                console.error(err);
                return res.send("구매 취소 중 오류 발생");
            }

            res.redirect('/purchase');
        });
    },

    cart_process: (req, res) => {
        const { loginid, cls } = authIsOwner(req, res);
        if (!loginid) return res.send("로그인이 필요합니다.");
        if (cls !== 'CST') return res.send("고객(CST) 권한만 장바구니를 사용할 수 있습니다.");

        const prod_id = sanitizeHtml(req.body.prod_id);
        if (!prod_id) return res.send("상품 정보가 잘못되었습니다.");

        const sqlCheck = `SELECT COUNT(*) AS cnt FROM cart WHERE loginid = ? AND prod_id = ?`;
        db.query(sqlCheck, [loginid, prod_id], (err, result) => {
            if (err) {
                console.error(err);
                return res.send("장바구니 확인 중 오류 발생");
            }

            if (result[0].cnt > 0) {
                return res.send("<script>alert('장바구니에 이미 있는 제품입니다.'); location.href='/purchase/cart';</script>");
            }

            const now = new Date();
            const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} : ${String(now.getHours()).padStart(2, '0')}시 ${String(now.getMinutes()).padStart(2, '0')}분 ${String(now.getSeconds()).padStart(2, '0')}초`;

            const sqlInsert = `INSERT INTO cart (loginid, prod_id, date) VALUES (?, ?, ?)`;
            db.query(sqlInsert, [loginid, prod_id, date], (err2) => {
                if (err2) {
                    console.error(err2);
                    return res.send("장바구니 등록 중 오류 발생");
                }
                res.redirect('/purchase/cart');
            });
        });
    },

    cart: (req, res) => {
        const { loginid, name, login, cls } = authIsOwner(req, res);
        if (!loginid) return res.send("로그인이 필요합니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = `
            SELECT c.cart_id, p.name, p.image, p.price, c.date
            FROM cart c
            JOIN product p ON c.prod_id = p.prod_id
            WHERE c.loginid = ?
            ORDER BY c.cart_id DESC;
        `;
        const sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [loginid], (err, results) => {
            if (err) {
                console.error(err);
                return res.send("장바구니 조회 중 오류 발생");
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'cart.ejs',
                boardtypes: results[0],
                carts: results[1],
                codes: results[2]
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error(err);
                    return res.status(500).send("장바구니 렌더링 실패");
                }
                res.end(html);
            });
        });
    },

    cart_delete: (req, res) => {
        const { loginid } = authIsOwner(req, res);
        if (!loginid) return res.send("로그인이 필요합니다.");

        let selected = req.body['selected[]'];

        if (!selected) {
            return res.send("<script>alert('삭제할 상품을 선택해 주세요.'); location.href='/purchase/cart';</script>");
        }

        if (!Array.isArray(selected)) {
            selected = [selected];
        }

        selected = selected.map(id => parseInt(id));

        const sql = `DELETE FROM cart WHERE cart_id IN (?) AND loginid = ?`;
        db.query(sql, [selected, loginid], (err) => {
            if (err) {
                console.error(err);
                return res.send("장바구니 삭제 중 오류 발생");
            }
            res.redirect('/purchase/cart');
        });
    },

    cart_order: (req, res) => {
    const { loginid } = authIsOwner(req, res);
    if (!loginid) return res.send("<script>alert('로그인이 필요합니다.'); location.href='/';</script>");

    let selected = req.body['selected[]'];

    if (!selected) {
        return res.send("<script>alert('구매할 상품을 선택해 주세요.'); location.href='/purchase/cart';</script>");
    }

    if (!Array.isArray(selected)) selected = [selected];

    const now = new Date();
    const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} : ${String(now.getHours()).padStart(2, '0')}시 ${String(now.getMinutes()).padStart(2, '0')}분 ${String(now.getSeconds()).padStart(2, '0')}초`;

    const placeholders = selected.map(() => '?').join(',');
    const sql = `
        SELECT c.cart_id, c.prod_id, p.price
        FROM cart c
        JOIN product p ON c.prod_id = p.prod_id
        WHERE c.cart_id IN (${placeholders}) AND c.loginid = ?
    `;

    db.query(sql, [...selected, loginid], (err, cartItems) => {
        if (err) {
            console.error(err);
            return res.send("장바구니 조회 중 오류 발생");
        }

        const insertValues = cartItems.map((item) => {
            const qty = parseInt(req.body[`qty_${item.cart_id}`]) || 1;
            const total = item.price * qty;
            return [loginid, item.prod_id, date, item.price, 0, qty, total];
        });

        const insertSQL = `
            INSERT INTO purchase (loginid, prod_id, date, price, point, qty, total)
            VALUES ?
        `;

        db.query(insertSQL, [insertValues], (err2) => {
            if (err2) {
                console.error(err2);
                return res.send("구매 처리 중 오류 발생");
            }

            const deleteSQL = `
                DELETE FROM cart WHERE cart_id IN (${placeholders}) AND loginid = ?
            `;
            db.query(deleteSQL, [...selected, loginid], (err3) => {
                if (err3) {
                    console.error(err3);
                    return res.send("장바구니 삭제 중 오류 발생");
                }

                res.redirect('/purchase');
            });
        });
    });
}


    
    
};
