import { useEffect, useRef } from 'react';

export function ConfirmFinishModal({
  isOpen,
  totalCount,
  pickedCount,
  onCancel,
  onConfirm,
}) {
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onCancel();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) {
    return null;
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onCancel();
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={handleBackdropClick}
      role="presentation"
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-finish-title"
        aria-describedby="confirm-finish-desc"
      >
        <div className="modal-card__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M9 12.75L11.25 15L15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h2 id="confirm-finish-title" className="modal-card__title">
          Finalizar compra
        </h2>

        <p id="confirm-finish-desc" className="modal-card__description">
          Deseja realmente finalizar a compra e limpar toda a lista?
        </p>

        <p className="modal-card__summary">
          {totalCount === 1
            ? '1 produto será removido da lista.'
            : `${totalCount} produtos serão removidos (${pickedCount} já pegos).`}
        </p>

        <div className="modal-card__actions">
          <button
            ref={cancelButtonRef}
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={onConfirm}
          >
            Sim, finalizar compra
          </button>
        </div>
      </div>
    </div>
  );
}
