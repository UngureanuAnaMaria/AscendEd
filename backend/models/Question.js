const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Test } = require('./Test');

const Question = sequelize.define('Question', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    text: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    type: {
        type: DataTypes.ENUM('single', 'multiple', 'truefalse', 'text'),
        allowNull: false
    },
    points: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
    },
    order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    allowPartialScoring: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    testId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Test,
            key: 'id'
        }
    }
}, {
    timestamps: true,
});

module.exports = { Question };