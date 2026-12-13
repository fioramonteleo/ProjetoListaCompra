import { useCallback, useRef, useState } from 'react';
import { ConfirmFinishModal } from './components/ConfirmFinishModal';
import { ShoppingItem } from './components/ShoppingItem';
import {
  clearShoppingList,
  loadShoppingList,
  saveShoppingList,
} from './utils/storage';
import {
  MAX_LIST_ITEMS,
  MAX_PRODUCT_NAME_LENGTH,
  createShoppingItem,
  isValidItemId,
  validateProductName,
} from './utils/validation';

export function App() {
  const initialStateRef = useRef(null);
  if (initialStateRef.current === null) {
    initialStateRef.current = loadShoppingList();
  }

  const [items, setItems] = useState(() => initialStateRef.current.items);
  const [storageWarning, setStorageWarning] = useState(
    () => initialStateRef.current.warning,
  );
  const [productName, setProductName] = useState('');
  const [inputError, setInputError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);

  const inputRef = useRef(null);

  const totalCount = items.length;
  const pickedCount = items.reduce(
    (count, item) => (item.picked ? count + 1 : count),
    0,
  );
  const remainingCount = totalCount - pickedCount;

  const persistNextItems = useCallback((nextItems) => {
    const result = saveShoppingList(nextItems);
    if (!result.ok) {
      setStorageWarning(result.message);
      return false;
    }
    setStorageWarning(null);
    return true;
  }, []);

  function handleInputChange(event) {
    const nextValue = event.target.value;
    setProductName(nextValue);
    if (inputError) {
      setInputError('');
    }
  }

  function handleAddProduct(event) {
    event.preventDefault();

    if (items.length >= MAX_LIST_ITEMS) {
      setInputError(
        `A lista atingiu o limite máximo de ${MAX_LIST_ITEMS} produtos. Finalize ou remova itens para adicionar novos.`,
      );
      return;
    }

    const validation = validateProductName(productName);
    if (!validation.valid) {
      setInputError(validation.error);
      inputRef.current?.focus();
      return;
    }

    const newItem = createShoppingItem(validation.value);
    const nextItems = [...items, newItem];

    setItems(nextItems);
    persistNextItems(nextItems);
    setProductName('');
    setInputError('');
    setSuccessMessage('');
    inputRef.current?.focus();
  }

  function handleToggleItem(id) {
    if (!isValidItemId(id)) {
      return;
    }

    const itemExists = items.some((item) => item.id === id);
    if (!itemExists) {
      return;
    }

    const nextItems = items.map((item) =>
      item.id === id ? { ...item, picked: !item.picked } : item,
    );

    setItems(nextItems);
    persistNextItems(nextItems);
  }

  function handleDeleteItem(id) {
    if (!isValidItemId(id)) {
      return;
    }

    const itemExists = items.some((item) => item.id === id);
    if (!itemExists) {
      return;
    }

    const nextItems = items.filter((item) => item.id !== id);
    setItems(nextItems);
    persistNextItems(nextItems);
  }

  function handleOpenFinishModal() {
    if (items.length === 0) {
      return;
    }
    setIsFinishModalOpen(true);
  }

  const handleCancelFinish = useCallback(() => {
    setIsFinishModalOpen(false);
  }, []);

  function handleConfirmFinish() {
    const clearResult = clearShoppingList();

    if (!clearResult.ok && clearResult.errorType === 'write_error') {
      setIsFinishModalOpen(false);
      setStorageWarning(clearResult.message);
      return;
    }

    setItems([]);
    setIsFinishModalOpen(false);
    setInputError('');

    if (!clearResult.ok) {
      setStorageWarning(clearResult.message);
    } else {
      setStorageWarning(null);
    }

    setSuccessMessage('Compra finalizada com sucesso! Sua lista está limpa.');
    inputRef.current?.focus();
  }

  const showCharCounter = productName.length >= 80;

  return (
    <div className="page">
      <main className="app-card">
        <header className="app-header">
          <div className="app-header__badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M6.5 9.5h11l-1.1 8.6a2 2 0 0 1-2 1.7H9.6a2 2 0 0 1-2-1.7L6.5 9.5Z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M9 9.5V7.3a3 3 0 0 1 6 0v2.2"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="app-header__title">Minha lista de compras</h1>
            <p className="app-header__subtitle">
              Adicione produtos e marque cada item conforme pegar no mercado.
            </p>
          </div>
        </header>

        <form
          className="add-form"
          onSubmit={handleAddProduct}
          noValidate
          aria-label="Adicionar produto à lista"
        >
          <div className="add-form__row">
            <input
              ref={inputRef}
              type="text"
              className={
                inputError
                  ? 'add-form__input add-form__input--error'
                  : 'add-form__input'
              }
              placeholder="Digite o nome do produto..."
              aria-label="Nome do produto"
              aria-invalid={Boolean(inputError)}
              aria-describedby={inputError ? 'product-input-error' : undefined}
              value={productName}
              onChange={handleInputChange}
              maxLength={MAX_PRODUCT_NAME_LENGTH}
              autoComplete="off"
            />
            <button
              type="submit"
              className="add-form__button"
              aria-label="Adicionar produto"
              title="Adicionar produto"
            >
              <span aria-hidden="true">+</span>
            </button>
          </div>

          {(inputError || showCharCounter) && (
            <div className="add-form__meta">
              {inputError ? (
                <p
                  id="product-input-error"
                  className="add-form__error"
                  role="alert"
                >
                  {inputError}
                </p>
              ) : (
                <span />
              )}
              {showCharCounter && (
                <span className="add-form__counter" aria-live="polite">
                  {productName.length}/{MAX_PRODUCT_NAME_LENGTH}
                </span>
              )}
            </div>
          )}
        </form>

        {storageWarning && (
          <div className="banner banner--warning" role="alert">
            <p className="banner__text">{storageWarning}</p>
            <button
              type="button"
              className="banner__close"
              onClick={() => setStorageWarning(null)}
              aria-label="Fechar aviso"
            >
              ×
            </button>
          </div>
        )}

        {successMessage && (
          <div className="banner banner--success" role="status" aria-live="polite">
            <p className="banner__text">{successMessage}</p>
            <button
              type="button"
              className="banner__close"
              onClick={() => setSuccessMessage('')}
              aria-label="Fechar mensagem"
            >
              ×
            </button>
          </div>
        )}

        <section className="stats-bar" aria-label="Resumo da lista de compras">
          <div className="stat-pill">
            <span className="stat-pill__label">Total</span>
            <strong className="stat-pill__value" data-testid="count-total">
              {totalCount}
            </strong>
          </div>
          <div className="stat-pill stat-pill--picked">
            <span className="stat-pill__label">Pegos</span>
            <strong className="stat-pill__value" data-testid="count-picked">
              {pickedCount}
            </strong>
          </div>
          <div className="stat-pill stat-pill--remaining">
            <span className="stat-pill__label">Faltam</span>
            <strong className="stat-pill__value" data-testid="count-remaining">
              {remainingCount}
            </strong>
          </div>
        </section>

        <section className="list-section" aria-label="Produtos da lista">
          {items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <rect
                    x="8"
                    y="12"
                    width="32"
                    height="28"
                    rx="6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M16 12V10a8 8 0 0 1 16 0v2"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M17 24h14M17 30h9"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <h2 className="empty-state__title">Sua lista está vazia</h2>
              <p className="empty-state__text">
                Digite o nome de um produto no campo acima e aperte Enter ou
                clique no botão + para começar.
              </p>
            </div>
          ) : (
            <ul className="shopping-list">
              {items.map((item) => (
                <ShoppingItem
                  key={item.id}
                  item={item}
                  onToggle={handleToggleItem}
                  onDelete={handleDeleteItem}
                />
              ))}
            </ul>
          )}
        </section>

        <div className="finish-area">
          <button
            type="button"
            className="finish-button"
            onClick={handleOpenFinishModal}
            disabled={items.length === 0}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="finish-button__icon"
              aria-hidden="true"
            >
              <path
                d="M4.5 10.5L8.2 14.2L15.5 6.5"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            COMPRA FEITA
          </button>
        </div>

        <footer className="app-footer">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            className="app-footer__icon"
            aria-hidden="true"
          >
            <path
              d="M8 1.5L13 3.5V7.6C13 10.8 10.9 13.4 8 14.5C5.1 13.4 3 10.8 3 7.6V3.5L8 1.5Z"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            Sua lista fica salva apenas neste navegador. Sem login, sem servidor
            e sem compartilhamento de dados.
          </span>
        </footer>
      </main>

      <ConfirmFinishModal
        isOpen={isFinishModalOpen}
        totalCount={totalCount}
        pickedCount={pickedCount}
        onCancel={handleCancelFinish}
        onConfirm={handleConfirmFinish}
      />
    </div>
  );
}

export default App;
