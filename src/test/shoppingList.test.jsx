import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import {
  MAX_PRODUCT_NAME_LENGTH,
  STORAGE_KEY,
  parseStoredPayload,
  validateProductName,
} from '../utils/validation';

describe('Lista de Compras — Funcionalidades principais', () => {
  it('exibe estado vazio inicial com contadores zerados e botão COMPRA FEITA desabilitado', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /minha lista de compras/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/sua lista está vazia/i)).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('0');
    expect(screen.getByTestId('count-picked')).toHaveTextContent('0');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('0');
    expect(screen.getByRole('button', { name: /compra feita/i })).toBeDisabled();
  });

  it('adiciona produtos via botão + e tecla Enter, limpando o campo automaticamente', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    const addButton = screen.getByRole('button', {
      name: /adicionar produto/i,
    });

    await user.type(input, '  Arroz  ');
    await user.click(addButton);

    expect(input).toHaveValue('');
    expect(screen.getByText('Arroz')).toBeInTheDocument();

    await user.type(input, 'Feijão{Enter}');

    expect(input).toHaveValue('');
    expect(screen.getByText('Feijão')).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('2');
    expect(screen.getByTestId('count-picked')).toHaveTextContent('0');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('2');
  });

  it('marca produto como pego exibindo "OK — Produto pego" sem removê-lo e permite desmarcar', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Arroz{Enter}');
    await user.type(input, 'Leite{Enter}');

    const arrozCheckbox = screen.getByRole('checkbox', { name: /arroz/i });
    await user.click(arrozCheckbox);

    expect(arrozCheckbox).toBeChecked();
    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('OK — Produto pego')).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('2');
    expect(screen.getByTestId('count-picked')).toHaveTextContent('1');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('1');

    // Desmarcar caso tenha marcado por engano
    await user.click(arrozCheckbox);
    expect(arrozCheckbox).not.toBeChecked();
    expect(screen.queryByText('OK — Produto pego')).not.toBeInTheDocument();
    expect(screen.getByTestId('count-picked')).toHaveTextContent('0');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('2');
  });

  it('permite excluir apenas o produto selecionado sem afetar os demais', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Café{Enter}');
    await user.type(input, 'Pão{Enter}');
    await user.type(input, 'Manteiga{Enter}');

    await user.click(screen.getByRole('button', { name: 'Excluir Pão' }));

    expect(screen.queryByText('Pão')).not.toBeInTheDocument();
    expect(screen.getByText('Café')).toBeInTheDocument();
    expect(screen.getByText('Manteiga')).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('2');
  });

  it('salva automaticamente no LocalStorage e restaura itens e marcações ao recarregar', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Arroz{Enter}');
    await user.type(input, 'Leite{Enter}');
    await user.click(screen.getByRole('checkbox', { name: /leite/i }));

    const storedRaw = window.localStorage.getItem(STORAGE_KEY);
    expect(storedRaw).toBeTruthy();

    // Simula recarregamento da página
    unmount();
    render(<App />);

    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('Leite')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /arroz/i })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /leite/i })).toBeChecked();
    expect(screen.getByText('OK — Produto pego')).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('2');
    expect(screen.getByTestId('count-picked')).toHaveTextContent('1');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('1');
  });

  it('solicita confirmação em COMPRA FEITA, preserva lista ao cancelar e limpa tudo ao confirmar', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Arroz{Enter}');
    await user.type(input, 'Feijão{Enter}');
    await user.click(screen.getByRole('checkbox', { name: /arroz/i }));

    const finishButton = screen.getByRole('button', { name: /compra feita/i });
    await user.click(finishButton);

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByText(
        'Deseja realmente finalizar a compra e limpar toda a lista?',
      ),
    ).toBeInTheDocument();

    // Cancelar preserva a lista intacta
    await user.click(within(dialog).getByRole('button', { name: /cancelar/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Arroz')).toBeInTheDocument();
    expect(screen.getByText('Feijão')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /arroz/i })).toBeChecked();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy();

    // Confirmar apaga tudo (marcados e não marcados), zera contadores e limpa LocalStorage
    await user.click(finishButton);
    const confirmDialog = screen.getByRole('dialog');
    await user.click(
      within(confirmDialog).getByRole('button', {
        name: /sim, finalizar compra/i,
      }),
    );

    expect(screen.queryByText('Arroz')).not.toBeInTheDocument();
    expect(screen.queryByText('Feijão')).not.toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('0');
    expect(screen.getByTestId('count-picked')).toHaveTextContent('0');
    expect(screen.getByTestId('count-remaining')).toHaveTextContent('0');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(
      screen.getByText('Compra finalizada com sucesso! Sua lista está limpa.'),
    ).toBeInTheDocument();
    expect(screen.getByText(/sua lista está vazia/i)).toBeInTheDocument();
  });
});

