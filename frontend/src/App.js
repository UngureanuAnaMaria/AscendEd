import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/User/Login';
import Register from './pages/User/Register'
import SuccessRegister from './pages/User/SuccessRegister';
import ForgotPassword from './pages/User/ForgotPassword';
import Home from './pages/General/Home';
import Courses from './pages/Course/Courses';
import CreateCourse from './pages/Course/CreateCourse';
import ModifyCourse from './pages/Course/ModifyCourse';
import DeleteCourse from './pages/Course/DeleteCourse';
import Course from './pages/Course/Course';
import CreateLesson from './pages/Lesson/CreateLesson';
import DeleteLesson from './pages/Lesson/DeleteLesson';
import ModifyLesson from './pages/Lesson/ModifyLesson';
import Lesson from './pages/Lesson/Lesson';
import Meeting from './Test';
import CreateTest from './pages/Test/CreateTest';
import TakeTest from './pages/Test/TakeTest';
import TestGrader from './pages/Test/TestGrader';
import TestResultsDashboard from './pages/Test/TestResultsDashboard';
import ModifyTest from './pages/Test/ModifyTest';
import ResetCode from './pages/User/ResetCode';
import ResetPassword from './pages/User/ResetPassword';
import DeleteTest from './pages/Test/DeleteTest';
import TestDetails from './pages/Test/TestDetails';
import ErrorRegister from './pages/User/ErrorRegister';
import UserDashboard from './pages/Dashboard/UserDashboard'; 
import TestStatistics from './pages/Dashboard/Student';
import ContactPage from './pages/General/ContactUs';
import ApplyAsTeacher from './pages/General/ApplyAsTeacher';
import TeacherContactPage from './pages/General/TeacherContactPage';
import UserManagement from './pages/User/UserManagement';
import AboutUs from './pages/General/AboutUs';
import TeacherApplicationDetail from './pages/User/TeacherApplicationDetail';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Navigate to="/home" />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/success-register" element={<SuccessRegister />} />
                <Route path="/error-register" element={<ErrorRegister />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/home" element={<Home />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/create-course" element={<CreateCourse />} />
                <Route path="/modify-course/:id" element={<ModifyCourse />} />
                <Route path="/delete-course/:id" element={<DeleteCourse />} />
                <Route path="/course/:id" element={<Course />} />
                <Route path="/create-lesson/:courseId" element={<CreateLesson />} />
                <Route path="/delete-lesson/:id" element ={<DeleteLesson/>}/>
                <Route path="/modify-lesson/:id" element={<ModifyLesson />} />
                <Route path="/lesson/:id" element={<Lesson />} />
                <Route path="/test" element={<Meeting />} />
                <Route path="/create-test/:courseId" element={<CreateTest />} />
                <Route path="/take-test/:testId" element={<TakeTest />} />
                <Route path="/test-grader/:userTestId" element={<TestGrader />} />
                <Route path="/test-results-dashboard/:testId" element={<TestResultsDashboard />} />
                <Route path="/modify-test/:testId" element={<ModifyTest />} />
                <Route path="/test-results-dashboard/:testId" element={<TestResultsDashboard />} />
                <Route path="/reset-code" element={<ResetCode />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/delete-test/:id" element={<DeleteTest />} />
                <Route path="/test-details/:userTestId" element={<TestDetails />} />
                <Route path="/dashboard" element={<UserDashboard />} />
                <Route path="/stud" element={<TestStatistics />} />
                <Route path="/contact-us" element={<ContactPage />} />
                <Route path="/apply-as-teacher" element={<ApplyAsTeacher />} />
                <Route path="/teacher-contact" element={<TeacherContactPage />} />
                <Route path="/manage-users" element={<UserManagement />} />
                <Route path="/about-us" element={<AboutUs />} />
                <Route path="/teacher-application/:userId" element={<TeacherApplicationDetail />} />

                {/* Redirect to home if no route matches */}
            </Routes>
        </Router>
    );
}

export default App;
