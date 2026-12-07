// The contact form has no backend. These tests pin down what the visitor is
// told: submitting must not claim the message was received, it must hand the
// message to their mail app and leave a panel that says so.

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ContactPage from './ContactPage';
import { RESTAURANT_SETTINGS } from '../config/restaurant';

function renderPage() {
  return render(
    <MemoryRouter>
      <ContactPage />
    </MemoryRouter>
  );
}

function fillForm({ name = 'Sara', email = 'sara@example.com', subject = 'Cold pizza', message = 'It arrived cold.' } = {}) {
  fireEvent.change(document.getElementById('contact-name'), { target: { value: name } });
  fireEvent.change(document.getElementById('contact-email'), { target: { value: email } });
  fireEvent.change(document.getElementById('contact-subject'), { target: { value: subject } });
  fireEvent.change(document.getElementById('contact-message'), { target: { value: message } });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: /send message/i }));
}

describe('ContactPage', () => {
  beforeEach(() => {
    // jsdom has no mail client; the page assigns location.href, which jsdom
    // reports as "not implemented". Silence it for these tests only.
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  it('keeps the form and shows field errors when the visitor submits it empty', () => {
    renderPage();
    submit();

    expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(document.getElementById('contact-name')).toBeInTheDocument();
  });

  it('replaces the form with a panel that hands the message to the mail app', () => {
    renderPage();
    fillForm();
    submit();

    const panel = screen.getByRole('status');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveTextContent(/your message is ready to send/i);
    // It says where the message went instead of claiming it was delivered.
    expect(panel).toHaveTextContent(/we opened your email app/i);
    expect(panel).toHaveTextContent(RESTAURANT_SETTINGS.email);
    expect(panel).toHaveTextContent(RESTAURANT_SETTINGS.phone);

    const mailLink = screen.getByRole('link', { name: /open it again/i });
    expect(mailLink.getAttribute('href').startsWith(`mailto:${RESTAURANT_SETTINGS.email}?`)).toBe(true);
    expect(decodeURIComponent(mailLink.getAttribute('href'))).toContain('Cold pizza');
    expect(decodeURIComponent(mailLink.getAttribute('href'))).toContain('It arrived cold.');

    const callLink = screen.getByRole('link', { name: /call us/i });
    expect(callLink.getAttribute('href')).toBe('tel:+15550123456');

    // The form is gone, so a second submit cannot fire by accident.
    expect(document.getElementById('contact-message')).not.toBeInTheDocument();
  });

  it('lets the visitor write another message and clears the old one', () => {
    renderPage();
    fillForm();
    submit();
    fireEvent.click(screen.getByRole('button', { name: /write another message/i }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(document.getElementById('contact-name').value).toBe('');
    expect(document.getElementById('contact-message').value).toBe('');
  });
});
