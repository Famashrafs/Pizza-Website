import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faFacebookF,
  faInstagram,
  faXTwitter,
} from '@fortawesome/free-brands-svg-icons';
import {
  faPhone,
  faEnvelope,
  faClock,
  faLocationDot,
} from '@fortawesome/free-solid-svg-icons';
import { RESTAURANT_SETTINGS } from '../config/restaurant';
import { isolateDirection } from '../i18n/format';
import { BrandMark, BrandName } from './RestaurantBrand';
import { useTranslation } from 'react-i18next';

const EXPLORE_LINKS = [
  { to: '/', key: 'home', end: true },
  { to: '/menu', key: 'menu' },
  { to: '/offers', key: 'offers' },
  { to: '/about', key: 'about' },
  { to: '/contact', key: 'contact' },
];

const CUSTOMER_LINKS = [
  { to: '/cart', key: 'yourCart' },
  { to: '/orders', key: 'trackOrder' },
  { to: '/account/favorites', key: 'favorites' },
  { to: '/account/addresses', key: 'savedAddresses' },
];

const SOCIAL_LINKS = [
  {
    icon: faFacebookF,
    label: 'Facebook',
    href: RESTAURANT_SETTINGS.social.facebook,
  },
  {
    icon: faInstagram,
    label: 'Instagram',
    href: RESTAURANT_SETTINGS.social.instagram,
  },
  {
    icon: faXTwitter,
    label: 'X (Twitter)',
    href: RESTAURANT_SETTINGS.social.x,
  },
].filter((social) => Boolean(social.href));

function Footer() {
  const year = new Date().getFullYear();
  const { t } = useTranslation();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-inner">
          <div className="site-footer-brand">
            <Link to="/" className="site-logo" aria-label={t('nav.aria.pizzaHome')}>
              <BrandMark />
              <span>
                <BrandName />
              </span>
            </Link>
            <p>
              {t('common.app.tagline')}. {t('nav.footer.tagline')}
            </p>
            <div className="footer-social">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                >
                  <FontAwesomeIcon icon={social.icon} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4>{t('nav.footer.explore')}</h4>
            <ul>
              {EXPLORE_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end={Boolean(link.end)}>
                    {t(`nav.links.${link.key}`)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>{t('nav.footer.customer')}</h4>
            <ul>
              {CUSTOMER_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to}>{t(`nav.links.${link.key}`)}</NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>{t('nav.footer.getInTouch')}</h4>
            <ul className="footer-contact">
              <li>
                <FontAwesomeIcon icon={faLocationDot} />
                <span>{isolateDirection(RESTAURANT_SETTINGS.pickup.address)}</span>
              </li>
              <li>
                <FontAwesomeIcon icon={faPhone} />
                <a href={`tel:${RESTAURANT_SETTINGS.phone.replace(/[^+\d]/g, '')}`}>
                  {isolateDirection(RESTAURANT_SETTINGS.phone)}
                </a>
              </li>
              <li>
                <FontAwesomeIcon icon={faEnvelope} />
                <a href={`mailto:${RESTAURANT_SETTINGS.email}`}>
                  {RESTAURANT_SETTINGS.email}
                </a>
              </li>
              <li>
                <FontAwesomeIcon icon={faClock} />
                <span>{isolateDirection(RESTAURANT_SETTINGS.pickup.hours)}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span>
            {t('nav.footer.rightsReserved', {
              year,
              name: RESTAURANT_SETTINGS.name,
            })}
          </span>
          <span>{t('nav.footer.freshFromOven')}</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;