const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TeacherApplication = sequelize.define('TeacherApplication', {
    id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    motivation: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    qualifications: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    subjects: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    cv: {
        type: DataTypes.BLOB('long'),
        allowNull: false
    },
    cvContentType: {
        type: DataTypes.STRING, // Stochează tipul MIME al fișierului (ex: 'application/pdf')
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending',
        allowNull: false
    }
}, {
    timestamps: true
});

module.exports = { TeacherApplication };