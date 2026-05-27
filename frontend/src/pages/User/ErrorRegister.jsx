import React from 'react';
import { useLocation } from 'react-router-dom';
import '../../styles/SuccessRegister.css';
import { motion } from 'framer-motion'; 

const ErrorRegister = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const errorMessage = params.get('message') || 'Account activation failed';

  return (
    <div className="error-container">
      <h1 className="error-message-register">Activation Error</h1>
      <p className="error-text">{errorMessage}</p>
      <motion.button 
        className="retry-button"
        onClick={() => window.location.href = '/register'}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
      >
        Go Back to Registration
      </motion.button>
    </div>
  );
};

export default ErrorRegister;