import {
  STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
  parseStoredPayload,
} from './validation';

function getStorage() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isQuotaExceededError(error) {
  if (!error || typeof error !== 'object') {
    return false;
  }
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

/**
 * Loads the shopping list strictly from the browser's LocalStorage.
 * Never overwrites or erases stored data automatically on read failure or corruption.
 */
export function loadShoppingList() {
  const storage = getStorage();
  if (!storage) {
    return {
      items: [],
      status: 'unavailable',
      warning:
        'O armazenamento local do navegador não está disponível. Suas alterações podem não ser salvas ao fechar a página.',
    };
  }

  let rawValue;
  try {
    rawValue = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      items: [],
      status: 'read_error',
      warning:
        'Não foi possível ler os dados salvos no navegador. Nenhum dado foi apagado automaticamente.',
    };
  }

  const result = parseStoredPayload(rawValue);

  if (result.status === 'corrupted') {
    return {
      items: [],
      status: 'corrupted',
      warning:
        'Os dados salvos no navegador estavam inválidos ou corrompidos e foram ignorados por segurança.',
    };
  }

  if (result.status === 'partial') {
    return {
      items: result.items,
      status: 'partial',
      warning:
        'Alguns registros inválidos encontrados no armazenamento local foram ignorados por segurança.',
    };
  }

  return {
    items: result.items,
    status: result.status,
    warning: null,
  };
}

/**
 * Saves the shopping list strictly to LocalStorage.
 * Returns a structured status without exposing raw internal error details.
 */
export function saveShoppingList(items) {
  const storage = getStorage();
  if (!storage) {
    return {
      ok: false,
      errorType: 'unavailable',
      message:
        'Não foi possível salvar no navegador porque o armazenamento local está bloqueado ou indisponível.',
    };
  }

  const payload = {
    version: STORAGE_SCHEMA_VERSION,
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      picked: Boolean(item.picked),
      createdAt: item.createdAt,
    })),
  };

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, errorType: null, message: null };
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return {
        ok: false,
        errorType: 'quota',
        message:
          'Sem espaço disponível no armazenamento local do navegador. Remova itens antigos ou libere espaço para continuar salvando.',
      };
    }

    return {
      ok: false,
      errorType: 'write_error',
      message:
        'Não foi possível salvar suas alterações no navegador. Verifique as permissões de armazenamento.',
    };
  }
}

/**
 * Explicitly clears the saved shopping list from LocalStorage when the user
 * confirms finishing the purchase.
 */
export function clearShoppingList() {
  const storage = getStorage();
  if (!storage) {
    return {
      ok: false,
      errorType: 'unavailable',
      message:
        'A lista foi limpa na tela, mas o armazenamento local do navegador não está acessível.',
    };
  }

  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true, errorType: null, message: null };
  } catch {
    return {
      ok: false,
      errorType: 'write_error',
      message:
        'Não foi possível limpar os dados salvos no navegador. Tente novamente.',
    };
  }
}
