# Banco de dados (Supabase)

Arquivo: `supabase/migrations/001_esquema.sql`. Rode inteiro no SQL Editor.

## Tabelas
| Tabela | Para quê |
|---|---|
| `configuracoes` | Uma linha: preço, custo da aposta, jogos por bolão, minutos do Pix e da margem, concurso, prazo |
| `admins` | Usuários do Supabase Auth que podem entrar no painel |
| `participantes` | Nome, WhatsApp, CPF (único), nascimento, aceite dos termos |
| `boloes` | Número sequencial, status (aberto, fechado, registrado, cancelado), capacidade, datas |
| `pedidos` | Quem, qual bolão, quantidade, valor, status, Pix, validade, id do Mercado Pago |
| `jogos` | 6 dezenas ordenadas, surpresinha, status (reservado, confirmado, liberado) |
| `anexos_bolao` | Fotos dos cupons no bucket `cupons` |

## Funções
| Função | Quem chama | O que faz |
|---|---|---|
| `status_publico()` | navegador | Prazo, preço, bolões abertos e vagas |
| `verificar_jogo(int[])` | navegador | Diz se o jogo está num bolão aberto ou em bolões anteriores |
| `gerar_surpresinha(jsonb)` | navegador | 6 números nunca jogados |
| `obter_recibo(uuid)` | navegador | Recibo e status do pedido (também usado na tela do Pix) |
| `reservar_pedido(...)` | function `reservar` | Valida tudo, escolhe o bolão, reserva os jogos |
| `registrar_pix(...)` | function `reservar` | Grava o código Pix gerado |
| `confirmar_pagamento(uuid, text)` | `webhook-mp` | Confirma (idempotente) e fecha o bolão se completou |
| `pix_para_cancelar()` / `marcar_pix_cancelado(uuid)` | `cancelar-pix-vencidos` | Vencimento do Pix |
| `expirar_reservas()` | interno / agendada | Libera reservas vencidas |
| `admin_marcar_registrado(uuid)` / `admin_encerrar_por_prazo()` | painel | Ações do admin |

## Views do painel
`vw_painel_boloes` (pagos, pendentes, vagas, arrecadado, custo, ganho), `vw_jogos_relatorio` (PDF da lotérica), `vw_cotas`, `vw_pagamentos`.

## Erros que o banco devolve
`APOSTAS_ENCERRADAS`, `TERMOS_NAO_ACEITOS`, `CPF_INVALIDO`, `MENOR_DE_IDADE`, `QUANTIDADE_INVALIDA`, `JOGO_INVALIDO`, `JOGO_DUPLICADO_NO_PEDIDO`, `JOGO_REPETIDO_NO_BOLAO` (detail com as dezenas), `SURPRESINHA_FALHOU`, `HA_PAGAMENTOS_PENDENTES`, `SEM_PERMISSAO`. As mensagens amigáveis estão em `src/lib/formato.js`.

## Já testado (Postgres 16 local)
Jogo repetido no bolão, 5 reservas simultâneas do mesmo jogo (só 1 passa), pedido indo inteiro para o próximo bolão, fechamento em 10 pagos, menor de 18, CPF inválido, sem termos, pagamento repetido do webhook, vencimento e cancelamento do Pix, cotas e relatório de ganho.
