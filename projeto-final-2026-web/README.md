# AgroSense Web

Projeto React, TypeScript e Vite exportado do Figma Make. A demonstração usa dados fictícios e abre no navegador. O repositório contém o código-fonte e os testes. O comando de build gera a pasta `dist`.

## Abrir a demonstração

Abra o PowerShell nesta pasta. São necessários Node.js, pnpm e Microsoft Edge.

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm preview --host 127.0.0.1 --port 5180 --strictPort
```

Abra [http://127.0.0.1:5180/](http://127.0.0.1:5180/) e clique em **Entrar na demonstração**. Se o link já abrir, o servidor está rodando.

## Onde estão os testes

| Arquivo | Comando | Resultado registrado |
| --- | --- | --- |
| `tests/dispositivos.test.tsx` | `pnpm test:unit` | 5 aprovados |
| `tests/app-integracao.test.tsx` | `pnpm test:integration` | 14 aprovados |
| `teste-navegador.cjs` | `pnpm test:e2e` | 4 aprovados, 1 reprovado |

Mantenha o servidor aberto em outro terminal para rodar a caixa-preta no Edge. A reprovação é intencionalmente visível na suíte. O cartão Fazenda Sul abre Talhão Norte.

Use `pnpm coverage` para calcular a cobertura de unidade e integração. O Vitest gera `coverage/coverage-summary.json`. As capturas da execução fazem parte do relatório entregue.

## Apresentação em 6 minutos

1. **30 segundos.** Explique que o AgroSense é um protótipo web de monitoramento agrícola e apoio à irrigação. A base veio da cópia web do Figma Make.
2. **1 minuto e 30 segundos.** Abra a demonstração. Mostre o painel, abra Talhão Norte e mostre a recomendação. Volte a Início, abra **Adicionar AP** e **Adicionar Station** e mostre o tipo selecionado.
3. **1 minuto e 30 segundos.** Abra a tabela de casos no PDF. Mostre os três arquivos de teste. Explique a integração bottom-up: primeiro testou os componentes de dispositivos isolados, depois a interação deles com o estado e a navegação do App.
4. **1 minuto.** Rode `pnpm test` e `pnpm test:e2e`. Quando a suíte de navegador apontar a falha, reproduza o clique em **Fazenda Sul** e compare o resultado observado com o esperado.
5. **1 minuto e 30 segundos.** Mostre como os novos cenários elevaram a cobertura de 39 para 74 das mesmas 83 linhas (de 46,98% para 89,15%). Apresente o cálculo de densidade, 1 defeito em 0,360 KLOC (2,78 defeitos/KLOC), e os dois grafos de McCabe.
