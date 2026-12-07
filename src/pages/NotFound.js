import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
// Served from public/ rather than bundled: the illustration is 1x/2x/3x of the
// same drawing, so bundling it would put the pixels in the main JS for every
// visitor instead of only for the ones who land here.
const CHEF_BASE = `${process.env.PUBLIC_URL}/images/notfound-chef`;

// The sad chef on the 404 page: a shaded cartoon illustration, served as a PNG
// at 1x/2x/3x so it stays sharp on any screen without shipping one huge file.
// Decorative, so it carries no alt text and is hidden from screen readers; the
// heading and the text carry the message.
function NotFoundChef() {
  return (
    <img
      className="not-found-chef"
      src={`${CHEF_BASE}.png`}
      srcSet={`${CHEF_BASE}.png 1x, ${CHEF_BASE}@2x.png 2x, ${CHEF_BASE}@3x.png 3x`}
      width="189"
      height="340"
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding="async"
    />
  );
}

// Catch-all route. Before this existed an unknown URL rendered the header and
// footer around nothing at all, with no message and no way back.
function NotFound() {
  const { t } = useTranslation();
  const location = useLocation();

  return (
    <div className="auth-page">
      <div className="landing-page landing-page--compact">
        <h1 className="landing-title">{t('common.notFoundPage.title')}</h1>
      </div>

      <section className="not-found-hero">
        <NotFoundChef />
        <p className="not-found-code" dir="ltr">
          404
        </p>
        <h2 className="not-found-heading">{t('common.notFoundPage.heading')}</h2>
        <p className="not-found-text">{t('common.notFoundPage.text')}</p>
        <p className="not-found-path">
          <code dir="ltr">{location.pathname}</code>
        </p>
        <div className="not-found-actions">
          <Link to="/menu" className="contact-btn">
            {t('common.notFoundPage.browseMenu')}
          </Link>
          <Link to="/" className="menu-btn">
            <FontAwesomeIcon icon={faArrowLeft} /> {t('common.notFoundPage.home')}
          </Link>
        </div>
      </section>
    </div>
  );
}

export default NotFound;
