import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPizzaSlice, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

// A small chef who did not get the order. Drawn inline so it inherits the
// theme's ink and surface colours; the only motion is a slow bob and a single
// tear, both switched off under prefers-reduced-motion (see App.css).
function SadChef() {
  return (
    <svg
      className="not-found-chef"
      viewBox="0 0 56 56"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <g className="chef-bob">
        <g className="chef-hat">
          <circle cx="21" cy="12" r="7" />
          <circle cx="35" cy="12" r="7" />
          <circle cx="28" cy="8" r="7.5" />
          <rect x="15" y="14" width="26" height="7" rx="2.5" />
        </g>
        <circle className="chef-face" cx="28" cy="33" r="12" />
        <path className="chef-brow" d="M21 29.4 L26 27.4" />
        <path className="chef-brow" d="M35 29.4 L30 27.4" />
        <circle className="chef-ink" cx="24" cy="32.2" r="1.7" />
        <circle className="chef-ink" cx="32" cy="32.2" r="1.7" />
        <path className="chef-mouth" d="M23.5 39 Q28 33.6 32.5 39" />
        <ellipse className="chef-tear" cx="23.6" cy="35.4" rx="1.7" ry="2.4" />
      </g>
    </svg>
  );
}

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
      <div className="auth-card empty-cart not-found-card">
        <div className="not-found-mark">
          <span className="auth-prompt-icon not-found-pizza" aria-hidden="true">
            <FontAwesomeIcon icon={faPizzaSlice} />
          </span>
          <span className="not-found-code" dir="ltr">
            404
          </span>
          <SadChef />
        </div>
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
