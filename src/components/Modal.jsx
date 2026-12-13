import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let activeModalCount = 0;
let prevRootAriaHidden = null;
let prevRootInert = false;

const isElementVisible = (el) => {
  if (!el || el.offsetParent === null) {
    const style = window.getComputedStyle(el);
    if (style.position !== 'fixed' && style.display === 'none') return false;
  }
  return !el.hasAttribute('hidden') && window.getComputedStyle(el).visibility !== 'hidden';
};

export const Modal = ({
  isOpen = true,
  onClose,
  children,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  role = 'dialog',
  contentClassName = '',
  contentStyle,
  closeOnBackdropClick = true,
}) => {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rootEl = document.getElementById('root');
    const managesRoot =
      rootEl && dialogRef.current && !rootEl.contains(dialogRef.current);

    if (managesRoot) {
      if (activeModalCount === 0) {
        prevRootAriaHidden = rootEl.getAttribute('aria-hidden');
        prevRootInert = Boolean(rootEl.inert);
        rootEl.setAttribute('aria-hidden', 'true');
        rootEl.inert = true;
      }
      activeModalCount += 1;
    }

    const focusFirstElement = () => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        isElementVisible
      );
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        dialog.focus();
      }
    };

    const rafId = window.requestAnimationFrame(focusFirstElement);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
          isElementVisible
        );

        if (focusables.length === 0) {
          e.preventDefault();
          dialog.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!dialog.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }

        if (e.shiftKey) {
          if (active === first || active === dialog) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;

      if (managesRoot) {
        activeModalCount = Math.max(0, activeModalCount - 1);
        if (activeModalCount === 0) {
          if (prevRootAriaHidden === null) {
            rootEl.removeAttribute('aria-hidden');
          } else {
            rootEl.setAttribute('aria-hidden', prevRootAriaHidden);
          }
          rootEl.inert = prevRootInert;
        }
      }

      const prevEl = previousFocusRef.current;
      if (prevEl && prevEl.isConnected && typeof prevEl.focus === 'function') {
        prevEl.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const modalNode = (
    <div
      className="modal-overlay"
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (
          closeOnBackdropClick &&
          backdropMouseDownRef.current &&
          e.target === e.currentTarget
        ) {
          onCloseRef.current?.();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        ref={dialogRef}
        className={`modal-content ${contentClassName}`.trim()}
        style={contentStyle}
        role={role}
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};

export default Modal;
