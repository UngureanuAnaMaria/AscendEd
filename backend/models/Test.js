const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { User } = require('./User');
const { Course } = require('./Course');

const Test = sequelize.define('Test', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    duration: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 50,
    },
    isPublished: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    totalPoints: {
        type: DataTypes.VIRTUAL, // nu se stoceaza in db, se calc din q !!!!!!!!!!!!!!!!
        get() {
            if (!this.Questions) return 0;
            return this.Questions.reduce((sum, q) => sum + q.points, 0);
        }
    },
    courseId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Course,
            key: 'id'
        }
    },
    createdBy: {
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

module.exports = { Test };