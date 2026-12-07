import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPizzaSlice, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

// Catch-all route. Before this existed an unknown URL rendered the header and
// footer around nothing at all, with no message and no way back.
function NotFound() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <div className="auth-page">
      <div className="landing-page">
        <h1 className="landing-title">{t('common.notFoundPage.title')}</h1>
      </div>
      <div className="auth-card empty-cart">
        <span className="auth-prompt-icon" aria-hidden="true">
          <FontAwesomeIcon icon={faPizzaSlice} />
        </span>
        <h2>{t('common.notFoundPage.heading')}</h2>
        <p className="auth-subtitle">{t('common.notFoundPage.text')}</p>
        <p className="auth-subtitle">
          <code dir="ltr">{location.pathname}</code>
        </p>
        <Link to="/menu" className="contact-btn empty-cart-btn">
          {t('common.notFoundPage.browseMenu')}
        </Link>
        <Link to="/" className="menu-btn">
          <FontAwesomeIcon icon={faArrowLeft} /> {t('common.notFoundPage.home')}
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
