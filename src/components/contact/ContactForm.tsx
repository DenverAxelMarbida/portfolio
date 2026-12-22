import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { GmailGlyph } from '../icons/GmailGlyph';

const ENDPOINT = 'https://api.web3forms.com/submit';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldName = 'name' | 'email' | 'subject' | 'message';
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;
type Status = 'idle' | 'submitting' | 'success' | 'error' | 'config';

const EMPTY: Values = { name: '', email: '', subject: '', message: '' };
const ORDER: FieldName[] = ['name', 'email', 'subject', 'message'];

function validateField(field: FieldName, value: string): string | undefined {
  const text = value.trim();
  if (field === 'name' && !text) return 'Please enter your name.';
  if (field === 'email') {
    if (!text) return 'Please enter your email address.';
    if (!EMAIL_PATTERN.test(text)) return 'Please enter a valid email address.';
  }
  if (field === 'subject' && !text) return 'Please enter a subject.';
  if (field === 'message' && !text) return 'Please enter a message.';
  return undefined;
}

function validateAll(values: Values): Errors {
  const errors: Errors = {};
  for (const field of ORDER) {
    const message = validateField(field, values[field]);
    if (message) errors[field] = message;
  }
  return errors;
}

/**
 * Contact form delivered through Web3Forms. The access key is inlined at
 * build time from the gitignored `.env` (`VITE_WEB3FORMS_ACCESS_KEY`); a
 * build without it reports an honest configuration error and never attempts
 * a request. Plain `fetch`, no SDK. Success is `response.ok && json.success`.
 */
export function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const inFlight = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const fieldRefs = useRef<Partial<Record<FieldName, HTMLInputElement | HTMLTextAreaElement>>>({});

  const setField =
    (field: FieldName) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setValues((current) => ({ ...current, [field]: value }));
      // Re-validate only a field that is already showing an error.
      if (errors[field])
        setErrors((current) => ({ ...current, [field]: validateField(field, value) }));
    };

  const blurField = (field: FieldName) => () => {
    // Blur-after-touch: an untouched empty field stays quiet until submit.
    if (!values[field]) return;
    setErrors((current) => ({ ...current, [field]: validateField(field, values[field]) }));
  };

  // The submit button unmounts on success; hand focus to the confirmation so
  // keyboard and screen-reader users land on it instead of <body>.
  useEffect(() => {
    if (status === 'success') panel.current?.focus();
  }, [status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const nextErrors = validateAll(values);
    setErrors(nextErrors);
    const firstInvalid = ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    if (!accessKey) {
      setStatus('config');
      return;
    }

    inFlight.current = true;
    setStatus('submitting');
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `Portfolio: ${values.subject.trim()}`,
          from_name: values.name.trim(),
          email: values.email.trim(),
          message: `${values.subject.trim()}\n\n${values.message.trim()}`,
          botcheck: honeypot.current?.value ?? '',
        }),
      });
      const json: unknown = await response.json().catch(() => null);
      const succeeded =
        response.ok &&
        typeof json === 'object' &&
        json !== null &&
        (json as { success?: unknown }).success === true;
      if (succeeded) {
        setValues(EMPTY);
        setErrors({});
        setStatus('success');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    } finally {
      inFlight.current = false;
    }
  };

  if (status === 'success') {
    return (
      <div className="contact-panel" role="status" tabIndex={-1} ref={panel}>
        <svg className="contact-check" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" pathLength="1" />
          <path d="M15 27l8 8 15-17" pathLength="1" />
        </svg>
        <h3>Message sent</h3>
        <p>Thanks for reaching out. Your message is on its way, and I will reply soon.</p>
        <button type="button" className="button button-secondary" onClick={() => setStatus('idle')}>
          Send another message
        </button>
      </div>
    );
  }

  const submitting = status === 'submitting';
  const field = (
    name: FieldName,
    label: string,
    control: 'input' | 'textarea',
    type?: string,
    autoComplete?: string,
  ) => {
    const id = `contact-${name}`;
    const errorId = `${id}-error`;
    const common = {
      id,
      name,
      value: values[name],
      onChange: setField(name),
      onBlur: blurField(name),
      'aria-required': true as const,
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? errorId : undefined,
    };
    return (
      <div className="contact-field">
        <label htmlFor={id}>{label}</label>
        {control === 'textarea' ? (
          <textarea
            {...common}
            rows={6}
            ref={(node) => {
              if (node) fieldRefs.current[name] = node;
            }}
          />
        ) : (
          <input
            {...common}
            type={type}
            autoComplete={autoComplete}
            ref={(node) => {
              if (node) fieldRefs.current[name] = node;
            }}
          />
        )}
        {errors[name] ? (
          <p id={errorId} className="contact-field-error">
            {errors[name]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form
      className="contact-form"
      method="post"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <div className="contact-row">
        {field('name', 'Name', 'input', 'text', 'name')}
        {field('email', 'Email Address', 'input', 'email', 'email')}
      </div>
      {field('subject', 'Subject', 'input', 'text')}
      {field('message', 'Message', 'textarea')}
      {/* Web3Forms honeypot: hidden from people and assistive tech by CSS. */}
      <input
        ref={honeypot}
        type="text"
        name="botcheck"
        className="contact-botcheck"
        tabIndex={-1}
        autoComplete="off"
      />
      {status === 'error' ? (
        <p className="contact-form-message" role="alert">
          Something went wrong sending your message. Please try again, or email me directly.
        </p>
      ) : null}
      {status === 'config' ? (
        <p className="contact-form-message" role="alert">
          The contact form isn&apos;t configured yet. Please email me directly instead.
        </p>
      ) : null}
      <div className="contact-actions">
        <button
          type="submit"
          className="button button-primary"
          disabled={submitting}
          // Keep focus in the field on press so a blur-time error appearing
          // (and shifting the layout) cannot swallow this click.
          onMouseDown={(event) => event.preventDefault()}
          aria-busy={submitting}
        >
          {submitting ? <span className="contact-spinner" aria-hidden="true" /> : <GmailGlyph />}
          Send Message
        </button>
      </div>
    </form>
  );
}
