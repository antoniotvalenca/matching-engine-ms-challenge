# Matching Engine

Solução para o desafio técnico da Morgan Stanley - Matching Engine de um único ativo, que roda pelo terminal.
Programa JavaScript, sem nenhuma dependência, então basta ter o Node 22 (ou mais recente) instalado.

## Rodando

```bash
npm start
```

Os comandos seguem o formato do enunciado. Esta é a sessão do exemplo principal:

```
>>> limit buy 10 100
Order created: buy 100 @ 10 1
>>> limit sell 20 100
Order created: sell 100 @ 20 2
>>> limit sell 20 200
Order created: sell 200 @ 20 3
>>> market buy 150
Trade, price: 20, qty: 150
>>> market buy 200
Trade, price: 20, qty: 150
>>> market sell 200
Trade, price: 10, qty: 100
```

Além de `limit` e `market`, dá para usar:

```
peg bid buy 150            ordem de compra que acompanha o melhor bid
peg offer sell 150         ordem de venda que acompanha o melhor offer
cancel order 1             cancela a ordem 1
update order 1 9.98 200    muda o preço e a quantidade da ordem 1
print book                 mostra o livro
exit                       sai
```

O número no fim de `Order created` é o id da ordem, que é o que se usa para cancelar ou alterar.

## Algumas escolhas

O enunciado deixa em aberto o que fazer com uma limit que já cruza o livro (por exemplo, uma compra a
25 quando existe uma venda a 20). Preferi executar, porque é o que uma bolsa faria: não faz sentido
recusar um negócio que as duas partes aceitam. O trade sai ao preço de quem já estava esperando (20),
e se sobrar quantidade, ela fica no livro.

Ordens market executam o que der e descartam o resto, sem nunca entrar no livro. É o que o próprio
exemplo mostra: no segundo `market buy 200` só havia 150 à venda, e o último `market sell` encontra
apenas a compra de 100.

Quando uma ordem consome várias outras no mesmo preço, o resultado aparece numa linha só, também
seguindo o exemplo (as duas vendas a 20 viram um único `Trade, price: 20, qty: 150`).

Alterar uma ordem mantém o id, mas ela vai para o fim da fila do preço, como o enunciado descreve
para a mudança de preço. Apliquei a mesma regra para qualquer alteração, para manter simples.

Para a peg, o enunciado só mostra o caso em que tudo dá certo, então decidi o resto:

- `peg bid` só faz sentido para compra e `peg offer` só para venda;
- ela segue apenas ordens limit (se seguisse outras pegs, poderia acabar seguindo a si mesma);
- sem nenhum bid no livro, não há o que seguir, e a ordem é recusada;
- se o bid que ela seguia sumir, ela fica parada no último preço até aparecer outro.

## Testes

```bash
npm test
```

Os testes ficam em `test/`, separados por operação (`addLimitOrder`, `cancelOrder`, `addPegOrder`...),
e cobrem tanto os exemplos do enunciado quanto os casos de borda, como market com o livro vazio,
cancelar uma ordem que não existe ou uma peg perdendo a referência.

## Organização

A engine (`src/engine.js`) não sabe nada sobre o terminal: ela recebe chamadas e devolve resultados.
O texto digitado é interpretado em `src/parser.js`, executado em `src/commandHandler.js` e o
`src/cli.js` só cuida de ler do teclado e imprimir. Validações e formatação da saída ficam em
`src/utils/`.
