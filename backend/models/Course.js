const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { User } = require('./User');

const Course = sequelize.define('Course', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    description: {
        type: DataTypes.TEXT, // text nelimitat
        allowNull: true
    },
    type: {
        type: DataTypes.STRING,
        allowNull: true
    },
    owner: {
        type: DataTypes.UUID,
        allowNull: false
    },
    image: {
        type: DataTypes.BLOB('long'),
        allowNull: true
    }
}, {
    timestamps: true,
});

module.exports = { Course };
