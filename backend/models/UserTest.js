const { Sequelize, DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const { Test } = require("./Test");
const { User } = require("./User");

const UserTest = sequelize.define('UserTest', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    score: {
        type: DataTypes.FLOAT,
        allowNull: false,
        defaultValue: 0
    },
    timeLeft: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    completedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('in_progress', 'completed', 'graded'),
        defaultValue: 'in_progress'
    },
    feedback: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    percentage: {
        type: DataTypes.VIRTUAL,
        get() {
            if (!this.Test) return 0;
            return Math.round((this.score / this.Test.totalPoints) * 100);
        }
    },
    testId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: Test,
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
    timestamps: true
});

module.exports = { UserTest };