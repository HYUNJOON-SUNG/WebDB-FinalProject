// 202135978 성현준

const express = require('express');
const session = require('express-session');
const MySqlStore = require('express-mysql-session')(session);
const bodyParser = require('body-parser');

const app = express();

const options = {
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'webdb2025'
};

const sessionStore = new MySqlStore(options);

app.use(session({
    secret: 'keyboard cat',
    resave: false,
    saveUninitialized: true,
    store: sessionStore
}));

app.set('views', __dirname + '/views');
app.set('view engine', 'ejs');

app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static('public'));

const rootRouter = require('./router/rootRouter');
const authRouter = require('./router/authRouter');
const codeRouter = require('./router/codeRouter');
const productRouter = require('./router/productRouter');
const personRouter = require('./router/personRouter');
const boardRouter = require('./router/boardRouter');
const purchaseRouter = require('./router/purchaseRouter');
const tableRouter = require('./router/tableRouter');

app.use('/', rootRouter);
app.use('/auth', authRouter);
app.use('/code', codeRouter);
app.use('/product', productRouter);
app.use('/person', personRouter);
app.use('/board', boardRouter);
app.use('/purchase', purchaseRouter);
app.use('/table', tableRouter);

app.get('/favicon.ico', (req, res) => res.writeHead(404));

app.listen(3000, () => console.log('Example app listening on port 3000'));
