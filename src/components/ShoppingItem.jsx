export function ShoppingItem({ item, onToggle, onDelete }) {
  const checkboxId = `shopping-item-${item.id}`;

  return (
    <li
      className={
        item.picked ? 'shopping-item shopping-item--picked' : 'shopping-item'
      }
    >
      <label className="shopping-item__label" htmlFor={checkboxId}>
        <input
          id={checkboxId}
          type="checkbox"
          className="shopping-item__checkbox"
          checked={item.picked}
          onChange={() => onToggle(item.id)}
        />
        <span className="shopping-item__checkmark" aria-hidden="true">
          {item.picked && (
            <svg viewBox="0 0 20 20" fill="none" className="icon-check">
              <path
                d="M4.5 10.5L8.2 14.2L15.5 6.5"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>

        <span className="shopping-item__content">
          <span className="shopping-item__name">{item.name}</span>
          {item.picked && (
            <span className="shopping-item__badge">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className="icon-badge-check"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              OK — Produto pego
            </span>
          )}
        </span>
      </label>

      <button
        type="button"
        className="shopping-item__delete"
        onClick={() => onDelete(item.id)}
        aria-label={`Excluir ${item.name}`}
        title="Excluir produto"
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className="icon-trash"
          aria-hidden="true"
        >
          <path
            d="M4.5 6h11M8 6V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V6m2.5 0-.7 9.5a1.5 1.5 0 0 1-1.5 1.4H7.7a1.5 1.5 0 0 1-1.5-1.4L5.5 6"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 9.2v4.3M11.5 9.2v4.3"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </li>
  );
}
