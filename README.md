# Minha Lista de Compras

Aplicação web simples, moderna, responsiva e focada em privacidade para gerenciar listas de compras diretamente no navegador.

## Fluxo principal

**ADICIONAR → VISUALIZAR → MARCAR COMO PEGO → FINALIZAR COMPRA**

- Adicione produtos pelo campo superior (botão `+` ou tecla `Enter`).
- Marque a caixa de seleção ao encontrar o produto no mercado: ele recebe o destaque visual **"OK — Produto pego"** e permanece na lista (podendo ser desmarcado caso tenha sido marcado por engano).
- Exclua itens individualmente quando necessário.
- Acompanhe em tempo real o total de produtos, quantos já foram pegos e quantos ainda faltam.
- Ao concluir toda a compra, clique em **COMPRA FEITA**, confirme a ação e a lista será totalmente limpa.

## Privacidade e segurança

- **Sem login, sem cadastro e sem banco de dados:** os dados ficam salvos exclusivamente no `localStorage` do navegador/dispositivo do usuário.
- **Zero requisições externas:** nenhum item da lista é enviado para APIs, servidores ou scripts de terceiros.
- **Proteção contra XSS:** nomes de produtos são validados (limite de 100 caracteres, sem entradas vazias) e renderizados estritamente como texto.
- **Resiliência de armazenamento:** tratamento de JSON corrompido, validação de esquema dos registros recuperados, proteção contra poluição de protótipo e tratamento de erro de cota (`QuotaExceededError`) sem apagar listas válidas automaticamente.
- **Cabeçalhos HTTP rígidos na Vercel (`vercel.json`):** CSP restritiva (`connect-src 'none'`, `frame-ancestors 'none'`, sem `'unsafe-inline'`), HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` e `Permissions-Policy`.

> **Nota transparente sobre LocalStorage:** o isolamento de origem do navegador garante que outros sites ou outros dispositivos/navegadores não tenham acesso à sua lista, porém o `localStorage` não é criptografado automaticamente contra acesso físico local ao mesmo perfil do navegador.

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Testes e build de produção

```bash
npm test
npm run build
npm run preview
```

## Hospedagem na Vercel

O projeto já está configurado via `vercel.json` (framework Vite, `npm ci`, `npm run build`, saída em `dist` e cabeçalhos de segurança). Basta importar o repositório GitHub na Vercel para habilitar o deploy automático a cada push na branch `main`.
