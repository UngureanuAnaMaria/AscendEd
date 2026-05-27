const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Question } = require('./Question');

const Answer = sequelize.define('Answer', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    text: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    isCorrect: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    questionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Question,
            key: 'id'
        }
    }
}, {
    timestamps: true,
});


module.exports = { Answer };