import React from "react";
import "../../styles/CourseWelcomeSection.css";

const courses = [
  {
    id: 1,
    title: "AWS Certified Solutions Architect",
    image: "https://source.unsplash.com/400x250/?online,learning",
    author: "Lina",
    progress: 5,
    total: 7,
    avatar: "https://i.pravatar.cc/40?img=1"
  },
  {
    id: 2,
    title: "React Frontend Bootcamp",
    image: "https://source.unsplash.com/400x250/?coding,frontend",
    author: "Lina",
    progress: 5,
    total: 7,
    avatar: "https://i.pravatar.cc/40?img=2"
  },
  {
    id: 3,
    title: "Python for Data Science",
    image: "https://source.unsplash.com/400x250/?data,python",
    author: "Lina",
    progress: 5,
    total: 7,
    avatar: "https://i.pravatar.cc/40?img=3"
  }
];

const CourseWelcomeSection = () => {
  return (
    <section className="course-welcome-section">
      <div className="section-header">
        <h2>Welcome back, ready for your next lesson?</h2>
        <a href="/" className="view-history">View history</a>
      </div>

      <div className="course-cards">
        {courses.map((course) => (
          <div className="course-card" key={course.id}>
            <img src={course.image} alt={course.title} className="course-img" />
            <div className="course-details">
              <h3 className="course-title">{course.title}</h3>
              <div className="author-info">
                <img src={course.avatar} alt={course.author} className="author-avatar" />
                <span className="author-name">{course.author}</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${(course.progress / course.total) * 100}%` }}
                />
              </div>
              <div className="lesson-info">Lesson {course.progress} of {course.total}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CourseWelcomeSection;
