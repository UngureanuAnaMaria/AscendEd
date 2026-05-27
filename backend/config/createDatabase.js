require('dotenv').config();
const { Sequelize } = require('sequelize');

// Conectare la db `postgres` (db implicita)
const sequelize = new Sequelize('postgres', process.env.PG_USER, process.env.PG_PASSWORD, {
    host: process.env.PG_HOST,
    dialect: 'postgres',
});

async function createDatabase() {
    try {
        const [results, metadata] = await sequelize.query(`
            SELECT 1 FROM pg_database WHERE datname = '${process.env.PG_DATABASE}' LIMIT 1;
        `);

        if (results.length === 0) {
            await sequelize.query(`CREATE DATABASE ${process.env.PG_DATABASE};`);
            console.log(`Database ${process.env.PG_DATABASE} created successfully.`);
        } else {
            console.log(`Database ${process.env.PG_DATABASE} already exists.`);
        }

        // Conectare db `eLearning`
        const eLearningSequelize = new Sequelize(process.env.PG_DATABASE, process.env.PG_USER, process.env.PG_PASSWORD, {
            host: process.env.PG_HOST,
            dialect: 'postgres',
        });

        // Autentificare conexiune
        await eLearningSequelize.authenticate();
        console.log(`Successfully connected to the ${process.env.PG_DATABASE} database.`);
        
        // Sincronizare tabele
        await eLearningSequelize.sync({ alter: true });
        console.log('All models were synchronized successfully.');

    } catch (err) {
        console.error('Error creating or connecting to database:', err.message);
    } finally {
        await sequelize.close();  // Inchide conexiune
    }
}

module.exports = createDatabase;
