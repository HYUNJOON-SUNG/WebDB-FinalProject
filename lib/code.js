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
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (error, results) => {
            if (error) throw error;

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'code.ejs',
                boardtypes: results[0],
                codes: results[1]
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
                body: 'codeCU.ejs',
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

        var main_id = sanitizeHtml(post.main_id);
        var main_name = sanitizeHtml(post.main_name);
        var sub_id = sanitizeHtml(post.sub_id);
        var sub_name = sanitizeHtml(post.sub_name);
        var start = sanitizeHtml(post.start);
        var end = sanitizeHtml(post.end);

        if (!main_id || !main_name || !sub_id || !sub_name || !start || !end) {
            res.send("항목들 다 입력하세요.");
            return;
        }

        var sql = `
            INSERT INTO code (main_id, main_name, sub_id, sub_name, start, end)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        db.query(sql, [main_id, main_name, sub_id, sub_name, start, end], (err, result) => {
            if (err) {
                res.send("코드 생성 실패");
                return;
            }

            res.redirect('/code/view');
        });
    },

    update: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        var main_id = req.params.main;
        var sub_id = req.params.sub;
        var start = req.params.start;
        var end = req.params.end;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = `
            SELECT * FROM code 
            WHERE main_id = ? AND sub_id = ? AND start = ? AND end = ?;
        `;
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [main_id, sub_id, start, end], (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).send("DB 오류 발생");
            }
            if (results[1].length === 0) {
                return res.status(404).send("해당 코드가 존재하지 않습니다.");
            }

            var context = {
                who: name,
                login: login,
                body: 'codeCU.ejs',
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

        var original_main_id = sanitizeHtml(post.original_main_id);
        var original_sub_id = sanitizeHtml(post.original_sub_id);

        var main_name = sanitizeHtml(post.main_name);
        var sub_name = sanitizeHtml(post.sub_name);
        var start = sanitizeHtml(post.start);
        var end = sanitizeHtml(post.end);

        if (!main_name || !sub_name || !start || !end) {
            res.send("항목들 다 입력하세요.");
            return;
        }

        var sql = `
            UPDATE code 
            SET main_name = ?, sub_name = ?, start = ?, end = ?
            WHERE main_id = ? AND sub_id = ?
        `;

        db.query(sql, [main_name, sub_name, start, end, original_main_id, original_sub_id], (err, result) => {
            if (err) return;
            res.redirect('/code/view');
        });
    },

    delete_process: (req, res) => {
        var main_id = req.params.main;
        var sub_id = req.params.sub;
        var start = req.params.start;
        var end = req.params.end;

        var sql = `
            DELETE FROM code 
            WHERE main_id = ? AND sub_id = ? AND start = ? AND end = ?
        `;

        db.query(sql, [main_id, sub_id, start, end], (err, result) => {
            if (err) return;
            res.redirect('/code/view');
        });
    }

};
