const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');


const User = sequelize.define('User', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    role: {
        type: DataTypes.STRING,
        defaultValue: 'student',
        validate: {
            isIn: [['student', 'admin', 'teacher']]
        }
    },
    image: {
        type: DataTypes.BLOB('long'),
        allowNull: true
    },
    activationToken: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    activationTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    resetToken: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    resetTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: false // Utilizatorul este inactiv la inceput
    },
    authToken: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    
}, {
    timestamps: true, // Va folosi automat `createdAt` si `updatedAt`
});

module.exports = { User };
