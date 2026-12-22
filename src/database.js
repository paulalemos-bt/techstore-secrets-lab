const config = require("./config");
const dbConfig = cofig.getDatabaseConfig();


const connection = {
    host: dbConfig.host,
    port: dbConfig.port,
    database: dbConfig.database,
    username: dbConfig.username,
    password: dbConfig.password
};

function connect() {
    console.log(
        `conectando ao banco $(connection.database) como $(connection.username)...`
    );

    return connection;

}

module.exports = {
    connect
};

