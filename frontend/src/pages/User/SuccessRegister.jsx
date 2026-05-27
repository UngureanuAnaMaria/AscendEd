import React from 'react';
import '../../styles/SuccessRegister.css';

const SuccessRegister = () => {
  return (
    <div className="success-container">
      <h1 className="success-message-register">Account Created Successfully!</h1>
      <p className="success-text">Thank you for verifying your email. Your account is now active.</p>
    </div>
  );
};

export default SuccessRegister;
