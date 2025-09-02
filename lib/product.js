// 202135978 성현준

var db = require('./db');
var sanitizeHtml = require('sanitize-html');
var multer = require('multer');
var path = require('path');
var fs = require('fs');

var storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/images/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
var upload = multer({ storage: storage });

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

    view: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM product;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'product.ejs',
                boardtypes: results[0],
                products: results[1],
                codes: results[2],
                hideButtons: false
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    create: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'productC.ejs',
                boardtypes: results[0],
                categories: results[1],
                codes: results[1]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    create_process: (req, res) => {
        upload.single('image')(req, res, (err) => {
            if (err) return;

            const { category, name, price, stock, brand, supplier } = req.body;
            const imagePath = req.file ? `images/${req.file.filename}` : null;
            const [main_id, sub_id] = category.split(':');

            const sql = `INSERT INTO product (main_id, sub_id, name, price, stock, brand, supplier, image) 
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
            const values = [main_id, sub_id, name, price, stock, brand, supplier, imagePath];

            db.query(sql, values, (error) => {
                if (error) return;
                res.redirect('/product/view');
            });
        });
    },

    update: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        const prodId = req.params.prodId;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM product WHERE prod_id = ?;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [prodId], (error, results) => {
            if (error) return;
            if (results[1].length === 0) return res.redirect('/product/view');

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'productU.ejs',
                boardtypes: results[0],
                product: results[1][0],
                categories: results[2],
                codes: results[2]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    update_process: (req, res) => {
        upload.single('image')(req, res, (err) => {
            if (err) {
                console.error(err);
                return res.redirect('/product/view');
            }

            const { prodId, name, price, stock, brand, supplier, category } = req.body;
            const imagePath = req.file ? `images/${req.file.filename}` : null;
            const [main_id, sub_id] = category.split(':');

            let sql = `UPDATE product SET main_id = ?, sub_id = ?, name = ?, price = ?, stock = ?, brand = ?, supplier = ?`;
            let values = [main_id, sub_id, name, price, stock, brand, supplier];

            if (imagePath) {
                sql += `, image = ?`;
                values.push(imagePath);
            }

            sql += ` WHERE prod_id = ?`;
            values.push(prodId);

            db.query(sql, values, (error) => {
                if (error) console.error(error);
                res.redirect('/product/view');
            });
        });
    },

    delete_process: (req, res) => {
        const prodId = req.params.prodId;

        const selectSql = `SELECT image FROM product WHERE prod_id = ?`;

        db.query(selectSql, [prodId], (error, result) => {
            if (error) {
                console.error(error);
                return res.redirect('/product/view');
            }

            if (result.length > 0) {
                const imagePath = result[0].image;

                if (imagePath) {
                    const filePath = `public/${imagePath}`;
                    fs.unlink(filePath, (err) => {
                        if (err) console.error(`Failed to delete file: ${filePath}`);
                    });
                }

                const deleteSql = `DELETE FROM product WHERE prod_id = ?`;

                db.query(deleteSql, [prodId], (error) => {
                    if (error) console.error(error);
                    res.redirect('/product/view');
                });
            } else {
                res.redirect('/product/view');
            }
        });
    }

};
