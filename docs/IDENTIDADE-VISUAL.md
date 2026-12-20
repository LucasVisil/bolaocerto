# Identidade visual do Bolão Certo

Todas as cores do site saem dos pixels do logo (`Logo/logo-bolao-certo.png`).
Nada de cor inventada: se precisar de um tom novo, tire dele.

## Paleta (está em `src/style.css`, no `:root`)
| Variável | Cor | Onde aparece no logo |
|---|---|---|
| `--verde-escuro` | `#137a43` | palavra "Bolão", fundo da versão clara |
| `--verde` | `#1f9d5a` | corpo da esfera |
| `--verde-vivo` | `#3cc47c` | brilho do alto da esfera |
| `--verde-profundo` | `#0f6b3a` | sombra da esfera |
| `--dourado` | `#d9a514` | palavra "Certo" |
| `--amarelo` | `#ffd34d` | o "certo" (check) dentro da esfera |
| `--sutil` | `#5f6b64` | "MEGA DA VIRADA" |
| `--verde-claro` | `#e6f6ed` | derivado, fundo de destaque |
| `--amarelo-claro` | `#fff7dc` | derivado, fundo de aviso e da cota |

Dourado e amarelo são **só para destaque** (cota do prêmio, avisos, etiqueta de
surpresinha). O verde é a cor de ação: todo botão principal usa
`--gradiente-verde`, que repete a esfera do logo.

## Arquivos da marca
| Arquivo | Para quê |
|---|---|
| `public/logo.svg` | Logo completo, fundo claro (tela inicial, recibo, login do painel) |
| `public/logo-clara.svg` | Logo completo, para o cabeçalho verde |
| `public/simbolo.svg` | Só a esfera com o check (rodapé, marca d'água) |
| `public/favicon.svg` | Ícone da aba |
| `public/icon-512.png` | Ícone do app (é o seu `Logo/icon-512.png`) |
| `public/apple-touch-icon.png` | Ícone no iPhone |
| `public/og-bolao-certo.png` | Prévia de 1200×630 ao compartilhar o link no WhatsApp |
| `public/marca/*.png` | Seus PNGs originais, guardados para impressão e redes |

Os SVGs foram traçados em cima do seu PNG (mesmas cores, mesmas proporções:
esfera de raio 30 em 300×80, texto na linha de base 47, "MEGA DA VIRADA" em 66,7).
Os originais continuam em `Logo/` e `Icones/`.

## Ícones
Todos ficam em um arquivo só: `src/componentes/Icone.vue`.

```vue
<Icone nome="surpresinha" />
```

- `surpresinha`, `pagamento`: coloridos, nas cores da marca. São as versões
  vetoriais dos PNGs de `Icones/`, redesenhadas em verde e dourado.
- `voltar`: mesma seta do seu `Icones/Voltar aos jogos.png`, em `currentColor`.
- Os demais (`copiar`, `baixar`, `compartilhar`, `relogio`, `atualizar`, `pdf`,
  `anexo`, `lixeira`, `sair`, `alerta`, `check`, `limpar`, `pix`, `painel`,
  `ajustes`, `cadeado`, `whatsapp`) usam `currentColor` e pegam a cor do texto.

Para criar um ícone novo, acrescente uma entrada em `DESENHOS`, com `viewBox`
de 24×24 e traço de 1,8. Use a constante `T` para herdar o traço padrão.

## Regras de forma
- Raio das bordas: 12px nos botões, 14px nas tabelas e indicadores, 18px nos cartões.
- Sombra só nos cartões e no botão principal (`--sombra`, `--sombra-alta`).
- Dezenas sempre em círculo, com `font-variant-numeric: tabular-nums`.
- Foco visível em verde (`:focus-visible`), nunca remova.
