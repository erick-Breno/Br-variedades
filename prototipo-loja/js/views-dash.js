/* Painel e Projeção (gráficos com parcelamentos futuros) */
(function () {
    'use strict';
    const A = window.A, esc = A.esc, ic = A.ic;
    const BRAND = '#3b82f6', GRID = '#1b2130';

    A.kpi = (icon, label, value, sub, tone) => '<div class="kpi ' + (tone || '') + '"><div class="kpi-top"><span class="kpi-ic">' + ic(icon) + '</span><span class="kpi-l">' + esc(label) + '</span></div><div class="kpi-v">' + value + '</div><div class="kpi-s">' + sub + '</div></div>';

    /* projeção de recebimentos: agrupa parcelas pendentes por mês de vencimento */
    A.projection = (months, net) => {
        const T = A.today(), mk = A.monthKey(T), keys = [];
        for (let i = 0; i < months; i++) keys.push(A.addMonthKey(mk, i));
        const buckets = ['atraso'].concat(keys, ['depois', 'semdata']);
        const idx = {}; buckets.forEach((b, i) => idx[b] = i);
        const order = A.S().methods.map(m => m.id); const by = {}; const items = {}; buckets.forEach(b => items[b] = []);
        const tot = buckets.map(() => 0), cnt = buckets.map(() => 0);
        A.parcelList().forEach(x => {
            if (x.p.status === 'pago') return;
            let b; if (!x.p.due) b = 'semdata'; else if (x.p.due < T) b = 'atraso'; else { const k = A.monthKey(x.p.due); b = idx[k] != null ? k : 'depois'; }
            const amt = net ? A.net(x.pay, x.p.amount) : x.p.amount, mid = x.pay.method;
            if (order.indexOf(mid) < 0) order.push(mid);
            if (!by[mid]) by[mid] = buckets.map(() => 0);
            by[mid][idx[b]] += amt; tot[idx[b]] += amt; cnt[idx[b]]++; items[b].push(x);
        });
        const label = b => b === 'atraso' ? 'Em atraso' : b === 'depois' ? 'Depois' : b === 'semdata' ? 'Sem data' : A.monthLabel(b);
        return { buckets, keys, order: order.filter(m => by[m]), by, tot, cnt, items, label };
    };

    function moneyAxis(v) { return A.compact(v); }
    function barOpts(extra) {
        return Object.assign({
            responsive: true, interaction: { mode: 'index', intersect: false },
            scales: { x: { grid: { display: false }, border: { color: GRID } }, y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: moneyAxis, maxTicksLimit: 6 } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + c.dataset.label + ': ' + A.money(c.parsed.y) } } }
        }, extra || {});
    }

    A.acts.openSale = el => { A.ui.expand = el.dataset.id; A.go('vendas'); };

    /* ---------------- PAINEL ---------------- */
    A.views.dashboard = root => {
        const T = A.today(), mk = A.monthKey(T), pmk = A.addMonthKey(mk, -1);
        const sales = A.activeSales(), sum = a => a.reduce((x, s) => x + s.total, 0);
        const dToday = sales.filter(s => s.date === T), dMonth = sales.filter(s => A.monthKey(s.date) === mk), dPrev = sales.filter(s => A.monthKey(s.date) === pmk);
        const parcels = A.parcelList(); let recMonth = 0, pend = 0, over = 0, later = 0, laterOver = 0;
        parcels.forEach(x => {
            if (x.p.status === 'pago') { if (x.p.paidAt && A.monthKey(x.p.paidAt) === mk) recMonth += x.p.amount; return; }
            pend += x.p.amount; const st = A.parcelState(x.p);
            if (st === 'atrasado') over += x.p.amount;
            if (x.pay.kind === 'later') { later += x.p.amount; if (st === 'atrasado') laterOver += x.p.amount; }
        });
        const ticket = dMonth.length ? Math.round(sum(dMonth) / dMonth.length) : 0;
        const openOrders = sales.filter(s => s.fulfillment.type !== 'balcao' && !A.status(s.fulfillment.status).done).sort((a, b) => (a.fulfillment.date || a.date).localeCompare(b.fulfillment.date || b.date));

        /* formas de pagamento no mês */
        const mix = {}; dMonth.forEach(s => s.payments.forEach(p => { mix[p.method] = (mix[p.method] || 0) + p.amount; }));
        const mixTot = Object.keys(mix).reduce((a, k) => a + mix[k], 0) || 1;
        const mixRows = Object.keys(mix).sort((a, b) => mix[b] - mix[a]).map(k => { const m = A.method(k), pc = mix[k] / mixTot * 100; return '<div class="mixrow"><span class="mixl">' + A.dot(m.color) + esc(m.label) + '</span><span class="mixbar"><i style="width:' + Math.max(2, pc) + '%;background:' + m.color + '"></i></span><span class="mixv">' + A.money(mix[k]) + '<small>' + pc.toFixed(0) + '%</small></span></div>'; }).join('');

        /* próximos recebimentos */
        const nextRec = parcels.filter(x => x.p.status !== 'pago' && x.p.due && x.p.due <= A.addDays(T, 7)).sort((a, b) => a.p.due.localeCompare(b.p.due)).slice(0, 7);
        /* quem deve */
        const debtors = A.db.customers.map(c => ({ c, b: A.custBalance(c.id) })).filter(x => x.b.open > 0).sort((a, b) => (b.b.overdue - a.b.overdue) || (b.b.open - a.b.open)).slice(0, 5);

        root.innerHTML =
            '<div class="page-head"><div><h1>Painel</h1><p class="muted">' + esc(A.fmtDate(T)) + ' - visão geral da loja</p></div><a class="btn primary" href="#/nova">' + ic('plus') + 'Nova venda</a></div>' +
            '<div class="kpis">' +
            A.kpi('cash', 'Vendas de hoje', A.money(sum(dToday)), dToday.length + (dToday.length === 1 ? ' venda' : ' vendas')) +
            A.kpi('trend', 'Faturamento do mês', A.money(sum(dMonth)), dMonth.length + ' vendas, ticket médio ' + A.money(ticket)) +
            A.kpi('wallet', 'Recebido no mês', A.money(recMonth), 'Mês anterior vendido: ' + A.money(sum(dPrev))) +
            A.kpi('calendar', 'A receber', A.money(pend), over ? '<span class="t-bad">' + A.money(over) + ' em atraso</span>' : 'Nada em atraso') +
            A.kpi('tag', 'Fiado e a prazo', A.money(later), laterOver ? '<span class="t-bad">' + A.money(laterOver) + ' em atraso</span>' : 'Sem atraso', 'amber') +
            A.kpi('truck', 'Pedidos em aberto', String(openOrders.length), openOrders.filter(s => s.fulfillment.type === 'entrega').length + ' entregas, ' + openOrders.filter(s => s.fulfillment.type !== 'entrega').length + ' retiradas') +
            '</div>' +
            '<div class="grid2">' +
            '<section class="card"><div class="card-h"><h2>Vendas nos últimos 30 dias</h2></div><div class="chart-box"><canvas id="ch-days" role="img" aria-label="Vendas por dia nos últimos 30 dias"></canvas></div></section>' +
            '<section class="card"><div class="card-h"><h2>Formas de pagamento no mês</h2><span class="muted sm">' + esc(A.monthLong(mk)) + '</span></div><div class="mix">' + (mixRows || A.empty('Sem vendas no mês')) + '</div></section>' +
            '</div>' +
            '<div class="grid2">' +
            '<section class="card"><div class="card-h"><h2>A receber nos próximos meses</h2><a class="link" href="#/projecao">Ver projeção completa ' + ic('arrow') + '</a></div><div class="chart-box sm"><canvas id="ch-fut" role="img" aria-label="Previsão de recebimentos dos próximos seis meses"></canvas></div></section>' +
            '<section class="card"><div class="card-h"><h2>Entregas e retiradas em aberto</h2><a class="link" href="#/entregas">Abrir mapa ' + ic('arrow') + '</a></div>' +
            (openOrders.length ? '<div class="mini-list">' + openOrders.slice(0, 6).map(s => { const f = s.fulfillment, t = A.ftype(f.type), st = A.status(f.status); return '<button class="mini-row" data-act="openSale" data-id="' + s.id + '"><span class="mini-ic">' + ic(A.fIcon(f.type)) + '</span><span class="mini-main"><b>' + esc(A.custName(s)) + '</b><small>' + esc(f.type === 'entrega' ? (f.address || 'Endereço não informado') : t.label) + '</small></span><span class="mini-side">' + A.badge(st.label, f.status === 'rota' ? 'info' : 'mute') + '<small>' + esc(f.date ? A.fmtShort(f.date) + (f.time ? ' ' + f.time : '') : '') + '</small></span></button>'; }).join('') + '</div>' : A.empty('Nenhum pedido em aberto', 'Tudo entregue e retirado.')) +
            '</section></div>' +
            '<div class="grid2">' +
            '<section class="card"><div class="card-h"><h2>Vencidos e próximos 7 dias</h2><a class="link" href="#/recebimentos">Ver todos ' + ic('arrow') + '</a></div>' +
            (nextRec.length ? '<div class="mini-list">' + nextRec.map(x => '<button class="mini-row" data-act="openSale" data-id="' + x.s.id + '"><span class="mini-ic" style="color:' + x.method.color + '">' + ic('card') + '</span><span class="mini-main"><b>' + esc(A.custName(x.s)) + '</b><small>' + esc(A.payLabel(x.pay)) + ', venda ' + A.pad(x.s.number) + '</small></span><span class="mini-side"><b>' + A.money(x.p.amount) + '</b><small>' + esc(A.fmtShort(x.p.due) + ' (' + A.relDays(x.p.due) + ')') + '</small></span></button>').join('') + '</div>' : A.empty('Nada a vencer nos próximos 7 dias')) + '</section>' +
            '<section class="card"><div class="card-h"><h2>Clientes com saldo em aberto</h2><a class="link" href="#/clientes">Ver clientes ' + ic('arrow') + '</a></div>' +
            (debtors.length ? '<div class="mini-list">' + debtors.map(d => '<button class="mini-row" data-act="custRecv" data-id="' + d.c.id + '"><span class="mini-ic">' + ic('user') + '</span><span class="mini-main"><b>' + esc(d.c.name) + '</b><small>' + (d.b.overdue ? '<span class="t-bad">' + A.money(d.b.overdue) + ' em atraso</span>' : 'Em dia') + '</small></span><span class="mini-side"><b>' + A.money(d.b.open) + '</b><small>em aberto</small></span></button>').join('') + '</div>' : A.empty('Nenhum saldo em aberto')) + '</section></div>';

        /* gráfico: vendas por dia */
        const labels = [], vals = [], cnts = [];
        for (let i = 29; i >= 0; i--) { const d = A.addDays(T, -i); labels.push(A.fmtShort(d)); const ss = sales.filter(s => s.date === d); vals.push(sum(ss) / 100); cnts.push(ss.length); }
        A.chart('ch-days', { type: 'bar', data: { labels, datasets: [{ label: 'Vendido', data: vals, backgroundColor: BRAND, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 16 }] }, options: { responsive: true, interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, border: { color: GRID }, ticks: { maxTicksLimit: 8 } }, y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: v => A.compact(v * 100), maxTicksLimit: 5 } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + A.money(Math.round(c.parsed.y * 100)) + ' em ' + cnts[c.dataIndex] + ' venda(s)' } } } } });
        /* gráfico: próximos 6 meses (a receber) */
        const pr = A.projection(6, false);
        const ks = pr.keys; A.chart('ch-fut', { type: 'bar', data: { labels: ks.map(A.monthLabel), datasets: [{ label: 'A receber', data: ks.map(k => pr.tot[pr.buckets.indexOf(k)] / 100), backgroundColor: BRAND, borderRadius: 4, borderSkipped: 'bottom', maxBarThickness: 34 }] }, options: { responsive: true, scales: { x: { grid: { display: false }, border: { color: GRID } }, y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: v => A.compact(v * 100), maxTicksLimit: 4 } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' A receber: ' + A.money(Math.round(c.parsed.y * 100)) } } } } });
    };

    A.acts.custRecv = el => { A.ui.recv = Object.assign(A.ui.recv || {}, { tab: 'abertos', cust: el.dataset.id }); A.go('recebimentos'); };

    /* ---------------- PROJEÇÃO ---------------- */
    A.ui.proj = A.ui.proj || { months: 12, net: false, extra: true };
    A.views.projecao = root => {
        const U = A.ui.proj, T = A.today(), mk = A.monthKey(T);
        const pr = A.projection(U.months, U.net), B = pr.buckets;
        const shown = B.filter(b => (b !== 'atraso' && b !== 'semdata' && b !== 'depois') || (U.extra && pr.tot[B.indexOf(b)] > 0) || (b === 'depois' && pr.tot[B.indexOf(b)] > 0));
        const at = b => B.indexOf(b);
        const total = pr.tot.reduce((a, b) => a + b, 0);
        const in30 = A.parcelList().filter(x => x.p.status !== 'pago' && x.p.due && x.p.due >= T && x.p.due <= A.addDays(T, 30)).reduce((a, x) => a + (U.net ? A.net(x.pay, x.p.amount) : x.p.amount), 0);
        let best = null; pr.keys.forEach(k => { if (!best || pr.tot[at(k)] > pr.tot[at(best)]) best = k; });

        root.innerHTML =
            '<div class="page-head"><div><h1>Projeção de recebimentos</h1><p class="muted">Parcelas de cartão, fiado e prazos combinados já entram nos meses que ainda não chegaram.</p></div></div>' +
            '<div class="toolbar"><label class="lbl-inline">Período<select class="input sm" data-chg="projMonths">' + [6, 12, 18, 24].map(n => '<option value="' + n + '" ' + (U.months === n ? 'selected' : '') + '>Próximos ' + n + ' meses</option>').join('') + '</select></label>' +
            '<label class="check"><input type="checkbox" data-chg="projNet" ' + (U.net ? 'checked' : '') + '><span>Descontar taxas das maquininhas</span></label>' +
            '<label class="check"><input type="checkbox" data-chg="projExtra" ' + (U.extra ? 'checked' : '') + '><span>Mostrar atrasados e sem data</span></label></div>' +
            '<div class="kpis k5">' +
            A.kpi('wallet', 'Total a receber', A.money(total), 'Tudo que está pendente' + (U.net ? ' (líquido de taxas)' : '')) +
            A.kpi('calendar', 'Próximos 30 dias', A.money(in30), 'Vencimentos até ' + A.fmtShort(A.addDays(T, 30))) +
            A.kpi('alert', 'Em atraso', A.money(pr.tot[at('atraso')]), pr.cnt[at('atraso')] + ' parcela(s) vencida(s)', pr.tot[at('atraso')] ? 'bad' : '') +
            A.kpi('tag', 'Sem data (a combinar)', A.money(pr.tot[at('semdata')]), pr.cnt[at('semdata')] + ' parcela(s) sem vencimento', 'amber') +
            A.kpi('trend', 'Maior mês', best && pr.tot[at(best)] ? A.money(pr.tot[at(best)]) : 'R$ 0,00', best && pr.tot[at(best)] ? esc(A.monthLong(best)) : 'Sem parcelas futuras') +
            '</div>' +
            '<section class="card"><div class="card-h"><h2>A receber por mês, por forma de pagamento</h2></div><div class="chart-box tall"><canvas id="ch-stack" role="img" aria-label="Valores a receber por mês, divididos por forma de pagamento. A tabela abaixo traz os mesmos números."></canvas></div></section>' +
            '<div class="grid2"><section class="card"><div class="card-h"><h2>Acumulado previsto</h2><span class="muted sm">quanto já entrou do que está pendente, mês a mês</span></div><div class="chart-box"><canvas id="ch-cum" role="img" aria-label="Valor acumulado previsto de recebimentos"></canvas></div></section>' +
            '<section class="card"><div class="card-h"><h2>Vendido, recebido e a receber</h2><span class="muted sm">5 meses atrás até 6 meses à frente</span></div><div class="chart-box"><canvas id="ch-vs" role="img" aria-label="Comparação mensal entre vendido, recebido e a receber"></canvas></div></section></div>' +
            '<section class="card"><div class="card-h"><h2>Mês a mês (tabela)</h2><button class="btn ghost sm" data-act="projCsv">' + ic('download') + 'Exportar CSV</button></div><div class="tbl proj-tbl"><div class="tr th"><span>Período</span><span class="num">Total</span><span class="num">Parcelas</span><span>Formas de pagamento</span><span></span></div>' +
            shown.map(b => {
                const i = at(b), chips = pr.order.filter(m => pr.by[m][i] > 0).map(m => '<span class="chip">' + A.dot(A.method(m).color) + esc(A.method(m).label) + ' <b>' + A.money(pr.by[m][i]) + '</b></span>').join('');
                const open = U.open === b;
                return '<div class="tr clickable ' + (open ? 'open' : '') + '" data-act="projToggle" data-b="' + b + '" tabindex="0" role="button" aria-expanded="' + open + '"><span><b>' + esc(b === 'atraso' || b === 'semdata' || b === 'depois' ? pr.label(b) : A.monthLong(b)) + '</b>' + (b === mk ? ' ' + A.badge('Mês atual', 'info') : '') + '</span><span class="num">' + A.money(pr.tot[i]) + '</span><span class="num">' + pr.cnt[i] + '</span><span class="chips">' + (chips || '<span class="muted">Nada previsto</span>') + '</span><span class="chev">' + ic('down') + '</span></div>' +
                    (open ? '<div class="tr-sub">' + (pr.items[b].length ? pr.items[b].slice().sort((x, y) => (x.p.due || '9').localeCompare(y.p.due || '9')).map(x => '<button class="mini-row" data-act="openSale" data-id="' + x.s.id + '"><span class="mini-ic" style="color:' + x.method.color + '">' + ic('card') + '</span><span class="mini-main"><b>' + esc(A.custName(x.s)) + '</b><small>' + esc(A.payLabel(x.pay)) + ', parcela ' + (x.i + 1) + ' de ' + x.n + ', venda ' + A.pad(x.s.number) + '</small></span><span class="mini-side"><b>' + A.money(x.p.amount) + '</b><small>' + esc(x.p.due ? A.fmtDate(x.p.due) : 'sem data') + '</small></span></button>').join('') : '<div class="muted pad">Sem parcelas neste período.</div>') + '</div>' : '');
            }).join('') + '</div></section>';

        /* empilhado por forma de pagamento */
        const lab = shown.map(pr.label);
        A.chart('ch-stack', {
            type: 'bar', data: {
                labels: lab, datasets: pr.order.map(m => ({ label: A.method(m).label, data: shown.map(b => pr.by[m][at(b)] / 100), backgroundColor: A.method(m).color, borderColor: '#0e1117', borderWidth: 2, borderRadius: 3, borderSkipped: false, maxBarThickness: 44, stack: 's' }))
            },
            options: { responsive: true, interaction: { mode: 'index', intersect: false }, scales: { x: { stacked: true, grid: { display: false }, border: { color: GRID } }, y: { stacked: true, beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: v => A.compact(v * 100), maxTicksLimit: 6 } } }, plugins: { legend: { position: 'bottom' }, tooltip: { itemSort: (a, b) => b.parsed.y - a.parsed.y, filter: c => c.parsed.y > 0, callbacks: { label: c => ' ' + c.dataset.label + ': ' + A.money(Math.round(c.parsed.y * 100)), footer: items => 'Total: ' + A.money(Math.round(items.reduce((a, c) => a + c.parsed.y, 0) * 100)) } } } }
        });
        /* acumulado */
        let acc = 0; const cum = shown.map(b => { acc += pr.tot[at(b)]; return acc / 100; });
        A.chart('ch-cum', { type: 'line', data: { labels: lab, datasets: [{ label: 'Acumulado previsto', data: cum, borderColor: BRAND, backgroundColor: 'rgba(59,130,246,.14)', fill: true, tension: .25, borderWidth: 2, pointRadius: 3, pointHoverRadius: 6, pointBackgroundColor: BRAND, pointBorderColor: '#0e1117', pointBorderWidth: 2 }] }, options: { responsive: true, interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, border: { color: GRID }, ticks: { maxTicksLimit: 8 } }, y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: v => A.compact(v * 100), maxTicksLimit: 5 } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' Acumulado: ' + A.money(Math.round(c.parsed.y * 100)) } } } } });
        /* vendido x recebido x a receber */
        const wk = []; for (let i = -5; i <= 6; i++) wk.push(A.addMonthKey(mk, i));
        const sold = wk.map(() => 0), rec = wk.map(() => 0), fut = wk.map(() => 0);
        A.activeSales().forEach(s => { const i = wk.indexOf(A.monthKey(s.date)); if (i >= 0) sold[i] += s.total; });
        A.parcelList().forEach(x => { const amt = U.net ? A.net(x.pay, x.p.amount) : x.p.amount; if (x.p.status === 'pago') { const i = wk.indexOf(A.monthKey(x.p.paidAt || x.p.due || T)); if (i >= 0) rec[i] += amt; } else if (x.p.due) { const i = wk.indexOf(A.monthKey(x.p.due)); if (i >= 0) fut[i] += amt; } });
        A.chart('ch-vs', { type: 'bar', data: { labels: wk.map(A.monthLabel), datasets: [{ label: 'Vendido', data: sold.map(v => v / 100), backgroundColor: '#8b93a7', borderRadius: 3, borderSkipped: 'bottom', maxBarThickness: 16 }, { label: 'Recebido', data: rec.map(v => v / 100), backgroundColor: BRAND, borderRadius: 3, borderSkipped: 'bottom', maxBarThickness: 16 }, { label: 'A receber', data: fut.map(v => v / 100), backgroundColor: 'rgba(59,130,246,.16)', borderColor: BRAND, borderWidth: 1.5, borderRadius: 3, borderSkipped: 'bottom', maxBarThickness: 16 }] }, options: { responsive: true, interaction: { mode: 'index', intersect: false }, scales: { x: { grid: { display: false }, border: { color: GRID } }, y: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { callback: v => A.compact(v * 100), maxTicksLimit: 5 } } }, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: c => ' ' + c.dataset.label + ': ' + A.money(Math.round(c.parsed.y * 100)) } } } } });
    };
    A.chg.projMonths = el => { A.ui.proj.months = +el.value; A.render(); };
    A.chg.projNet = el => { A.ui.proj.net = el.checked; A.render(); };
    A.chg.projExtra = el => { A.ui.proj.extra = el.checked; A.render(); };
    A.acts.projToggle = el => { const U = A.ui.proj; U.open = U.open === el.dataset.b ? null : el.dataset.b; const y = window.scrollY; A.render(); window.scrollTo(0, y); };
    A.acts.projCsv = () => {
        const pr = A.projection(A.ui.proj.months, A.ui.proj.net); const head = ['Periodo', 'Total'].concat(pr.order.map(m => A.method(m).label));
        const rows = pr.buckets.map((b, i) => [pr.label(b), (pr.tot[i] / 100).toFixed(2).replace('.', ',')].concat(pr.order.map(m => (pr.by[m][i] / 100).toFixed(2).replace('.', ','))));
        A.download('projecao-recebimentos.csv', '\ufeff' + [head].concat(rows).map(r => r.join(';')).join('\n'), 'text/csv');
    };
})();
