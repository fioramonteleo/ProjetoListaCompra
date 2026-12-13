export const STORAGE_KEY = 'projetolistacompra:lista:v1';
export const STORAGE_SCHEMA_VERSION = 1;
export const MAX_PRODUCT_NAME_LENGTH = 100;
export const MAX_LIST_ITEMS = 500;

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;
const MULTISPACE_REGEX = /\s+/g;
const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;

/**
 * Normalizes a product name as plain text, stripping control characters
 * and collapsing redundant whitespace without altering legitimate symbols.
 */
export function sanitizeProductName(raw) {
  if (typeof raw !== 'string') {
    return '';
  }

  return raw
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(MULTISPACE_REGEX, ' ')
    .trim();
}

/**
 * Validates user-supplied product name before adding to the list.
 */
export function validateProductName(raw) {
  if (typeof raw !== 'string') {
    return {
      valid: false,
      error: 'Digite um nome válido para o produto.',
    };
  }

  const sanitized = sanitizeProductName(raw);

  if (sanitized.length === 0) {
    return {
      valid: false,
      error: 'Digite o nome de um produto antes de adicionar.',
    };
  }

  if (sanitized.length > MAX_PRODUCT_NAME_LENGTH) {
    return {
      valid: false,
      error: `O nome do produto deve ter no máximo ${MAX_PRODUCT_NAME_LENGTH} caracteres.`,
    };
  }

  return {
    valid: true,
    value: sanitized,
  };
}

/**
 * Validates that an identifier is a safe, non-empty string.
 */
export function isValidItemId(id) {
  return typeof id === 'string' && SAFE_ID_REGEX.test(id);
}

/**
 * Generates a unique identifier for each product item.
 */
export function generateItemId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `item_${timestamp}_${randomPart}`;
}

/**
 * Creates a clean, schema-compliant shopping list item object.
 */
export function createShoppingItem(name) {
  const validation = validateProductName(name);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  return {
    id: generateItemId(),
    name: validation.value,
    picked: false,
    createdAt: Date.now(),
  };
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Strictly validates a single item loaded from untrusted storage and
 * returns a brand-new clean object (stripping any extraneous/prototype fields).
 */
export function validateStoredItem(entry, seenIds) {
  if (!isPlainObject(entry)) {
    return null;
  }

  const hasOwn = Object.prototype.hasOwnProperty;
  if (
    !hasOwn.call(entry, 'id') ||
    !hasOwn.call(entry, 'name') ||
    !hasOwn.call(entry, 'picked')
  ) {
    return null;
  }

  const rawId = entry.id;
  const rawName = entry.name;
  const rawPicked = entry.picked;
  const rawCreatedAt = hasOwn.call(entry, 'createdAt')
    ? entry.createdAt
    : Date.now();

  if (!isValidItemId(rawId) || seenIds.has(rawId)) {
    return null;
  }

  if (typeof rawPicked !== 'boolean') {
    return null;
  }

  const nameValidation = validateProductName(rawName);
  if (!nameValidation.valid) {
    return null;
  }

  const createdAt =
    typeof rawCreatedAt === 'number' &&
    Number.isFinite(rawCreatedAt) &&
    rawCreatedAt >= 0
      ? rawCreatedAt
      : Date.now();

  seenIds.add(rawId);

  return {
    id: rawId,
    name: nameValidation.value,
    picked: rawPicked,
    createdAt,
  };
}

/**
 * Safely parses and validates the serialized JSON payload from LocalStorage.
 * Supports versioned payload `{ version: 1, items: [...] }` as well as plain arrays.
 */
export function parseStoredPayload(rawString) {
  if (rawString === null || rawString === undefined) {
    return { items: [], status: 'empty', ignoredCount: 0 };
  }

  if (typeof rawString !== 'string' || rawString.trim().length === 0) {
    return { items: [], status: 'corrupted', ignoredCount: 0 };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawString);
  } catch {
    return { items: [], status: 'corrupted', ignoredCount: 0 };
  }

  let rawItems;
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (
    isPlainObject(parsed) &&
    Object.prototype.hasOwnProperty.call(parsed, 'items') &&
    Array.isArray(parsed.items)
  ) {
    if (
      Object.prototype.hasOwnProperty.call(parsed, 'version') &&
      parsed.version !== STORAGE_SCHEMA_VERSION
    ) {
      return { items: [], status: 'corrupted', ignoredCount: 0 };
    }
    rawItems = parsed.items;
  } else {
    return { items: [], status: 'corrupted', ignoredCount: 0 };
  }

  const seenIds = new Set();
  const validItems = [];
  let ignoredCount = 0;

  for (const entry of rawItems) {
    if (validItems.length >= MAX_LIST_ITEMS) {
      ignoredCount += 1;
      continue;
    }
    const cleanItem = validateStoredItem(entry, seenIds);
    if (cleanItem) {
      validItems.push(cleanItem);
    } else {
      ignoredCount += 1;
    }
  }

  if (ignoredCount > 0) {
    return {
      items: validItems,
      status: validItems.length > 0 ? 'partial' : 'corrupted',
      ignoredCount,
    };
  }

  return { items: validItems, status: 'ok', ignoredCount: 0 };
}
