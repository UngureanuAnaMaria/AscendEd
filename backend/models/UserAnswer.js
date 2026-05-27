const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { UserTest } = require('./UserTest');
const { Question } = require('./Question');

const UserAnswer = sequelize.define('UserAnswer', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    textAnswer: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            isString(value) {
                if (value !== null && typeof value !== 'string') {
                    throw new Error('textAnswer must be a string');
                }
            }
        }
    },
    selectedAnswers: {
        type: DataTypes.TEXT,
        allowNull: true,
        get() {
            const rawValue = this.getDataValue('selectedAnswers');
            return rawValue ? JSON.parse(rawValue) : null;
        },
        set(value) {
            this.setDataValue('selectedAnswers', value ? JSON.stringify(value) : null);
        }
    },
    isCorrect: {
        type: DataTypes.BOOLEAN,
        allowNull: true
    },
    pointsAwarded: {
        type: DataTypes.FLOAT,
        allowNull: true
    },
    teacherComment: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    questionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Question,
            key: 'id'
        }
    },
    userTestId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: UserTest,
            key: 'id'
        }
    }
}, {
    timestamps: true
});

module.exports = { UserAnswer };