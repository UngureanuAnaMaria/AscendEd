const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Lesson } = require('./Lesson');
const { User } = require('./User');

const LessonProgress = sequelize.define('LessonProgress', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    completed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false
    },
    lessonId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Lesson,
            key: 'id'
        }
    },
    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: User,
            key: 'id'
        }
    }
}, {
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['lessonId', 'userId']
        }
    ]
});

module.exports = { LessonProgress };