// 202135978 성현준

const { update, view } = require('./code');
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

    typeview: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (error, results) => {
            var context = {
                who: name,
                login: login,
                body: 'boardtype.ejs',
                cls: cls,
                boardtypes: results[0],
                codes: results[1]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },

    typecreate: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        if (!login || cls !== 'MNG') {
            return res.status(403).send('<script>alert("관리자만 가능합니다."); history.back();</script>');
        }

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM code;';

        db.query(sql1 + sql2, (error, results) => {
            var context = {
                who: name,
                login: login,
                body: 'boardtypeCU.ejs',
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



    typecreate_process: (req, res) => {
        var post = req.body;

        var title = post.title;
        var description = sanitizeHtml(post.description);
        var write_YN = sanitizeHtml(post.write_YN);
        var re_YN = sanitizeHtml(post.re_YN);
        var numPerPage = sanitizeHtml(post.numPerPage);

        db.query(
            'INSERT INTO boardtype (title, description, write_YN, re_YN, numPerPage) VALUES (?, ?, ?, ?, ?)',
            [title, description, write_YN, re_YN, numPerPage],
            (error, results) => {
                if (error) throw error;
                res.redirect('/board/type/view');
            }
        );
    },

    typeupdate: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        if (!login || cls !== 'MNG') {
            return res.status(403).send('<script>alert("관리자만 가능합니다."); history.back();</script>');
        }

        var typeId = req.params.typeId;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM boardtype WHERE type_id = ?;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [typeId], (error, results) => {
            var context = {
                who: name,
                login: login,
                body: 'boardtypeCU.ejs',
                cls: cls,
                mode: 'update',
                boardtypes: results[0],
                data: results[1][0],
                codes: results[2]
            };

            req.app.render('mainFrame', context, (err, html) => {
                res.end(html);
            });
        });
    },



    typeupdate_process: (req, res) => {
        var post = req.body;

        var typeId = sanitizeHtml(post.type_id);
        var title = post.title;
        var description = sanitizeHtml(post.description);
        var write_YN = sanitizeHtml(post.write_YN);
        var re_YN = sanitizeHtml(post.re_YN);
        var numPerPage = sanitizeHtml(post.numPerPage);

        db.query(
            'UPDATE boardtype SET title = ?, description = ?, write_YN = ?, re_YN = ?, numPerPage = ? WHERE type_id = ?',
            [title, description, write_YN, re_YN, numPerPage, typeId],
            (error, results) => {
                if (error) throw error;
                res.redirect('/board/type/view');
            }
        );
    },

    typedelete_process: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);

        if (!login || cls !== 'MNG') {
            return res.status(403).send('<script>alert("관리자만 가능합니다."); history.back();</script>');
        }

        var sql = 'DELETE FROM boardtype WHERE type_id = ?';
        var params = [req.params.typeId];

        db.query(sql, params, (error, results) => {
            if (error) throw error;
            res.redirect('/board/type/view');
        });
    },

    view: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var sntzedTypeId = sanitizeHtml(req.params.typeId);
        var pNum = parseInt(req.params.pNum);

        var sql1 = `SELECT * FROM boardtype;`;
        var sql2 = `SELECT * FROM boardtype WHERE type_id = ${sntzedTypeId};`;
        var sql3 = `SELECT COUNT(*) AS total FROM board WHERE type_id = ${sntzedTypeId};`;
        var sql4 = `SELECT * FROM code;`;

        db.query(sql1 + sql2 + sql3 + sql4, (error, results) => {
            var allTypes = results[0];
            var boardtypeInfo = results[1][0];
            var totalPosts = results[2][0].total;
            var codes = results[3];

            var numPerPage = boardtypeInfo.numPerPage;
            var offset = (pNum - 1) * numPerPage;
            var totalPages = Math.ceil(totalPosts / numPerPage);

            var sql5 = `
                SELECT b.board_id, b.title, b.date, b.p_id, p.name
                FROM board b
                JOIN person p ON b.loginid = p.loginid
                WHERE b.type_id = ?
                ORDER BY 
                    COALESCE(b.p_id, b.board_id) ASC,
                    b.p_id IS NOT NULL ASC,
                    b.board_id ASC
                LIMIT ? OFFSET ?
            `;

            db.query(sql5, [sntzedTypeId, numPerPage, offset], (err2, boardList) => {
                var context = {
                    who: name,
                    login: login,
                    cls: cls,
                    body: 'board.ejs',
                    type: boardtypeInfo,
                    boards: boardList,
                    boardtypes: allTypes,
                    codes: codes,
                    pNum: pNum,
                    totalPages: totalPages
                };

                req.app.render('mainFrame', context, (err3, html) => {
                    res.end(html);
                });
            });
        });
    },



    detail: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var boardId = req.params.boardId;
        var pNum = parseInt(req.params.pNum);
        const reYN = req.params.reYN;

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = `
            SELECT b.*, p.name
            FROM board b
            JOIN person p ON b.loginid = p.loginid
            WHERE b.board_id = ?;
        `;
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [boardId], (err, results) => {
            if (err) throw err;

            var allTypes = results[0];
            var board = results[1][0];
            var codes = results[2];

            var canModify = false;
            if (login && (cls === 'MNG' || req.session.loginid === board.loginid)) {
                canModify = true;
            }

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'boardR.ejs',
                boardtypes: allTypes,
                boards: board,
                codes: codes,
                pNum: pNum,
                canModify: canModify,
                reYN: reYN
            };

            req.app.render('mainFrame', context, (err2, html) => {
                if (err2) throw err2;
                res.end(html);
            });
        });
    },


    create: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var typeId = req.params.typeId;

        if (!login) {
            return res.status(403).send('<script>alert("로그인이 필요합니다."); history.back();</script>');
        }

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = 'SELECT * FROM boardtype WHERE type_id = ?;';
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [typeId], (err, results) => {
            if (err) throw err;

            var boardtypes = results[0];
            var boardtypeInfo = results[1][0];
            var codes = results[2];

            if (!(cls === 'MNG' || (cls === 'CST' && boardtypeInfo.write_YN === 'Y'))) {
                return res.status(403).send('<script>alert("해당 게시판에 글을 작성할 수 없습니다."); history.back();</script>');
            }

            var context = {
                who: name,
                login: login,
                cls: cls,
                body: 'boardC.ejs',
                boardtypes: boardtypes,
                type: boardtypeInfo,
                codes: codes,
                loginid: req.session.loginid
            };

            req.app.render('mainFrame', context, (err2, html) => {
                if (err2) throw err2;
                res.end(html);
            });
        });
    },


    create_process: (req, res) => {
        var post = req.body;

        var type_id = sanitizeHtml(post.type_id);
        var loginid = sanitizeHtml(post.loginid);
        var password = sanitizeHtml(post.password);
        var title = sanitizeHtml(post.title);
        var content = sanitizeHtml(post.content);

        var now = new Date();
        var pad = function(n) { return n.toString().padStart(2, '0'); };
        var date = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())} : ` +
                `${pad(now.getHours())}시 ${pad(now.getMinutes())}분 ${pad(now.getSeconds())}초`;

        var sql = `
            INSERT INTO board (type_id, loginid, password, title, date, content)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        db.query(sql, [type_id, loginid, password, title, date, content], (err, result) => {
            if (err) throw err;
            res.redirect(`/board/view/${type_id}/1`);
        });
    },

    update: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var boardId = req.params.boardId;
        var pNum = parseInt(req.params.pNum);

        if (!login) {
            return res.status(403).send('<script>alert("로그인이 필요합니다."); history.back();</script>');
        }

        var sql1 = 'SELECT * FROM boardtype;';
        var sql2 = `
            SELECT b.*, p.name
            FROM board b
            JOIN person p ON b.loginid = p.loginid
            WHERE b.board_id = ?;
        `;
        var sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [boardId], (err, results) => {
            if (err) throw err;

            var boardtypes = results[0];
            var board = results[1][0];
            var codes = results[2];

            if (!(cls === 'MNG' || req.session.loginid === board.loginid)) {
                return res.status(403).send('<script>alert("수정 권한이 없습니다."); history.back();</script>');
            }

            var sql4 = 'SELECT * FROM boardtype WHERE type_id = ?;';
            db.query(sql4, [board.type_id], (err2, result3) => {
                if (err2) throw err2;

                var boardtypeInfo = result3[0];

                var context = {
                    who: name,
                    login: login,
                    cls: cls,
                    body: 'boardU.ejs',
                    boardtypes: boardtypes,
                    board: board,
                    type: boardtypeInfo,
                    codes: codes,
                    pNum: pNum
                };

                req.app.render('mainFrame', context, (err3, html) => {
                    if (err3) throw err3;
                    res.end(html);
                });
            });
        });
    },


    update_process: (req, res) => {
        var post = req.body;

        var board_id = sanitizeHtml(post.board_id);
        var type_id = sanitizeHtml(post.type_id);
        var loginid = sanitizeHtml(post.loginid);
        var inputPassword = sanitizeHtml(post.password);
        var title = sanitizeHtml(post.title);
        var content = sanitizeHtml(post.content);

        var { name, login, cls } = authIsOwner(req, res);

        if (!login) {
            return res.status(403).send('<script>alert("로그인이 필요합니다."); history.back();</script>');
        }

        if (!(cls === 'MNG' || req.session.loginid === loginid)) {
            return res.status(403).send('<script>alert("수정 권한이 없습니다."); history.back();</script>');
        }

        if (cls !== 'MNG') {
            var checkSql = 'SELECT password FROM board WHERE board_id = ?';
            db.query(checkSql, [board_id], (err1, result1) => {
                if (err1) throw err1;

                if (result1.length === 0) {
                    return res.status(404).send('<script>alert("해당 게시글을 찾을 수 없습니다."); history.back();</script>');
                }

                var realPassword = result1[0].password;

                if (realPassword !== inputPassword) {
                    return res.status(403).send('<script>alert("비밀번호가 일치하지 않습니다."); history.back();</script>');
                }

                proceedUpdate();
            });
        } else {
            proceedUpdate();
        }

        function proceedUpdate() {
            var updateSql = `
                UPDATE board
                SET title = ?, content = ?
                WHERE board_id = ?
            `;
            db.query(updateSql, [title, content, board_id], (err2, result2) => {
                if (err2) throw err2;
                res.redirect(`/board/view/${type_id}/1`);
            });
        }
    },

    delete_process: (req, res) => {
        var { name, login, cls } = authIsOwner(req, res);
        var boardId = req.params.boardId;
        var typeId = req.params.typeId;
        var pNum = req.params.pNum;

        if (!login) {
            return res.status(403).send('<script>alert("로그인이 필요합니다."); history.back();</script>');
        }

        var sql = 'SELECT loginid FROM board WHERE board_id = ?';
        db.query(sql, [boardId], (err, result) => {
            if (err) throw err;

            if (result.length === 0) {
                return res.status(404).send('<script>alert("게시글이 존재하지 않습니다."); history.back();</script>');
            }

            var writerId = result[0].loginid;

            if (!(cls === 'MNG' || req.session.loginid === writerId)) {
                return res.status(403).send('<script>alert("삭제 권한이 없습니다."); history.back();</script>');
            }

            var delSql = 'DELETE FROM board WHERE board_id = ?';
            db.query(delSql, [boardId], (err2, result2) => {
                if (err2) throw err2;
                res.redirect(`/board/view/${typeId}/1`);
            });
        });
    },

    answer: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        const parentId = req.params.boardId;
        const pNum = parseInt(req.params.pNum);

        if (!login || cls !== 'MNG') {
            return res.status(403).send('<script>alert("관리자만 답변 작성이 가능합니다."); history.back();</script>');
        }

        const sql1 = 'SELECT * FROM boardtype;';
        const sql2 = `
            SELECT b.*, p.name
            FROM board b
            JOIN person p ON b.loginid = p.loginid
            WHERE b.board_id = ?;
        `;
        const sql3 = 'SELECT * FROM code;';

        db.query(sql1 + sql2 + sql3, [parentId], (err, results) => {
            if (err) throw err;

            const boardtypes = results[0];
            const parentBoard = results[1][0];
            const codes = results[2];

            const context = {
                who: name,
                login: login,
                cls: cls,
                body: 'boardAnswer.ejs',
                boardtypes: boardtypes,
                boards: parentBoard,
                codes: codes,
                pNum: pNum,
                reYN: 'Y',
                loginid: req.session.loginid
            };

            req.app.render('mainFrame', context, (err2, html) => {
                if (err2) throw err2;
                res.end(html);
            });
        });
    },

    answer_process: (req, res) => {
        const { name, login, cls } = authIsOwner(req, res);
        if (!login || cls !== 'MNG') {
            return res.status(403).send('<script>alert("관리자만 답변 작성이 가능합니다."); history.back();</script>');
        }

        const p_id = parseInt(sanitizeHtml(req.body.p_id));
        const type_id = parseInt(sanitizeHtml(req.body.type_id));
        const loginid = sanitizeHtml(req.body.loginid);
        const content = sanitizeHtml(req.body.content);
        const pNum = parseInt(req.body.pNum);

        const titleSql = 'SELECT title FROM board WHERE board_id = ?';
        db.query(titleSql, [p_id], (err1, result1) => {
            if (err1) throw err1;

            if (result1.length === 0) {
                return res.status(404).send('<script>alert("부모 글을 찾을 수 없습니다."); history.back();</script>');
            }

            const parentTitle = result1[0].title;

            const checkSql = 'SELECT COUNT(*) AS cnt FROM board WHERE p_id = ?';
            db.query(checkSql, [p_id], (err2, result2) => {
                if (err2) throw err2;

                if (result2[0].cnt > 0) {
                    return res.status(400).send('<script>alert("이미 답변이 작성된 글입니다."); history.back();</script>');
                }

                const now = new Date();
                const pad = n => n.toString().padStart(2, '0');
                const date = `${now.getFullYear()}.${pad(now.getMonth()+1)}.${pad(now.getDate())} : ${pad(now.getHours())}시 ${pad(now.getMinutes())}분 ${pad(now.getSeconds())}초`;

                const answerTitle = `[답변]: ${parentTitle}`;

                const insertSql = `
                    INSERT INTO board (type_id, loginid, title, date, content, p_id)
                    VALUES (?, ?, ?, ?, ?, ?)
                `;

                db.query(insertSql, [type_id, loginid, answerTitle, date, content, p_id], (err3) => {
                    if (err3) throw err3;
                    res.redirect(`/board/view/${type_id}/${pNum}`);
                });
            });
        });
    }
};
