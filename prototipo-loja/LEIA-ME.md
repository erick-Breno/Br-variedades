# Protótipo 1: gestão de loja de varejo (médio porte)

Abra `index.html` no navegador. Não precisa instalar nada nem ter servidor.
Os dados de exemplo (vendas, clientes, produtos e entregas em Açailândia) são gerados na primeira abertura e ficam só neste navegador. Para recomeçar com dados novos, abra `index.html?reset=1`.

## Telas
- **Painel:** vendas de hoje e do mês, recebido, a receber, fiado em aberto, pedidos pendentes, quem está devendo.
- **Vendas:** lista com filtros e detalhes. Dentro de cada venda: itens, atendimento, parcelas, receber, reagendar, cancelar.
- **Nova venda:** itens do catálogo ou avulsos, 3 tipos de atendimento, várias formas de pagamento na mesma venda.
- **Recebimentos:** tudo que falta entrar, agrupado por atraso, semana, mês e sem data. Recebimento parcial e cobrança por WhatsApp.
- **Projeção:** gráficos de parcelas futuras por mês e por forma de pagamento, com tabela equivalente e CSV.
- **Entregas:** mapa de Açailândia com os pedidos, faixas de frete, seleção de paradas e rota sugerida.
- **Clientes, Produtos e Configurações.**

## Flexibilidade (para o cliente nunca ficar sem como registrar)
- Formas de pagamento, tipos de atendimento, situações de pedido, tags e faixas de frete são editáveis em Configurações.
- Fiado é uma forma "a prazo ou a combinar": pode ter parcelas sem data. "Outra condição" aceita qualquer descrição.
- O sistema nunca bloqueia uma venda por falta de estoque, cliente, pagamento ou valor diferente do total. O que faltar vira "A combinar".
- Backup e restauração em JSON.

## Limites do protótipo
- Dados só no navegador (localStorage). Para uso real falta banco de dados, login e permissões.
- Mapa usa OpenStreetMap com tiles públicos (ok para demonstração; em produção usar um provedor próprio). A rota é uma sugestão em linha reta com estimativa, não navegação.
- As taxas de cartão (3% crédito, 1,2% débito) e as faixas de frete são valores de exemplo.
- Coordenadas dos clientes de exemplo são aproximadas (ruas reais, números fictícios).

## Pastas
`index.html`, `css/`, `js/` (core, ui, views-*), `vendor/` (Chart.js e Leaflet locais).
