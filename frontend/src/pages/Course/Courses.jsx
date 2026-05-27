import React, { useState } from "react";
import Footer from "../General/Footer";
import Header from "../General/Header";
import '../../styles/Courses.css';
import NewestCourses from "../Course/NewestCourses";
import PopularCourses from "../Course/PopularCourses";
import CategoryCourses from "../Course/CategoryCourses";
import SearchSection from "../Course/SearchSection";

const Courses = () => {
    const [selectedType, setSelectedType] = useState("Programming");

    return (
        <div className="courses-container">
            <Header />

            <SearchSection onSearchResults={(results) => {
            }} />

            <div className="courses-section">
                <PopularCourses />
            </div>

            <CategoryCourses selectedType={selectedType} onTypeChange={setSelectedType} />

            <div className="courses-section">
                <NewestCourses />
            </div>

            <Footer />
        </div>
    );
};

export default Courses;