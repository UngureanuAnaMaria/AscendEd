require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const userRoutes = require('./routes/userRoutes');
const courseRoutes = require('./routes/courseRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const testRoutes = require('./routes/testRoutes');
const userTestRoutes = require('./routes/userTestRoutes');
const lessonReviewsRoutes = require('./routes/lessonReviewsRoutes');
const lessonProgressRoutes = require('./routes/lessonProgressRoutes');
const courseReviewsRoutes = require('./routes/courseReviewsRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const teacherApplicationRoutes = require('./routes/teacherApplicationRoutes');
const createDatabase = require('./config/createDatabase');
const sequelize = require('./config/database');
const { createRootAdmin } = require('./controllers/userController');
require('./models/Course');
require('./models/User');
require('./models/Lesson');
require('./models/Test');
require('./models/Question');
require('./models/Answer');
require('./models/UserTest');
require('./models/UserAnswer');
require('./models/CourseReviews');
require('./models/LessonReviews');
require('./models/LessonProgress');
require('./models/Announcement');
require('./models/associations');
require('./models/TeacherApplications');

const { cleanupInactiveTests } = require('./controllers/testController');
setInterval(cleanupInactiveTests, 1 * 60 * 1000);

// Initializeaza aplicatia Express
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); ///form-data
// const server = http.createServer(app);
// const io = new Server(server);

app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/user-tests', userTestRoutes);
app.use('/api/lesson-reviews', lessonReviewsRoutes);
app.use('/api/lesson-progress', lessonProgressRoutes);
app.use('/api/course-reviews', courseReviewsRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/teacher-applications', teacherApplicationRoutes);

(async () => {
    try {
        await createDatabase();
        await sequelize.authenticate();
        console.log('Database connection established successfully.');
        await sequelize.sync({ alter: true });
        console.log('Database synchronized');

        await createRootAdmin();
        console.log('RootAdmin checked/created successfully.');

    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
})();

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});