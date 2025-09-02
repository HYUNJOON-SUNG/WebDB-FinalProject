// 202135978 성현준

var db = require('./db');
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

    view: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM person;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                body: 'person.ejs',
                cls: cls,
                boardtypes: results[0],
                persons: results[1],
                codes: results[2]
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
                body: 'personCU.ejs',
                cls: cls,
                mode: 'create',
                data: null,
                boardtypes: results[0],
                codes: results[1]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    create_process: (req, res) => {
        var post = req.body;

        var loginid = sanitizeHtml(post.loginid);
        var password = sanitizeHtml(post.password);
        var name = sanitizeHtml(post.name);
        var mf = sanitizeHtml(post.mf);
        var address = sanitizeHtml(post.address);
        var tel = sanitizeHtml(post.tel);
        var birth = sanitizeHtml(post.birth);
        var userClass = sanitizeHtml(post.class);

        if (!loginid || !password || !name || !mf || !address || !tel || !birth || !userClass) {
            res.send("항목들 다 입력하세요.");
            return;
        }

        const insertQuery = `
            INSERT INTO person (loginid, password, name, mf, address, tel, birth, class)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(insertQuery, [loginid, password, name, mf, address, tel, birth, userClass], (err, result) => {
            if (err) {
                console.error(err);
                res.send("고객 등록 실패");
                return;
            }

            res.redirect('/person/view');
        });
    },

    update: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var loginid = req.params.loginId;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM person WHERE loginid = ?;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [loginid], (err, results) => {
            if (err || results[1].length === 0) return;

            var context = {
                who: name,
                login: login,
                body: 'personCU.ejs',
                cls: cls,
                mode: 'update',
                data: results[1][0],
                boardtypes: results[0],
                codes: results[2]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    update_process: (req, res) => {
        var post = req.body;

        var loginid = sanitizeHtml(post.loginid);
        var password = sanitizeHtml(post.password);
        var name = sanitizeHtml(post.name);
        var mf = sanitizeHtml(post.mf);
        var address = sanitizeHtml(post.address);
        var tel = sanitizeHtml(post.tel);
        var birth = sanitizeHtml(post.birth);
        var userClass = sanitizeHtml(post.class);

        if (!password || !name || !mf || !address || !tel || !birth || !userClass) {
            res.send("항목들 다 입력하세요.");
            return;
        }

        const insertQuery = `
            UPDATE person 
            SET password = ?, name = ?, mf = ?, address = ?, tel = ?, birth = ?, class = ?
            WHERE loginid = ?
        `;

        db.query(insertQuery, [password, name, mf, address, tel, birth, userClass, loginid], (err, result) => {
            if (err) {
                res.send("고객 수정 실패");
                return;
            }

            res.redirect('/person/view');
        });
    },

    delete_process: (req, res) => {
        var loginid = req.params.loginId;

        var sql = 'DELETE FROM person WHERE loginid = ?';

        db.query(sql, loginid, (err, result) => {
            if (err) return;

            res.redirect('/person/view');
        });
    }
};
