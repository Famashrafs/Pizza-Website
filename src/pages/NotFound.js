import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPizzaSlice, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

// A small chef who did not get the order: a whole figure, line art in the
// site's ink, standing there looking defeated. Drawn inline so it follows the
// theme; the only motion is a slow slump-bob and a single tear, both switched
// off under prefers-reduced-motion (see App.css).
function SadChef() {
  return (
    <svg
      className="not-found-chef"
      viewBox="0 0 56 64"
      role="img"
      aria-hidden="true"
      focusable="false"
    >
      <g className="chef-bob">
        {/* hat */}
        <g className="chef-cloth">
          <circle cx="21" cy="11" r="6" />
          <circle cx="35" cy="11" r="6" />
          <circle cx="28" cy="8" r="6.5" />
          <rect x="16" y="13" width="24" height="6.5" rx="2" />
        </g>

        {/* face */}
        <circle className="chef-skin" cx="28" cy="26" r="7.5" />
        <path className="chef-line chef-brow" d="M22.6 22.4 L25.4 21.3" />
        <path className="chef-line chef-brow" d="M33.4 22.4 L30.6 21.3" />
        <circle className="chef-ink" cx="25" cy="25.4" r="1.25" />
        <circle className="chef-ink" cx="31" cy="25.4" r="1.25" />
        <path className="chef-line chef-mouth" d="M25.4 30.4 Q28 27.9 30.6 30.4" />
        <ellipse className="chef-tear" cx="25.4" cy="28.4" rx="1.1" ry="1.6" />

        {/* jacket, collar, apron */}
        <path className="chef-cloth" d="M19.5 35.5 Q28 33.4 36.5 35.5 L37.5 52 Q28 55 18.5 52 Z" />
        <path className="chef-line" d="M25 34.2 L28 37.4 L31 34.2" />
        <path className="chef-cloth chef-apron" d="M23 38.6 L33 38.6 L33.6 52.4 Q28 54 22.4 52.4 Z" />
        <path className="chef-line" d="M23 38.6 L19.9 36.6" />
        <path className="chef-line" d="M33 38.6 L36.1 36.6" />

        {/* arms hanging, hands at the sides */}
        <path className="chef-line" d="M19.5 36 Q15.6 41 15.9 46.4" />
        <path className="chef-line" d="M36.5 36 Q40.4 41 40.1 46.4" />
        <circle className="chef-skin" cx="15.9" cy="47.6" r="2.1" />
        <circle className="chef-skin" cx="40.1" cy="47.6" r="2.1" />

        {/* legs and shoes */}
        <path className="chef-line chef-leg" d="M24 52.6 L24 58.4" />
        <path className="chef-line chef-leg" d="M32 52.6 L32 58.4" />
        <path className="chef-cloth" d="M20.6 58.4 h5.4 a1.6 1.6 0 0 1 0 3.2 h-5.4 a1.6 1.6 0 0 1 0 -3.2 Z" />
        <path className="chef-cloth" d="M30 58.4 h5.4 a1.6 1.6 0 0 1 0 3.2 h-5.4 a1.6 1.6 0 0 1 0 -3.2 Z" />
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
