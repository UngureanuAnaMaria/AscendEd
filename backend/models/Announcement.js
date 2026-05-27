const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Course } = require('./Course');
const { User } = require('./User');

const Announcement = sequelize.define('Announcement', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    content: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    courseId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Course,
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
    },
}, {
    timestamps: true,
});

module.exports = { Announcement };