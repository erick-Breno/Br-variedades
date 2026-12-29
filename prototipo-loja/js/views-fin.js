/* Recebimentos, Clientes, Produtos e Configurações */
(function () {
    'use strict';
    const A = window.A, esc = A.esc, ic = A.ic;
    A.slug = s => (String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item') + '-' + Math.random().toString(36).slice(2, 5);
    const opt = (v, cur, l) => '<option value="' + esc(v) + '" ' + (String(cur) === String(v) ? 'selected' : '') + '>' + esc(l) + '</option>';
    const first = n => String(n || '').split(' ')[0];

    /* ---------------- RECEBIMENTOS ---------------- */
    A.ui.recv = A.ui.recv || { tab: 'abertos', q: '', met: '', cust: '' };
    const custKey = s => s.customerId || (s.customerName ? 'n:' + s.customerName : '');
    A.views.recebimentos = root => {
        const U = A.ui.recv, T = A.today(), q = U.q.trim().toLowerCase();
        let all = A.parcelList().filter(x => (!U.met || x.pay.method === U.met) && (!U.cust || custKey(x.s) === U.cust) && (!q || (A.custName(x.s) + ' ' + A.pad(x.s.number)).toLowerCase().indexOf(q) >= 0));
        const pend = all.filter(x => x.p.status !== 'pago'), paid = all.filter(x => x.p.status === 'pago');
        const sum = a => a.reduce((t, x) => t + x.p.amount, 0);
        const over = pend.filter(x => A.parcelState(x.p) === 'atrasado'), nod = pend.filter(x => !x.p.due), wk = pend.filter(x => x.p.due && x.p.due >= T && x.p.due <= A.addDays(T, 7));
        const custName = U.cust ? (A.cust(U.cust) ? A.cust(U.cust).name : U.cust.replace(/^n:/, '')) : '';
        root.innerHTML = '<div class="page-head"><div><h1>Recebimentos</h1><p class="muted">Tudo que entra e tudo que ainda falta entrar: cartão, fiado, prazos e combinados.</p></div><button class="btn ghost" data-act="recvCsv">' + ic('download') + 'Exportar CSV</button></div>' +
            '<div class="kpis k4">' + A.kpi('wallet', 'Em aberto', A.money(sum(pend)), pend.length + ' parcela(s)') + A.kpi('alert', 'Em atraso', A.money(sum(over)), over.length + ' parcela(s)', over.length ? 'bad' : '') + A.kpi('calendar', 'Próximos 7 dias', A.money(sum(wk)), wk.length + ' parcela(s)') + A.kpi('tag', 'Sem data (a combinar)', A.money(sum(nod)), nod.length + ' parcela(s)', 'amber') + '</div>' +
            '<div class="tabs" role="tablist">' + [['abertos', 'A receber'], ['recebidos', 'Recebidos'], ['clientes', 'Por cliente']].map(t => '<button role="tab" aria-selected="' + (U.tab === t[0]) + '" class="tab ' + (U.tab === t[0] ? 'on' : '') + '" data-act="recvTab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
            '<div class="toolbar"><div class="search">' + ic('search') + '<input class="input" placeholder="Buscar por cliente ou número da venda" value="' + esc(U.q) + '" data-inp="recvQ"></div><select class="input sm" data-chg="recvMet"><option value="">Todas as formas</option>' + A.S().methods.map(m => opt(m.id, U.met, m.label)).join('') + '</select>' + (U.cust ? '<button class="chip-x" data-act="recvClearCust">' + esc(custName) + ' ' + ic('x') + '</button>' : '') + '</div>' +
            (U.tab === 'abertos' ? openTab(pend, T) : U.tab === 'recebidos' ? paidTab(paid) : custTab(pend));
    };
    A.inp.recvQ = el => { A.ui.recv.q = el.value; clearTimeout(A._rq); const pos = el.selectionStart; A._rq = setTimeout(() => { A.render(); const i = document.querySelector('[data-inp=recvQ]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* ignora */ } } }, 220); };
    A.chg.recvMet = el => { A.ui.recv.met = el.value; A.render(); };
    A.acts.recvTab = el => { A.ui.recv.tab = el.dataset.t; A.render(); };
    A.acts.recvClearCust = () => { A.ui.recv.cust = ''; A.render(); };

    function parcelRow(x, T) {
        const st = A.parcelState(x.p), a = 'data-s="' + x.s.id + '" data-g="' + x.pay.id + '" data-p="' + x.p.id + '"';
        const badge = st === 'pago' ? A.badge('Recebido ' + A.fmtShort(x.p.paidAt), 'ok') : st === 'atrasado' ? A.badge('Atrasada', 'bad') : st === 'semdata' ? A.badge('Sem data', 'warn') : A.badge('A vencer', 'mute');
        const msg = x.p.due ? 'Olá, ' + first(x.s.customerName) + '! Passando para lembrar do pagamento de ' + A.money(x.p.amount) + ' (' + A.payLabel(x.pay) + '), venda ' + A.pad(x.s.number) + ', com vencimento em ' + A.fmtDate(x.p.due) + '. Qualquer dúvida é só chamar. ' + A.S().store.name : 'Olá, ' + first(x.s.customerName) + '! Vamos combinar o pagamento de ' + A.money(x.p.amount) + ' da venda ' + A.pad(x.s.number) + '? ' + A.S().store.name;
        const wa = x.s.customerPhone && st !== 'pago' ? '<a class="btn ghost xs" target="_blank" rel="noopener" href="' + esc(A.waLink(x.s.customerPhone, msg)) + '" aria-label="Cobrar pelo WhatsApp">' + ic('chat') + 'Cobrar</a>' : '';
        return '<div class="tr rrow"><span><b>' + (x.p.due ? esc(A.fmtDate(x.p.due)) : 'Sem data') + '</b><small>' + esc(st === 'pago' ? 'pago em ' + A.fmtDate(x.p.paidAt) : A.relDays(x.p.due)) + '</small></span>' +
            '<span><b>' + esc(A.custName(x.s)) + '</b><small><button class="lnk" data-act="openSale" data-id="' + x.s.id + '">Venda ' + A.pad(x.s.number) + '</button></small></span>' +
            '<span class="c-m">' + A.dot(x.method.color) + '<span><b>' + esc(A.payLabel(x.pay)) + '</b><small>parcela ' + (x.i + 1) + ' de ' + x.n + '</small></span></span><span class="num"><b>' + A.money(x.p.amount) + '</b></span><span>' + badge + '</span><span class="acts">' +
            (st === 'pago' ? '<button class="btn ghost xs" data-act="undoRecv" ' + a + '>' + ic('undo') + 'Desfazer</button>' : '<button class="btn primary xs" data-act="recv" ' + a + '>' + ic('check') + 'Receber</button><button class="btn ghost xs" data-act="resched" ' + a + '>' + ic('calendar') + 'Reagendar</button>' + wa) + '</span></div>';
    }
    const head = '<div class="tr th"><span>Vencimento</span><span>Cliente</span><span>Forma</span><span class="num">Valor</span><span>Situação</span><span></span></div>';
    function openTab(pend, T) {
        const end = A.monthKey(T) + '-31'; const g = { atraso: [], hoje: [], semana: [], mes: [], depois: [], semdata: [] };
        pend.forEach(x => { const d = x.p.due; if (!d) g.semdata.push(x); else if (d < T) g.atraso.push(x); else if (d === T) g.hoje.push(x); else if (d <= A.addDays(T, 7)) g.semana.push(x); else if (d <= end) g.mes.push(x); else g.depois.push(x); });
        const L = { atraso: 'Em atraso', hoje: 'Vence hoje', semana: 'Próximos 7 dias', mes: 'Ainda neste mês', depois: 'Meses seguintes', semdata: 'Sem data (a combinar)' };
        const out = Object.keys(g).filter(k => g[k].length).map(k => { g[k].sort((a, b) => (a.p.due || '9').localeCompare(b.p.due || '9')); return '<div class="grp"><div class="grp-h"><b>' + L[k] + '</b><span class="muted sm">' + g[k].length + ' parcela(s), ' + A.money(g[k].reduce((t, x) => t + x.p.amount, 0)) + '</span></div><div class="tbl rec-tbl">' + g[k].slice(0, 60).map(x => parcelRow(x, T)).join('') + (g[k].length > 60 ? '<div class="muted pad sm">Mostrando 60 de ' + g[k].length + '. Use a busca para refinar.</div>' : '') + '</div></div>'; }).join('');
        return out || A.empty('Nada a receber com esse filtro', 'Todas as parcelas estão pagas.');
    }
    function paidTab(paid) {
        paid.sort((a, b) => (b.p.paidAt || '').localeCompare(a.p.paidAt || ''));
        return paid.length ? '<div class="tbl rec-tbl">' + head + paid.slice(0, 80).map(x => parcelRow(x, A.today())).join('') + '</div>' + (paid.length > 80 ? '<p class="muted sm pad">Mostrando os 80 mais recentes de ' + paid.length + '.</p>' : '') : A.empty('Nenhum recebimento registrado');
    }
    function custTab(pend) {
        const m = {}; pend.forEach(x => { const k = custKey(x.s) || 'balcao'; const o = m[k] = m[k] || { k, name: A.custName(x.s), phone: x.s.customerPhone, open: 0, over: 0, n: 0, nodate: 0 }; o.open += x.p.amount; o.n++; const st = A.parcelState(x.p); if (st === 'atrasado') o.over += x.p.amount; if (st === 'semdata') o.nodate += x.p.amount; });
        const rows = Object.keys(m).map(k => m[k]).sort((a, b) => (b.over - a.over) || (b.open - a.open));
        if (!rows.length) return A.empty('Ninguém com saldo em aberto');
        return '<div class="tbl cust-tbl"><div class="tr th"><span>Cliente</span><span class="num">Em aberto</span><span class="num">Em atraso</span><span class="num">Sem data</span><span class="num">Parcelas</span><span></span></div>' + rows.map(o => '<div class="tr"><span><b>' + esc(o.name) + '</b><small>' + esc(o.phone || 'sem telefone') + '</small></span><span class="num"><b>' + A.money(o.open) + '</b></span><span class="num ' + (o.over ? 't-bad' : '') + '">' + A.money(o.over) + '</span><span class="num">' + A.money(o.nodate) + '</span><span class="num">' + o.n + '</span><span class="acts"><button class="btn ghost xs" data-act="recvCust" data-k="' + esc(o.k) + '">Ver parcelas</button>' + (o.phone ? '<a class="btn ghost xs" target="_blank" rel="noopener" href="' + esc(A.waLink(o.phone, 'Olá, ' + first(o.name) + '! Aqui é da ' + A.S().store.name + '. Seu saldo em aberto é de ' + A.money(o.open) + '. Podemos combinar o pagamento?')) + '">' + ic('chat') + 'Cobrar</a>' : '') + '</span></div>').join('') + '</div>';
    }
    A.acts.recvCust = el => { A.ui.recv.cust = el.dataset.k; A.ui.recv.tab = 'abertos'; A.render(); };
    A.acts.recvCsv = () => {
        const U = A.ui.recv, rows = A.parcelList().map(x => [A.pad(x.s.number), A.custName(x.s), A.payLabel(x.pay), x.i + 1 + '/' + x.n, x.p.due || '', (x.p.amount / 100).toFixed(2).replace('.', ','), x.p.status === 'pago' ? 'Recebido' : 'A receber', x.p.paidAt || '']);
        A.download('recebimentos.csv', '\ufeff' + [['Venda', 'Cliente', 'Forma', 'Parcela', 'Vencimento', 'Valor', 'Situacao', 'Recebido em']].concat(rows).map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n'), 'text/csv');
    };

    /* ---------------- CLIENTES ---------------- */
    A.ui.cq = A.ui.cq || '';
    A.views.clientes = root => {
        const q = A.ui.cq.trim().toLowerCase(); const list = A.db.customers.filter(c => !q || (c.name + ' ' + (c.phone || '') + ' ' + (c.address || '')).toLowerCase().indexOf(q) >= 0).map(c => ({ c, b: A.custBalance(c.id) })).sort((a, b) => a.c.name.localeCompare(b.c.name));
        root.innerHTML = '<div class="page-head"><div><h1>Clientes</h1><p class="muted">Cadastro simples. O cliente também pode ser criado direto na venda.</p></div><button class="btn primary" data-act="custNew">' + ic('plus') + 'Novo cliente</button></div>' +
            '<div class="toolbar"><div class="search">' + ic('search') + '<input class="input" placeholder="Buscar por nome, telefone ou endereço" value="' + esc(A.ui.cq) + '" data-inp="custQ"></div></div>' +
            '<div class="tbl cust-tbl2"><div class="tr th"><span>Cliente</span><span>Endereço</span><span class="num">Compras</span><span class="num">Em aberto</span><span class="num">Em atraso</span><span></span></div>' +
            (list.length ? list.map(o => '<div class="tr"><span><b>' + esc(o.c.name) + '</b><small>' + esc(o.c.phone || 'sem telefone') + '</small></span><span class="muted">' + esc(o.c.address || '-') + '</span><span class="num">' + A.money(o.b.bought) + '</span><span class="num">' + (o.b.open ? '<b>' + A.money(o.b.open) + '</b>' : '<span class="muted">-</span>') + '</span><span class="num ' + (o.b.overdue ? 't-bad' : '') + '">' + (o.b.overdue ? A.money(o.b.overdue) : '-') + '</span><span class="acts">' + (o.b.open ? '<button class="btn ghost xs" data-act="custRecv" data-id="' + o.c.id + '">Parcelas</button>' : '') + '<button class="btn ghost xs" data-act="custEdit" data-id="' + o.c.id + '">' + ic('edit') + 'Editar</button></span></div>').join('') : A.empty('Nenhum cliente encontrado')) + '</div>';
    };
    A.inp.custQ = el => { A.ui.cq = el.value; clearTimeout(A._cq); const pos = el.selectionStart; A._cq = setTimeout(() => { A.render(); const i = document.querySelector('[data-inp=custQ]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* ignora */ } } }, 220); };
    function custForm(c) {
        const edit = !!c; c = c || { name: '', phone: '', address: '', note: '' };
        A.form({
            title: edit ? 'Editar cliente' : 'Novo cliente', values: c, fields: [{ key: 'name', label: 'Nome', type: 'text', full: true }, { key: 'phone', label: 'Telefone (WhatsApp)', type: 'text' }, { key: 'address', label: 'Endereço', type: 'text', full: true }, { key: 'note', label: 'Observação', type: 'textarea', full: true }],
            danger: edit ? { label: 'Excluir cliente', onClick: () => A.confirm({ title: 'Excluir ' + c.name + '?', text: 'As vendas dele continuam no histórico, só sem vínculo com o cadastro.', ok: 'Excluir', danger: true, onOk: () => { A.db.sales.forEach(s => { if (s.customerId === c.id) s.customerId = ''; }); A.db.customers = A.db.customers.filter(x => x !== c); A.save(); A.toast('Cliente excluído.'); A.render(); } }) } : null,
            onSubmit: v => { if (!v.name) return 'Informe o nome do cliente.'; if (edit) { if (v.address !== c.address) c.geo = null; Object.assign(c, v); A.db.sales.forEach(s => { if (s.customerId === c.id) { s.customerName = c.name; s.customerPhone = c.phone; } }); } else A.db.customers.push(Object.assign({ id: A.uid('c'), geo: null }, v)); A.save(); A.toast('Cliente salvo.'); A.render(); }
        });
    }
    A.acts.custNew = () => custForm(); A.acts.custEdit = el => custForm(A.cust(el.dataset.id));

    /* ---------------- PRODUTOS ---------------- */
    A.ui.pq = A.ui.pq || '';
    A.views.produtos = root => {
        const q = A.ui.pq.trim().toLowerCase(); const list = A.db.products.filter(p => !q || (p.name + ' ' + p.sku).toLowerCase().indexOf(q) >= 0).sort((a, b) => a.name.localeCompare(b.name));
        root.innerHTML = '<div class="page-head"><div><h1>Produtos</h1><p class="muted">Catálogo opcional: a venda também aceita itens avulsos. O estoque nunca bloqueia uma venda.</p></div><button class="btn primary" data-act="prodNew">' + ic('plus') + 'Novo produto</button></div>' +
            '<div class="toolbar"><div class="search">' + ic('search') + '<input class="input" placeholder="Buscar por nome ou código" value="' + esc(A.ui.pq) + '" data-inp="prodQ"></div></div>' +
            '<div class="tbl prod-tbl"><div class="tr th"><span>Produto</span><span class="num">Preço</span><span class="num">Custo</span><span class="num">Margem</span><span class="num">Estoque</span><span></span></div>' +
            (list.length ? list.map(p => { const mg = p.price && p.cost ? Math.round((p.price - p.cost) / p.price * 100) : null, low = p.stock !== '' && p.stock != null && p.stock <= 5; return '<div class="tr"><span><b>' + esc(p.name) + '</b><small>' + esc(p.sku || 'sem código') + '</small></span><span class="num">' + A.money(p.price) + '</span><span class="num muted">' + (p.cost ? A.money(p.cost) : '-') + '</span><span class="num">' + (mg == null ? '-' : mg + '%') + '</span><span class="num">' + (p.stock === '' || p.stock == null ? '<span class="muted">sem controle</span>' : (low ? A.badge(p.stock < 0 ? 'Negativo: ' + p.stock : 'Baixo: ' + p.stock, p.stock < 0 ? 'bad' : 'warn') : '<b>' + p.stock + '</b>')) + '</span><span class="acts"><button class="btn ghost xs" data-act="prodEdit" data-id="' + p.id + '">' + ic('edit') + 'Editar</button></span></div>'; }).join('') : A.empty('Nenhum produto encontrado')) + '</div>';
    };
    A.inp.prodQ = el => { A.ui.pq = el.value; clearTimeout(A._pq); const pos = el.selectionStart; A._pq = setTimeout(() => { A.render(); const i = document.querySelector('[data-inp=prodQ]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* ignora */ } } }, 220); };
    function prodForm(p) {
        const edit = !!p; p = p || { name: '', sku: '', price: 0, cost: 0, stock: '' };
        A.form({
            title: edit ? 'Editar produto' : 'Novo produto', values: p, fields: [{ key: 'name', label: 'Nome', type: 'text', full: true }, { key: 'sku', label: 'Código', type: 'text' }, { key: 'stock', label: 'Estoque (vazio = sem controle)', type: 'number' }, { key: 'price', label: 'Preço de venda', type: 'money' }, { key: 'cost', label: 'Custo', type: 'money' }],
            danger: edit ? { label: 'Excluir produto', onClick: () => A.confirm({ title: 'Excluir ' + p.name + '?', text: 'As vendas antigas mantêm o nome e o preço do item.', ok: 'Excluir', danger: true, onOk: () => { A.db.products = A.db.products.filter(x => x !== p); A.save(); A.toast('Produto excluído.'); A.render(); } }) } : null,
            onSubmit: v => { if (!v.name) return 'Informe o nome do produto.'; const raw = document.getElementById('f_stock').value.trim(); v.stock = raw === '' ? '' : Math.round(v.stock); if (edit) Object.assign(p, v); else A.db.products.push(Object.assign({ id: A.uid('pr') }, v)); A.save(); A.toast('Produto salvo.'); A.render(); }
        });
    }
    A.acts.prodNew = () => prodForm(); A.acts.prodEdit = el => prodForm(A.prod(el.dataset.id));

    /* ---------------- CONFIGURAÇÕES ---------------- */
    const used = {
        methods: id => A.db.sales.some(s => s.payments.some(p => p.method === id)),
        fulfillments: id => A.db.sales.some(s => s.fulfillment.type === id),
        statuses: id => A.db.sales.some(s => s.fulfillment.status === id)
    };
    const REG = {
        methods: {
            title: 'forma de pagamento', blank: () => ({ id: '', label: '', kind: 'later', fee: 0, firstDays: 30, color: '#e76624', tag: '', active: true }),
            fields: () => [{ key: 'label', label: 'Nome', type: 'text', full: true }, { key: 'kind', label: 'Como funciona', type: 'select', full: true, options: Object.keys(A.KINDS).map(k => ({ v: k, l: A.KINDS[k] })), hint: 'Define o comportamento padrão. Dá para editar as parcelas de qualquer venda depois.' }, { key: 'fee', label: 'Taxa (%)', type: 'number', hint: 'Usada para estimar o líquido.' }, { key: 'firstDays', label: 'Dias até o 1º recebimento', type: 'number' }, { key: 'color', label: 'Cor nos gráficos', type: 'color' }, { key: 'tag', label: 'Tag automática na venda', type: 'text', ph: 'Ex.: Fiado' }, { key: 'active', label: 'Disponível para escolher nas vendas', type: 'check', full: true }]
        },
        fulfillments: {
            title: 'tipo de atendimento', blank: () => ({ id: '', label: '', status: 'novo', addr: false, schedule: false, freight: false }),
            fields: () => [{ key: 'label', label: 'Nome', type: 'text', full: true }, { key: 'status', label: 'Situação inicial do pedido', type: 'select', full: true, options: A.S().statuses.map(s => ({ v: s.id, l: s.label })) }, { key: 'schedule', label: 'Pede data e horário', type: 'check', full: true }, { key: 'addr', label: 'Pede endereço e aparece no mapa de entregas', type: 'check', full: true }, { key: 'freight', label: 'Cobra frete', type: 'check', full: true }]
        },
        statuses: { title: 'situação de pedido', blank: () => ({ id: '', label: '', done: false }), fields: () => [{ key: 'label', label: 'Nome', type: 'text', full: true }, { key: 'done', label: 'Conta como concluído (sai das listas de pendentes)', type: 'check', full: true }] },
        freightBands: { title: 'faixa de frete', blank: () => ({ km: 3, fee: 600 }), fields: () => [{ key: 'km', label: 'Até quantos km', type: 'number' }, { key: 'fee', label: 'Valor do frete', type: 'money' }] }
    };
    function cfgForm(kind, ref) {
        const R = REG[kind], list = A.S()[kind], item = ref == null ? null : list[+ref] || list.find(x => x.id === ref);
        const edit = !!item; const vals = edit ? item : R.blank();
        A.form({
            title: (edit ? 'Editar ' : 'Nova ') + R.title, values: vals, fields: R.fields(),
            danger: edit && list.length > 1 ? { label: 'Excluir', onClick: () => { if (used[kind] && used[kind](item.id)) { A.toast('Já existe venda usando este item. Para tirar de uso, desative ou renomeie.', 'err'); return; } list.splice(list.indexOf(item), 1); A.save(); A.toast('Removido.'); A.render(); } } : null,
            onSubmit: v => {
                if (kind !== 'freightBands' && !v.label) return 'Informe o nome.'; if (kind === 'freightBands' && !(v.km > 0)) return 'Informe os km.';
                if (kind === 'methods') { v.fee = Math.max(0, v.fee || 0); v.firstDays = Math.max(0, Math.round(v.firstDays || 0)); }
                if (edit) Object.assign(item, v); else { if (kind !== 'freightBands') v.id = A.slug(v.label); list.push(v); }
                if (kind === 'methods' && v.tag && A.S().tags.indexOf(v.tag) < 0) A.S().tags.push(v.tag);
                A.save(); A.toast('Configuração salva.'); A.render();
            }
        });
    }
    A.acts.cfgNew = el => cfgForm(el.dataset.k, null);
    A.acts.cfgEdit = el => cfgForm(el.dataset.k, el.dataset.id);

    A.views.config = root => {
        const S = A.S(), row = (k, id, main, sub) => '<div class="cfg-row"><div>' + main + (sub ? '<small>' + sub + '</small>' : '') + '</div><button class="btn ghost xs" data-act="cfgEdit" data-k="' + k + '" data-id="' + esc(id) + '">' + ic('edit') + 'Editar</button></div>';
        const sec = (t, d, k, body, addLabel) => '<section class="card cfg"><div class="card-h"><div><h2>' + t + '</h2><p class="muted sm">' + d + '</p></div>' + (k ? '<button class="btn ghost sm" data-act="cfgNew" data-k="' + k + '">' + ic('plus') + addLabel + '</button>' : '') + '</div>' + body + '</section>';
        root.innerHTML = '<div class="page-head"><div><h1>Configurações</h1><p class="muted">Tudo aqui é editável. Se o seu cliente tiver uma condição nova, crie e use na hora.</p></div></div>' +
            sec('Loja', 'Nome e ponto de partida das entregas no mapa.', '', '<div class="cfg-row"><div><b>' + esc(S.store.name) + '</b><small>' + esc(S.store.address) + '. Coordenadas: ' + S.store.lat + ', ' + S.store.lng + '</small></div><button class="btn ghost xs" data-act="storeEdit">' + ic('edit') + 'Editar</button></div>') +
            sec('Formas de pagamento', 'Pix, cartão, parcelamento, fiado e qualquer outra condição. Cada uma pode ter taxa, prazo e tag próprios.', 'methods', S.methods.map(m => row('methods', m.id, A.dot(m.color) + '<b>' + esc(m.label) + '</b>' + (m.active === false ? ' ' + A.badge('Desativada', 'dead') : ''), esc(A.KINDS[m.kind] || m.kind) + (m.fee ? ', taxa ' + String(m.fee).replace('.', ',') + '%' : '') + (m.tag ? ', tag "' + esc(m.tag) + '"' : ''))).join(''), 'Nova forma') +
            sec('Tipos de atendimento', 'Como o cliente recebe: na hora, retirando depois, entrega, ou algo que só a sua loja faz.', 'fulfillments', S.fulfillments.map(f => row('fulfillments', f.id, '<b>' + esc(f.label) + '</b>', [f.schedule ? 'pede data' : '', f.addr ? 'endereço e mapa' : '', f.freight ? 'frete' : ''].filter(Boolean).join(', ') || 'sem campos extras')).join(''), 'Novo tipo') +
            sec('Faixas de frete por distância', 'Sugestão automática de frete pela distância em linha reta até a loja. Você sempre pode digitar outro valor.', 'freightBands', S.freightBands.slice().sort((a, b) => a.km - b.km).map(b => row('freightBands', String(S.freightBands.indexOf(b)), '<b>Até ' + b.km + ' km</b>', A.money(b.fee))).join('') || '<p class="muted">Nenhuma faixa. O frete fica por sua conta em cada venda.</p>', 'Nova faixa') +
            sec('Situações do pedido', 'Etapas que aparecem em vendas e entregas.', 'statuses', S.statuses.map(s => row('statuses', s.id, '<b>' + esc(s.label) + '</b>', s.done ? 'conta como concluído' : '')).join(''), 'Nova situação') +
            sec('Tags de venda', 'Rótulos livres para marcar condições combinadas (ex.: Fiado, Encomenda).', '', '<div class="tagpick">' + S.tags.map(t => '<span class="tag on">' + esc(t) + '<button class="tag-x" data-act="tagDel" data-t="' + esc(t) + '" aria-label="Remover tag ' + esc(t) + '">' + ic('x') + '</button></span>').join('') + '</div><div class="inline pt"><input class="input sm" id="cfg-tag" placeholder="Nova tag"><button class="btn ghost sm" data-act="tagAdd">' + ic('plus') + 'Adicionar</button></div>') +
            sec('Dados', 'Este protótipo guarda tudo neste navegador. Faça backup antes de limpar.', '', '<div class="cfg-actions"><button class="btn ghost" data-act="dataExport">' + ic('download') + 'Exportar backup (JSON)</button><label class="btn ghost file">' + ic('upload') + 'Importar backup<input type="file" accept=".json,application/json" data-chg="dataImport" hidden></label><button class="btn ghost" data-act="dataSeed">' + ic('reset') + 'Restaurar dados de exemplo</button><button class="btn danger-ghost" data-act="dataClear">' + ic('trash') + 'Começar do zero</button></div>');
    };
    A.acts.storeEdit = () => { const st = A.S().store; A.form({ title: 'Dados da loja', values: st, fields: [{ key: 'name', label: 'Nome da loja', type: 'text', full: true }, { key: 'address', label: 'Endereço', type: 'text', full: true }, { key: 'lat', label: 'Latitude', type: 'text', hint: 'Ex.: -4.94563' }, { key: 'lng', label: 'Longitude', type: 'text', hint: 'Ex.: -47.50076' }], onSubmit: v => { const la = parseFloat(String(v.lat).replace(',', '.')), ln = parseFloat(String(v.lng).replace(',', '.')); if (!v.name) return 'Informe o nome.'; if (!isFinite(la) || !isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) return 'Coordenadas inválidas.'; Object.assign(st, { name: v.name, address: v.address, lat: la, lng: ln }); A.save(); A.toast('Loja atualizada.'); A.render(); } }); };
    A.acts.tagAdd = () => { const i = document.getElementById('cfg-tag'), v = i.value.trim(); if (!v) return; if (A.S().tags.indexOf(v) < 0) A.S().tags.push(v); A.save(); A.render(); };
    A.acts.tagDel = el => { const t = el.dataset.t; A.S().tags = A.S().tags.filter(x => x !== t); A.save(); A.render(); };
    A.acts.dataExport = () => A.download('loja-backup-' + A.today() + '.json', A.exportJson(), 'application/json');
    A.chg.dataImport = el => { const f = el.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { A.importJson(r.result); A.toast('Backup importado.'); A.render(); } catch (e) { A.toast(e.message || 'Arquivo inválido.', 'err'); } }; r.readAsText(f); };
    A.acts.dataSeed = () => A.confirm({ title: 'Restaurar dados de exemplo?', text: 'Isso substitui tudo o que está salvo neste navegador por dados de demonstração.', ok: 'Restaurar', danger: true, onOk: () => { A.reset(); A.toast('Dados de exemplo restaurados.'); A.render(); } });
    A.acts.dataClear = () => A.confirm({ title: 'Começar do zero?', text: 'Apaga vendas, clientes e produtos deste navegador e mantém só as configurações. Exporte um backup antes, se precisar.', ok: 'Apagar tudo', danger: true, onOk: () => { A.db.sales = []; A.db.customers = []; A.db.products = []; A.db.seq = 1000; A.save(); A.toast('Tudo limpo.'); A.render(); } });
})();
