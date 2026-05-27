const { Sequelize, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { User } = require('./User');
const { Course } = require('./Course');
const { Lesson } = require('./Lesson');
const { Test } = require('./Test');
const { Answer } = require('./Answer');
const { Question } = require('./Question');
const { UserTest } = require('./UserTest');
const { UserAnswer } = require('./UserAnswer');
const { CourseReviews } = require('./CourseReviews');
const { LessonReviews } = require('./LessonReviews');
const { Announcement } = require('./Announcement');
const { LessonProgress } = require('./LessonProgress');
const { TeacherApplication } = require('./TeacherApplications');



User.hasMany(Course, { foreignKey: "owner", as: "teachingCourses" });
Course.belongsTo(User, { foreignKey: "owner", as: "teacher" });


const Enrollment = sequelize.define('Enrollment', {}, { timestamps: false });

User.belongsToMany(Course, { through: Enrollment, as: "enrolledCourses", foreignKey: "userId" });
Course.belongsToMany(User, { through: Enrollment, as: "students", foreignKey: "courseId" });

Enrollment.belongsTo(User, { foreignKey: 'userId' });
Enrollment.belongsTo(Course, { foreignKey: 'courseId' });

User.hasMany(Enrollment, { foreignKey: 'userId' });
Course.hasMany(Enrollment, { foreignKey: 'courseId' });


Lesson.belongsTo(Course, { foreignKey: "courseId", as: "course" });
Course.hasMany(Lesson, { foreignKey: "courseId", as: "lessons" });




Course.hasMany(Test, { foreignKey: 'courseId' });
Test.belongsTo(Course, { foreignKey: 'courseId' });

Test.hasMany(Question, { foreignKey: 'testId' });
Question.belongsTo(Test, { foreignKey: 'testId' });

Question.hasMany(Answer, { foreignKey: 'questionId' });
Answer.belongsTo(Question, { foreignKey: 'questionId' });




User.hasMany(UserTest, { foreignKey: 'userId' });
UserTest.belongsTo(User, { foreignKey: 'userId' });

Test.hasMany(UserTest, { foreignKey: 'testId' });
UserTest.belongsTo(Test, { foreignKey: 'testId' });

Question.hasMany(UserAnswer, { foreignKey: 'questionId' });
UserAnswer.belongsTo(Question, { foreignKey: 'questionId' });

UserTest.hasMany(UserAnswer, { foreignKey: 'userTestId' });
UserAnswer.belongsTo(UserTest, { foreignKey: 'userTestId' });




Course.hasMany(CourseReviews, { foreignKey: 'courseId' });
CourseReviews.belongsTo(Course, { foreignKey: 'courseId' });

Lesson.hasMany(LessonReviews, { foreignKey: 'lessonId' });
LessonReviews.belongsTo(Lesson, { foreignKey: 'lessonId' });

User.hasMany(CourseReviews, { foreignKey: 'userId' });
CourseReviews.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(LessonReviews, { foreignKey: 'userId' });
LessonReviews.belongsTo(User, { foreignKey: 'userId' });







Lesson.hasMany(LessonProgress, {
    foreignKey: 'lessonId',
    as: 'progresses'
});

LessonProgress.belongsTo(Lesson, {
    foreignKey: 'lessonId',
    as: 'lesson'
});

User.hasMany(LessonProgress, {
    foreignKey: 'userId',
    as: 'lessonProgresses'
});

LessonProgress.belongsTo(User, {
    foreignKey: 'userId',
    as: 'user'
});








Course.hasMany(Announcement, { foreignKey: 'courseId' });
Announcement.belongsTo(Course, { foreignKey: 'courseId' });

User.hasMany(Announcement, { foreignKey: 'userId' });
Announcement.belongsTo(User, { foreignKey: 'userId' });


User.hasOne(TeacherApplication, { foreignKey: 'userId' });
TeacherApplication.belongsTo(User, { foreignKey: 'userId' });


module.exports = { User, Course, Enrollment, Lesson, Test, Answer, Question, UserTest, UserAnswer, CourseReviews, 
    LessonReviews, Announcement, LessonProgress, TeacherApplication };
