# Matching Engine

Matching engine simples para um único ativo, escrita em JavaScript (Node.js) sem dependências externas.
Suporta ordens **limit**, **market** e **peg** (bid/offer), com prioridade preço-tempo, cancelamento,
alteração de ordens e visualização do livro, através de uma CLI interativa.

> Projeto em desenvolvimento.

## Requisitos

- Node.js 22 ou superior

## Como rodar

```bash
npm start
```

Exemplo de sessão:

```
>>> limit buy 10 100
>>> limit sell 20 100
>>> market buy 50
Trade, price: 20, qty: 50
```

## Como testar

```bash
npm test
```
