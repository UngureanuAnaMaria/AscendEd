const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Lesson } = require('./Lesson');
const { User } = require('./User');

const LessonReviews = sequelize.define('LessonReviews', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1,
            max: 5
        }
    },
    comment: {
        type: DataTypes.TEXT,
        allowNull: true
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
});

module.exports = { LessonReviews };