describe('Segurança, Privacidade, XSS e Validação', () => {
  it('bloqueia entradas vazias, apenas espaços e nomes acima de 100 caracteres', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    const addButton = screen.getByRole('button', {
      name: /adicionar produto/i,
    });

    await user.click(addButton);
    expect(
      screen.getByText(/digite o nome de um produto antes de adicionar/i),
    ).toBeInTheDocument();

    await user.type(input, '     ');
    await user.click(addButton);
    expect(screen.getByTestId('count-total')).toHaveTextContent('0');

    // Validação lógica direta para strings maiores que o limite (mesmo burlando maxLength do HTML)
    const oversized = 'A'.repeat(MAX_PRODUCT_NAME_LENGTH + 1);
    const result = validateProductName(oversized);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/100 caracteres/i);
  });

  it('renderiza payloads de XSS e caracteres especiais estritamente como texto inerte', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    render(<App />);

    const payloads = [
      '<script>window.alert("xss")</script>',
      '<img src=x onerror="window.alert(1)">',
      'Café & Leite "Especial" <500g> \'100%\'',
      'javascript:alert(1)',
    ];

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);

    for (const payload of payloads) {
      await user.clear(input);
      await user.type(input, payload);
      await user.click(
        screen.getByRole('button', { name: /adicionar produto/i }),
      );
    }

    expect(alertSpy).not.toHaveBeenCalled();
    expect(document.querySelectorAll('script')).toHaveLength(0);
    expect(document.querySelectorAll('img')).toHaveLength(0);

    for (const payload of payloads) {
      expect(screen.getByText(payload)).toBeInTheDocument();
    }

    alertSpy.mockRestore();
  });

  it('trata JSON corrompido no LocalStorage sem quebrar e sem apagar dados automaticamente', () => {
    window.localStorage.setItem(STORAGE_KEY, '{json-corrompido!!!');

    render(<App />);

    expect(
      screen.getByText(/dados salvos no navegador estavam inválidos/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('count-total')).toHaveTextContent('0');
    // Não sobrescreve nem apaga automaticamente na leitura
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
      '{json-corrompido!!!',
    );
  });

  it('filtra entradas manipuladas e protege contra poluição de protótipo ao ler LocalStorage', () => {
    const maliciousPayload = JSON.stringify({
      version: 1,
      items: [
        {
          id: 'ok-1',
          name: 'Maçã',
          picked: false,
          createdAt: 1700000000000,
          __proto__: { polluted: true },
          extraMalicious: '<script>evil()</script>',
        },
        {
          id: 'bad id with spaces!!',
          name: 'Invasor',
          picked: false,
        },
        {
          id: 'ok-2',
          name: '',
          picked: false,
        },
        {
          id: 'ok-3',
          name: 'B'.repeat(150),
          picked: false,
        },
        {
          id: 'ok-4',
          name: 'Banana',
          picked: 'not-a-boolean',
        },
      ],
    });

    const parsed = parseStoredPayload(maliciousPayload);
    expect(parsed.status).toBe('partial');
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]).toEqual({
      id: 'ok-1',
      name: 'Maçã',
      picked: false,
      createdAt: 1700000000000,
    });
    expect(({}).polluted).toBeUndefined();
    expect('extraMalicious' in parsed.items[0]).toBe(false);
  });

  it('informa o usuário amigavelmente quando ocorrer erro de espaço (QuotaExceededError) no LocalStorage', async () => {
    const user = userEvent.setup();
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw quotaError;
      });

    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Sabonete{Enter}');

    expect(
      screen.getByText(/sem espaço disponível no armazenamento local/i),
    ).toBeInTheDocument();

    setItemSpy.mockRestore();
  });

  it('não realiza requisições externas nem utiliza cookies para armazenar dados', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Tomate{Enter}');
    await user.click(screen.getByRole('checkbox', { name: /tomate/i }));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.cookie).toBe('');

    vi.unstubAllGlobals();
  });

  it('não apaga dados existentes se ocorrer erro temporário de leitura no LocalStorage', () => {
    const getItemSpy = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new DOMException('Access denied', 'SecurityError');
      });
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');

    render(<App />);

    expect(
      screen.getByText(/não foi possível ler os dados salvos/i),
    ).toBeInTheDocument();
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
    removeItemSpy.mockRestore();
  });

  it('mantém consistência caso ocorra falha ao limpar o LocalStorage ao confirmar COMPRA FEITA', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Açúcar{Enter}');

    const removeItemSpy = vi
      .spyOn(Storage.prototype, 'removeItem')
      .mockImplementation(() => {
        throw new Error('Disk write error');
      });

    await user.click(screen.getByRole('button', { name: /compra feita/i }));
    await user.click(
      screen.getByRole('button', { name: /sim, finalizar compra/i }),
    );

    expect(screen.getByText('Açúcar')).toBeInTheDocument();
    expect(
      screen.getByText(/não foi possível limpar os dados salvos/i),
    ).toBeInTheDocument();

    removeItemSpy.mockRestore();
  });

  it('fecha modal de confirmação ao pressionar Escape sem apagar a lista', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/digite o nome do produto/i);
    await user.type(input, 'Macarrão{Enter}');

    await user.click(screen.getByRole('button', { name: /compra feita/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Macarrão')).toBeInTheDocument();
  });

  it('rejeita IDs duplicados e remove caracteres de controle ao validar registros', () => {
    const payload = JSON.stringify({
      version: 1,
      items: [
        { id: 'dup-1', name: 'Óleo\u0000\n\tExtra', picked: false },
        { id: 'dup-1', name: 'Duplicado', picked: true },
      ],
    });

    const parsed = parseStoredPayload(payload);
    expect(parsed.status).toBe('partial');
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0].name).toBe('Óleo Extra');
  });
});
