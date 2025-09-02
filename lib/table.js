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
    manage: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = `
            SELECT *
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_SCHEMA = 'webdb2025';
        `;

        db.query(sql1 + sql2 + sql3, (err, results) => {
            if (err) {
                console.error('테이블 조회 오류:', err);
                return res.status(500).send('테이블 목록 조회 중 오류 발생');
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                boardtypes: results[0], 
                codes: results[1],  
                tables: results[2], 
                body: 'tableManage.ejs'
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error('렌더링 오류:', err);
                    return res.status(500).send('렌더링 오류 발생');
                }
                res.end(html);
            });
        });
    },

    viewTable: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (cls !== 'MNG') return res.status(403).send("관리자만 접근 가능합니다.");

        const tableName = sanitizeHtml(req.params.table);

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = 'SELECT * FROM code;';
        const sql3 = `SELECT * FROM \`${tableName}\`;`;
        const sql4 = `
            SELECT *
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = 'webdb2025' AND TABLE_NAME = ?;
        `;

        db.query(sql1 + sql2 + sql3 + sql4, [tableName], (err, results) => {
            if (err) {
                console.error('테이블 상세 조회 오류:', err);
                return res.status(500).send('테이블 데이터 조회 중 오류 발생');
            }

            const context = {
                who: name,
                login: login,
                cls: cls,
                boardtypes: results[0],
                codes: results[1],
                rows: results[2],
                columns: results[3],
                tableName,
                body: 'tableView.ejs'
            };

            req.app.render('mainFrame', context, (err, html) => {
                if (err) {
                    console.error('렌더링 오류:', err);
                    return res.status(500).send('렌더링 오류 발생');
                }
                res.end(html);
            });
        });
    }

};
