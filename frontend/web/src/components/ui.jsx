import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { navigate } from '../router.js';

export function Link({ to, onClick, ...props }) {
  function handle(event) {
    onClick?.(event);
    // Leave "open in a new tab" to the browser
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={to} onClick={handle} {...props} />;
}

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29V14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><path d="M16 17C8 17 4 12 4 5c8 0 12 5 12 12Z" fill="var(--tag)" /><path d="M16 22c0-7 4-10 12-10 0 7-4 10-12 10Z" fill="currentColor" /></svg>
      Planty
    </Link>
  );
}

export function PageHead({ title, back, children, note }) {
  useEffect(() => { document.title = `${title} | Planty`; }, [title]);
  return (
    <header className="page-head">
      {back && <Link to={back.to} className="back"><ChevronLeft aria-hidden="true" />{back.label}</Link>}
      <div className="page-head-row">
        <h1>{title}</h1>
        {children && <div className="actions">{children}</div>}
      </div>
      {note && <p className="muted">{note}</p>}
    </header>
  );
}

export const ErrorNote = ({ children }) => (children ? <p className="error-note" role="alert">{children}</p> : null);

/** Shows a loading line or an error with a way to try again, and the page once there is data. */
export function Loaded({ state, children }) {
  if (state.loading) return <p className="loading" role="status">Loading</p>;
  if (!state.data) {
    return (
      <div className="empty">
        <p>{state.error.message}</p>
        {state.error.status !== 404 && <button className="button" onClick={state.reload}>Try again</button>}
      </div>
    );
  }
  return <>{state.error && <ErrorNote>{state.error.message}</ErrorNote>}{children(state.data)}</>;
}

export function Empty({ title, children, action }) {
  return <div className="empty"><h2>{title}</h2><p>{children}</p>{action}</div>;
}

export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

/** Closes with the button or Escape, not by tapping next to it, so nobody loses what they typed. */
export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}>
      <div className="dialog-head">
        <h2>{title}</h2>
        <button type="button" className="icon-button" onClick={() => ref.current.close()} aria-label="Close"><X aria-hidden="true" /></button>
      </div>
      {children}
    </dialog>
  );
}

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null);
  const timer = useRef();
  const show = useCallback((text) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-area" role="status">{message && <p className="toast">{message}</p>}</div>
    </ToastContext.Provider>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>
  );
}
