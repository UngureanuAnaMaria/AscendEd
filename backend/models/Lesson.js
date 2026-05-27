const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lesson = sequelize.define('Lesson', {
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
        type: DataTypes.TEXT,
        allowNull: true
    },
    courseId: {
        type: DataTypes.UUID,
        allowNull: false
    },
    video: {
        type: DataTypes.BLOB('long'),
        allowNull: true,
        defaultValue: null
    },
    pdf: {
        type: DataTypes.BLOB('long'),
        allowNull: true,
        defaultValue: null
    }
}, {
    timestamps: true,
});

module.exports = { Lesson };