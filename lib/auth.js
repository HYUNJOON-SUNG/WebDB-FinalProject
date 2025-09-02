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
    login: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (err, results) => {
            if (err) throw err;

            var context = {
                who: name,
                login: login,
                body: 'login.ejs',
                cls: cls,
                boardtypes: results[0],
                codes: results[1]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    login_process: (req, res) => {
        var post = req.body;
        var sntzedLoginid = sanitizeHtml(post.loginid);
        var sntzedPassword = sanitizeHtml(post.password);
    
        db.query(
            'SELECT COUNT(*) AS num FROM person WHERE loginid = ? AND password = ?',
            [sntzedLoginid, sntzedPassword],
            (error, results) => {
                if (results[0].num === 1) {
                    db.query(
                        'SELECT name, class, loginid FROM person WHERE loginid = ? AND password = ?',
                        [sntzedLoginid, sntzedPassword],
                        (error, result) => {
                            req.session.is_logined = true;
                            req.session.loginid = result[0].loginid;
                            req.session.name = result[0].name;
                            req.session.cls = result[0].class;
                            res.redirect('/');
                        }
                    );
                } else {
                    req.session.is_logined = false;
                    req.session.name = 'Guest';
                    req.session.cls = 'NON';
                    res.redirect('/');
                }
            }
        );
    },
    
    logout_process: (req, res) => {
        req.session.destroy(() => {
            res.redirect('/');
        });
    },

    register: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        if (login) {
            return res.redirect('/');
        }

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (err, results) => {
            if (err) throw err;

            var context = {
                who: name,
                login: login,
                body: 'register.ejs',
                cls: cls,
                boardtypes: results[0],
                codes: results[1]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    register_process: (req, res) => {
        var post = req.body;

        var loginid = sanitizeHtml(post.loginid);
        var password = sanitizeHtml(post.password);
        var name = sanitizeHtml(post.name);
        var mf = sanitizeHtml(post.mf);
        var address = sanitizeHtml(post.address);
        var tel = sanitizeHtml(post.tel);
        var birth = sanitizeHtml(post.birth);
        var userClass = 'CST';

        // 다 입력했는지 확인
        if (!loginid || !password || !name || !mf || !address || !tel || !birth) {
            res.send("항목들 다 입력하세요.");
            return;
        }

        // 회원가입
        const insertQuery = `
            INSERT INTO person (loginid, password, name, mf, address, tel, birth, class)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.query(insertQuery, [loginid, password, name, mf, address, tel, birth, userClass], (err, result) => {
            if (err) {
                res.send("회원가입 실패");
                return;
            }

            res.redirect('/auth/login');
        });
    }
    
};


