/* Vendas: lista, detalhes e editor de venda (itens, atendimento, pagamentos flexíveis) */
(function () {
    'use strict';
    const A = window.A, esc = A.esc, ic = A.ic;

    A.waLink = (phone, text) => { let d = A.digits(phone); if (!d) return ''; if (d.length <= 11) d = '55' + d; return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text); };

    /* ---------------- operações sobre parcelas (usadas também em Recebimentos) ---------------- */
    A.findParcel = (sid, gid, pid) => { const s = A.sale(sid); const pay = s && s.payments.find(p => p.id === gid); const p = pay && pay.parcels.find(x => x.id === pid); return { s, pay, p }; };
    A.receiveForm = (sid, gid, pid) => {
        const r = A.findParcel(sid, gid, pid); if (!r.p) return;
        A.form({
            title: 'Receber pagamento', submit: 'Confirmar recebimento',
            fields: [{ key: 'amount', label: 'Valor recebido', type: 'money' }, { key: 'date', label: 'Data do recebimento', type: 'date' }],
            values: { amount: r.p.amount, date: A.today() },
            extra: '<p class="muted sm pt">Parcela de ' + A.money(r.p.amount) + (r.p.due ? ' com vencimento em ' + A.fmtDate(r.p.due) : ' sem data de vencimento') + '. Se o cliente pagar só uma parte, o restante continua em aberto na mesma parcela.</p>',
            onSubmit: v => {
                if (v.amount <= 0) return 'Informe o valor recebido.';
                if (v.amount > r.p.amount) return 'O valor é maior que a parcela (' + A.money(r.p.amount) + '). Receba parcela por parcela ou ajuste a venda.';
                const date = v.date || A.today();
                if (v.amount === r.p.amount) { r.p.status = 'pago'; r.p.paidAt = date; }
                else { r.pay.parcels.splice(r.pay.parcels.indexOf(r.p), 0, { id: A.uid('p'), due: r.p.due, amount: v.amount, status: 'pago', paidAt: date }); r.p.amount -= v.amount; }
                A.save(); A.toast('Recebimento registrado.'); A.render();
            }
        });
    };
    A.reschedForm = (sid, gid, pid) => {
        const r = A.findParcel(sid, gid, pid); if (!r.p) return;
        A.form({
            title: 'Reagendar vencimento', fields: [{ key: 'due', label: 'Novo vencimento', type: 'date', hint: 'Deixe em branco para voltar a "sem data" (a combinar).' }],
            values: { due: r.p.due || '' },
            onSubmit: v => { r.p.due = v.due || null; A.save(); A.toast('Vencimento atualizado.'); A.render(); }
        });
    };
    A.acts.recv = el => A.receiveForm(el.dataset.s, el.dataset.g, el.dataset.p);
    A.acts.resched = el => A.reschedForm(el.dataset.s, el.dataset.g, el.dataset.p);
    A.acts.undoRecv = el => { const r = A.findParcel(el.dataset.s, el.dataset.g, el.dataset.p); if (!r.p) return; r.p.status = 'pendente'; r.p.paidAt = null; A.save(); A.toast('Recebimento desfeito.'); A.render(); };

    /* ---------------- lista de vendas ---------------- */
    A.ui.sales = A.ui.sales || { q: '', period: '30', ft: '', pay: '', met: '', expand: null, limit: 40 };
    function inPeriod(s, per) {
        const T = A.today(); if (per === 'all') return true; if (per === 'hoje') return s.date === T;
        if (per === 'mes') return A.monthKey(s.date) === A.monthKey(T); return s.date >= A.addDays(T, -(+per - 1));
    }
    A.views.vendas = root => {
        const U = A.ui.sales; if (A.ui.expand) { U.expand = A.ui.expand; U.period = 'all'; U.q = ''; U.ft = ''; U.pay = ''; U.met = ''; A.ui.expand = null; }
        const q = U.q.trim().toLowerCase();
        let list = A.db.sales.filter(s => inPeriod(s, U.period) && (!U.ft || s.fulfillment.type === U.ft) && (!U.met || s.payments.some(p => p.method === U.met)));
        if (U.pay) list = list.filter(s => A.saleFinance(s).state === U.pay);
        if (q) list = list.filter(s => (A.pad(s.number) + ' ' + s.number + ' ' + (s.customerName || '') + ' ' + s.items.map(i => i.name).join(' ') + ' ' + (s.tags || []).join(' ')).toLowerCase().indexOf(q) >= 0);
        list.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || b.number - a.number);
        const act = list.filter(s => !s.canceled); let tot = 0, paid = 0, open = 0; act.forEach(s => { const f = A.saleFinance(s); tot += s.total; paid += f.paid; open += f.open; });
        const opt = (v, cur, l) => '<option value="' + v + '" ' + (String(cur) === String(v) ? 'selected' : '') + '>' + esc(l) + '</option>';
        const shown = list.slice(0, U.limit);
        root.innerHTML =
            '<div class="page-head"><div><h1>Vendas</h1><p class="muted">Todas as vendas, com atendimento e situação do pagamento.</p></div><a class="btn primary" href="#/nova">' + ic('plus') + 'Nova venda</a></div>' +
            '<div class="kpis k4">' + A.kpi('list', 'Vendas no filtro', String(act.length), 'Ticket médio ' + A.money(act.length ? Math.round(tot / act.length) : 0)) + A.kpi('cash', 'Valor vendido', A.money(tot), 'Soma das vendas ativas') + A.kpi('wallet', 'Já recebido', A.money(paid), 'Pagamentos confirmados') + A.kpi('calendar', 'Em aberto', A.money(open), 'Ainda não recebido', open ? 'amber' : '') + '</div>' +
            '<div class="toolbar"><div class="search">' + ic('search') + '<input class="input" placeholder="Buscar por número, cliente, produto ou tag" value="' + esc(U.q) + '" data-inp="salesQ"></div>' +
            '<select class="input sm" data-chg="salesF" data-k="period">' + opt('hoje', U.period, 'Hoje') + opt('7', U.period, 'Últimos 7 dias') + opt('30', U.period, 'Últimos 30 dias') + opt('mes', U.period, 'Este mês') + opt('all', U.period, 'Todo o período') + '</select>' +
            '<select class="input sm" data-chg="salesF" data-k="ft">' + opt('', U.ft, 'Todos os atendimentos') + A.S().fulfillments.map(f => opt(f.id, U.ft, f.label)).join('') + '</select>' +
            '<select class="input sm" data-chg="salesF" data-k="pay">' + opt('', U.pay, 'Todas as situações') + Object.keys(A.PAYSTATE).map(k => opt(k, U.pay, A.PAYSTATE[k][0])).join('') + '</select>' +
            '<select class="input sm" data-chg="salesF" data-k="met">' + opt('', U.met, 'Todas as formas') + A.S().methods.map(m => opt(m.id, U.met, m.label)).join('') + '</select></div>' +
            '<div class="tbl sales-tbl"><div class="tr th"><span>Venda</span><span>Cliente</span><span>Atendimento</span><span>Pagamento</span><span class="num">Total</span><span>Situação</span><span></span></div>' +
            (shown.length ? shown.map(s => saleRow(s, U.expand === s.id)).join('') : A.empty('Nenhuma venda encontrada', 'Ajuste os filtros ou registre uma nova venda.')) + '</div>' +
            (list.length > shown.length ? '<div class="more"><button class="btn ghost" data-act="salesMore">Mostrar mais ' + Math.min(40, list.length - shown.length) + ' de ' + (list.length - shown.length) + '</button></div>' : '');
        if (U.expand) { const el = root.querySelector('[data-sid="' + U.expand + '"]'); if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 30); }
    };
    A.inp.salesQ = el => { A.ui.sales.q = el.value; A.ui.sales.limit = 40; clearTimeout(A._sq); const pos = el.selectionStart; A._sq = setTimeout(() => { A.render(); const i = document.querySelector('[data-inp=salesQ]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* ignora */ } } }, 220); };
    A.chg.salesF = el => { A.ui.sales[el.dataset.k] = el.value; A.ui.sales.limit = 40; A.render(); };
    A.acts.salesMore = () => { A.ui.sales.limit += 40; A.render(); };
    A.acts.saleToggle = el => { const U = A.ui.sales; U.expand = U.expand === el.dataset.id ? null : el.dataset.id; const y = window.scrollY; A.render(); window.scrollTo(0, y); };

    function saleRow(s, open) {
        const f = A.saleFinance(s), t = A.ftype(s.fulfillment.type), st = A.status(s.fulfillment.status);
        const chips = s.payments.map(p => '<span class="chip">' + A.dot(A.payColor(p)) + esc(A.payLabel(p)) + (p.kind === 'credit' && p.parcels.length > 1 ? ' ' + p.parcels.length + 'x' : '') + '</span>').join('');
        return '<div class="tr clickable srow ' + (open ? 'open ' : '') + (s.canceled ? 'dead' : '') + '" data-act="saleToggle" data-id="' + s.id + '" data-sid="' + s.id + '" tabindex="0" role="button" aria-expanded="' + open + '">' +
            '<span class="c-num"><b>' + A.pad(s.number) + '</b><small>' + A.fmtShort(s.date) + ' ' + esc(s.time || '') + '</small></span>' +
            '<span class="c-cust"><b>' + esc(A.custName(s)) + '</b><small>' + esc(s.items.length + (s.items.length === 1 ? ' item' : ' itens')) + '</small></span>' +
            '<span class="c-ft">' + ic(A.fIcon(s.fulfillment.type)) + '<span><b>' + esc(t.label) + '</b><small>' + esc(st.label) + '</small></span></span>' +
            '<span class="chips">' + chips + '</span>' +
            '<span class="num"><b>' + A.money(s.total) + '</b>' + (f.open && !s.canceled ? '<small>em aberto ' + A.money(f.open) + '</small>' : '') + '</span>' +
            '<span>' + A.payBadge(f.state) + '</span><span class="chev">' + ic('down') + '</span></div>' + (open ? saleDetail(s) : '');
    }

    function saleDetail(s) {
        const f = s.fulfillment, t = A.ftype(f.type), fin = A.saleFinance(s);
        const items = s.items.map(i => '<div class="drow"><span>' + esc(i.name) + '</span><span class="num muted">' + esc(String(i.qty).replace('.', ',')) + ' x ' + A.money(i.price) + '</span><span class="num"><b>' + A.money(A.itemTotal(i)) + '</b></span></div>').join('');
        const pays = s.payments.map(p => {
            const rows = p.parcels.map((q, i) => {
                const stt = A.parcelState(q), b = stt === 'pago' ? A.badge('Recebido ' + A.fmtShort(q.paidAt), 'ok') : stt === 'atrasado' ? A.badge('Atrasada', 'bad') : stt === 'semdata' ? A.badge('Sem data', 'warn') : A.badge('A vencer', 'mute');
                const a = 'data-s="' + s.id + '" data-g="' + p.id + '" data-p="' + q.id + '"';
                return '<div class="drow par"><span class="muted">' + (i + 1) + '/' + p.parcels.length + '</span><span>' + (q.due ? esc(A.fmtDate(q.due)) + ' <small class="muted">' + esc(A.relDays(q.due)) + '</small>' : '<span class="muted">Sem data (a combinar)</span>') + '</span><span class="num"><b>' + A.money(q.amount) + '</b></span><span>' + b + '</span><span class="acts">' +
                    (q.status === 'pago' ? '<button class="btn ghost xs" data-act="undoRecv" ' + a + '>' + ic('undo') + 'Desfazer</button>' : '<button class="btn primary xs" data-act="recv" ' + a + '>' + ic('check') + 'Receber</button><button class="btn ghost xs" data-act="resched" ' + a + '>' + ic('calendar') + 'Reagendar</button>') + '</span></div>';
            }).join('');
            return '<div class="pbox"><div class="pbox-h">' + A.dot(A.payColor(p)) + '<b>' + esc(A.payLabel(p)) + '</b><span class="muted">' + A.money(p.amount) + (p.fee ? ', taxa ' + String(p.fee).replace('.', ',') + '%' : '') + '</span>' + (p.note ? '<span class="muted sm">' + esc(p.note) + '</span>' : '') + '</div>' + rows + '</div>';
        }).join('');
        const sel = '<select class="input sm" data-chg="saleStatus" data-id="' + s.id + '">' + A.S().statuses.map(x => '<option value="' + x.id + '" ' + (x.id === f.status ? 'selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select>';
        const phone = s.customerPhone ? '<a class="btn ghost xs" target="_blank" rel="noopener" href="' + esc(A.waLink(s.customerPhone, 'Olá, ' + (s.customerName || '').split(' ')[0] + '! Aqui é da ' + A.S().store.name + ' sobre o seu pedido ' + A.pad(s.number) + '.')) + '">' + ic('chat') + 'WhatsApp</a>' : '';
        return '<div class="detail"><div class="d-grid">' +
            '<div><h4>Itens</h4>' + items + '<div class="drow tot"><span>Subtotal</span><span></span><span class="num">' + A.money(s.subtotal) + '</span></div>' + (s.discount ? '<div class="drow"><span>Desconto</span><span></span><span class="num">- ' + A.money(s.discount) + '</span></div>' : '') + (s.freight ? '<div class="drow"><span>Frete</span><span></span><span class="num">' + A.money(s.freight) + '</span></div>' : '') + '<div class="drow tot"><span><b>Total</b></span><span></span><span class="num"><b>' + A.money(s.total) + '</b></span></div></div>' +
            '<div><h4>Atendimento</h4><p class="kv"><span>Tipo</span><b>' + esc(t.label) + '</b></p>' + (f.date ? '<p class="kv"><span>Data prevista</span><b>' + esc(A.fmtDate(f.date) + (f.time ? ' às ' + f.time : '')) + '</b></p>' : '') + (f.address ? '<p class="kv"><span>Endereço</span><b>' + esc(f.address) + '</b></p>' : '') + (f.courier ? '<p class="kv"><span>Entregador</span><b>' + esc(f.courier) + '</b></p>' : '') + (f.note ? '<p class="kv"><span>Observação</span><b>' + esc(f.note) + '</b></p>' : '') + '<p class="kv"><span>Situação do pedido</span>' + sel + '</p>' + (f.type === 'entrega' && f.geo ? '<p><button class="btn ghost xs" data-act="saleOnMap" data-id="' + s.id + '">' + ic('pin') + 'Ver no mapa</button></p>' : '') +
            ((s.tags || []).length ? '<p class="tagline">' + s.tags.map(x => '<span class="tag">' + esc(x) + '</span>').join('') + '</p>' : '') + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '') + '</div></div>' +
            '<h4>Pagamentos <small class="muted">pago ' + A.money(fin.paid) + ', em aberto ' + A.money(fin.open) + '</small></h4>' + pays +
            '<div class="d-acts">' + phone + (s.canceled ? '<button class="btn ghost sm" data-act="saleReopen" data-id="' + s.id + '">' + ic('undo') + 'Reativar venda</button>' : '<a class="btn ghost sm" href="#/nova/' + s.id + '">' + ic('edit') + 'Editar venda</a><button class="btn ghost sm" data-act="saleCancel" data-id="' + s.id + '">Cancelar venda</button>') + '<button class="btn danger-ghost sm" data-act="saleDelete" data-id="' + s.id + '">' + ic('trash') + 'Excluir</button></div></div>';
    }
    A.chg.saleStatus = el => { const s = A.sale(el.dataset.id); if (!s) return; s.fulfillment.status = el.value; A.save(); A.toast('Situação do pedido atualizada.'); A.render(); };
    A.acts.saleOnMap = el => { A.ui.map = Object.assign(A.ui.map || {}, { focus: el.dataset.id }); A.go('entregas'); };
    A.acts.saleCancel = el => A.confirm({ title: 'Cancelar esta venda?', text: 'Ela deixa de entrar nos totais e nos recebimentos, e o estoque volta. Você pode reativar depois.', ok: 'Cancelar venda', danger: true, onOk: () => { const s = A.sale(el.dataset.id); A.applyStock(s, 1); s.canceled = true; A.save(); A.toast('Venda cancelada.'); A.render(); } });
    A.acts.saleReopen = el => { const s = A.sale(el.dataset.id); s.canceled = false; A.applyStock(s, -1); A.save(); A.toast('Venda reativada.'); A.render(); };
    A.acts.saleDelete = el => A.confirm({ title: 'Excluir esta venda?', text: 'A exclusão remove o registro de vez. Se só quer tirar dos totais, use "Cancelar venda".', ok: 'Excluir', danger: true, onOk: () => { const s = A.sale(el.dataset.id); A.applyStock(s, 1); A.db.sales = A.db.sales.filter(x => x.id !== s.id); A.ui.sales.expand = null; A.save(); A.toast('Venda excluída.'); A.render(); } });

    /* ---------------- editor de venda ---------------- */
    const D = () => A.draft;
    const blankItem = () => ({ id: A.uid('it'), name: '', qty: 1, price: 0, productId: '' });
    function newDraft() {
        return { id: '', number: 0, date: A.today(), time: new Date().toTimeString().slice(0, 5), customerId: '', customerName: '', customerPhone: '', saveCust: true, items: [blankItem()], discountMode: 'val', discountInput: '', freight: 0, fulfillment: { type: 'balcao', status: 'concluido', address: '', geo: null, date: '', time: '', courier: '', note: '' }, payments: [], tags: [], note: '' };
    }
    function draftFrom(s) {
        const d = JSON.parse(JSON.stringify(s)); d.saveCust = false; d.discountMode = 'val'; d.discountInput = s.discount ? A.moneyN(s.discount) : '';
        d.fulfillment = Object.assign({ status: '', address: '', geo: null, date: '', time: '', courier: '', note: '' }, d.fulfillment);
        d.payments.forEach(p => { p.manual = true; p.auto = false; p.n = p.parcels.length || 1; if (p.kind !== 'now' && p.parcels[0]) p.firstDue = p.parcels[0].due || ''; if (p.kind === 'now') p.received = p.parcels.every(q => q.status === 'pago'); });
        return d;
    }
    const matchCust = name => { const n = (name || '').trim().toLowerCase(); return n ? A.db.customers.find(c => c.name.toLowerCase() === n) : null; };
    const sumPay = () => D().payments.reduce((a, p) => a + (p.amount || 0), 0);

    A.views.nova = (root, args) => {
        const s = args[0] && A.sale(args[0]);
        A.draft = s ? draftFrom(s) : newDraft(); A.draft._editId = s ? s.id : '';
        A.views.beforeLeave = destroyEditorMap;
        root.innerHTML = '<div class="page-head"><div><h1>' + (s ? 'Editar venda ' + A.pad(s.number) : 'Nova venda') + '</h1><p class="muted">Nada aqui é obrigatório além dos itens. O que o sistema não previu você descreve em "Outra condição" ou em uma tag.</p></div><a class="btn ghost" href="#/vendas">Voltar</a></div>' +
            '<div class="editor"><div class="ed-main"><section class="card" id="ed-cust"></section><section class="card" id="ed-items"></section><section class="card" id="ed-atend"></section><section class="card" id="ed-pay"></section></div><aside class="ed-side"><section class="card" id="ed-sum"></section></aside></div>';
        ['cust', 'items', 'atend', 'pay', 'sum'].forEach(k => rerender(k, true));
        refreshSummary(true);
    };
    function rerender(k, quiet) {
        const el = document.getElementById('ed-' + k); if (!el) return;
        if (k === 'atend') destroyEditorMap();
        el.innerHTML = { cust: secCust, items: secItems, atend: secAtend, pay: secPay, sum: secSum }[k]();
        if (k === 'atend') initEditorMap();
        if (k === 'cust') updateCustInfo();
        refreshSummary(true);
    }

    /* cliente */
    function secCust() {
        const d = D();
        return '<div class="card-h"><h2>Cliente</h2><span class="muted sm">opcional para venda de balcão</span></div><div class="fgrid"><div class="fld"><label class="lbl" for="d-cname">Nome</label><input class="input" id="d-cname" list="dl-cust" autocomplete="off" placeholder="Cliente de balcão" value="' + esc(d.customerName) + '" data-inp="dCustName"></div>' +
            '<div class="fld"><label class="lbl" for="d-cphone">Telefone</label><input class="input" id="d-cphone" inputmode="tel" value="' + esc(d.customerPhone) + '" data-inp="dCustPhone"></div><div class="fld full" id="cust-info"></div></div>' +
            '<datalist id="dl-cust">' + A.db.customers.map(c => '<option value="' + esc(c.name) + '"></option>').join('') + '</datalist>';
    }
    function updateCustInfo() {
        const el = document.getElementById('cust-info'); if (!el) return; const d = D(), c = matchCust(d.customerName);
        if (c) { const b = A.custBalance(c.id); d.customerId = c.id; el.innerHTML = '<div class="note-box ' + (b.overdue ? 'bad' : '') + '">' + ic(b.overdue ? 'alert' : 'user') + '<span>Cliente cadastrado. ' + (b.open ? 'Saldo em aberto: <b>' + A.money(b.open) + '</b>' + (b.overdue ? ', sendo <b>' + A.money(b.overdue) + '</b> em atraso.' : '.') : 'Sem saldo em aberto.') + '</span></div>'; }
        else { d.customerId = ''; el.innerHTML = d.customerName.trim() ? '<label class="check"><input type="checkbox" data-chg="dSaveCust" ' + (d.saveCust ? 'checked' : '') + '><span>Cadastrar este cliente para as próximas vendas</span></label>' : ''; }
    }
    A.inp.dCustName = el => { const d = D(); d.customerName = el.value; const c = matchCust(el.value); if (c) { if (!d.customerPhone) { d.customerPhone = c.phone || ''; const ph = document.getElementById('d-cphone'); if (ph) ph.value = d.customerPhone; } applyCustAddress(c); } updateCustInfo(); };
    A.inp.dCustPhone = el => { D().customerPhone = el.value; };
    A.chg.dSaveCust = el => { D().saveCust = el.checked; };
    function applyCustAddress(c) {
        const f = D().fulfillment; if (!A.ftype(f.type).addr || f.address || !c.address) return;
        f.address = c.address; f.geo = c.geo || null; const i = document.getElementById('d-addr'); if (i) i.value = f.address; setEditorPin(f.geo, true); updateGeoInfo();
    }

    /* itens */
    function secItems() {
        const d = D();
        return '<div class="card-h"><h2>Itens</h2><button class="btn ghost sm" data-act="dAddItem">' + ic('plus') + 'Adicionar item</button></div><div class="itbl"><div class="irow ih"><span>Produto ou descrição</span><span>Qtd.</span><span>Preço unit.</span><span class="num">Subtotal</span><span></span></div>' +
            d.items.map(i => '<div class="irow" data-iid="' + i.id + '"><input class="input" list="dl-prod" autocomplete="off" placeholder="Digite um produto ou um item avulso" value="' + esc(i.name) + '" data-inp="dItemName" data-chg="dItemNameCh" aria-label="Produto"><input class="input" inputmode="decimal" value="' + esc(String(i.qty).replace('.', ',')) + '" data-inp="dItemQty" aria-label="Quantidade"><input class="input" inputmode="decimal" placeholder="0,00" value="' + (i.price ? A.moneyN(i.price) : '') + '" data-inp="dItemPrice" data-chg="fmtMoney" aria-label="Preço unitário"><span class="num isub">' + A.money(A.itemTotal(i)) + '</span><button class="icon-btn" data-act="dDelItem" aria-label="Remover item">' + ic('x') + '</button></div>').join('') + '</div>' +
            '<datalist id="dl-prod">' + A.db.products.map(p => '<option value="' + esc(p.name) + '">' + esc(A.money(p.price)) + '</option>').join('') + '</datalist><p class="hint pt">Não achou o produto? Digite qualquer descrição e o preço: vale como item avulso.</p>';
    }
    const itemOf = el => D().items.find(i => i.id === el.closest('[data-iid]').dataset.iid);
    function updateItemRow(el, i) { const r = el.closest('[data-iid]'); r.querySelector('.isub').textContent = A.money(A.itemTotal(i)); refreshSummary(); }
    A.inp.dItemName = el => { itemOf(el).name = el.value; };
    A.chg.dItemNameCh = el => {
        const i = itemOf(el), p = A.db.products.find(x => x.name.toLowerCase() === el.value.trim().toLowerCase());
        if (p) { i.productId = p.id; i.name = p.name; if (!i.price) { i.price = p.price; el.closest('[data-iid]').querySelectorAll('input')[2].value = A.moneyN(p.price); } } else i.productId = '';
        updateItemRow(el, i);
    };
    A.inp.dItemQty = el => { const i = itemOf(el); i.qty = A.parseNum(el.value); updateItemRow(el, i); };
    A.inp.dItemPrice = el => { const i = itemOf(el); i.price = A.parseMoney(el.value); updateItemRow(el, i); };
    A.acts.dAddItem = () => { D().items.push(blankItem()); rerender('items'); const r = document.querySelectorAll('#ed-items .irow:not(.ih) input')[(D().items.length - 1) * 3]; if (r) r.focus(); };
    A.acts.dDelItem = el => { const d = D(), id = el.closest('[data-iid]').dataset.iid; d.items = d.items.filter(i => i.id !== id); if (!d.items.length) d.items.push(blankItem()); rerender('items'); };

    /* atendimento */
    function secAtend() {
        const d = D(), f = d.fulfillment, t = A.ftype(f.type);
        const couriers = Array.from(new Set(['Rafael', 'Diego'].concat(A.db.sales.map(s => s.fulfillment.courier).filter(Boolean))));
        return '<div class="card-h"><h2>Atendimento</h2><span class="muted sm">como o cliente recebe o pedido</span></div><div class="ftypes">' +
            A.S().fulfillments.map(x => '<button type="button" class="ftype ' + (x.id === f.type ? 'on' : '') + '" data-act="dFtype" data-t="' + x.id + '" aria-pressed="' + (x.id === f.type) + '">' + ic(A.fIcon(x.id)) + '<b>' + esc(x.label) + '</b></button>').join('') + '</div><div class="fgrid">' +
            (t.schedule ? '<div class="fld"><label class="lbl" for="d-fdate">' + (t.freight ? 'Data da entrega' : 'Data prevista') + '</label><input class="input" type="date" id="d-fdate" value="' + esc(f.date) + '" data-chg="dFDate"></div><div class="fld"><label class="lbl" for="d-ftime">Horário</label><input class="input" type="time" id="d-ftime" value="' + esc(f.time) + '" data-chg="dFTime"></div>' : '') +
            '<div class="fld"><label class="lbl" for="d-fstatus">Situação do pedido</label><select class="input" id="d-fstatus" data-chg="dFStatus">' + A.S().statuses.map(x => '<option value="' + x.id + '" ' + (x.id === f.status ? 'selected' : '') + '>' + esc(x.label) + '</option>').join('') + '</select></div>' +
            (t.addr ? '<div class="fld"><label class="lbl" for="d-courier">Entregador</label><input class="input" id="d-courier" list="dl-courier" value="' + esc(f.courier) + '" placeholder="A definir" data-inp="dCourier"><datalist id="dl-courier">' + couriers.map(c => '<option value="' + esc(c) + '"></option>').join('') + '</datalist></div>' : '') +
            (t.addr ? '<div class="fld full"><label class="lbl" for="d-addr">Endereço de entrega</label><div class="inline"><input class="input" id="d-addr" value="' + esc(f.address) + '" placeholder="Rua, número, bairro" data-inp="dAddr"><button type="button" class="btn ghost" data-act="dGeocode">' + ic('search') + 'Buscar no mapa</button></div><small class="hint">A busca usa o OpenStreetMap. Se não achar, clique no mapa para marcar o ponto exato.</small></div><div class="fld full"><div id="ed-map" class="map mini"></div><div id="ed-geo" class="geo-info"></div></div>' : '') +
            '<div class="fld full"><label class="lbl" for="d-fnote">Observação do atendimento</label><input class="input" id="d-fnote" value="' + esc(f.note) + '" placeholder="Ex.: portão azul, ligar ao chegar" data-inp="dFNote"></div></div>';
    }
    A.acts.dFtype = el => {
        const d = D(), f = d.fulfillment, t = A.ftype(el.dataset.t); f.type = t.id; f.status = t.status || f.status;
        if (t.schedule && !f.date) f.date = A.today(); if (!t.schedule) { f.date = ''; f.time = ''; }
        if (!t.freight) d.freight = 0;
        const c = matchCust(d.customerName); if (t.addr && c && !f.address) { f.address = c.address || ''; f.geo = c.geo || null; }
        rerender('atend', true); rerender('sum', true); refreshSummary(true);
    };
    A.chg.dFDate = el => { D().fulfillment.date = el.value; }; A.chg.dFTime = el => { D().fulfillment.time = el.value; }; A.chg.dFStatus = el => { D().fulfillment.status = el.value; };
    A.inp.dCourier = el => { D().fulfillment.courier = el.value; }; A.inp.dFNote = el => { D().fulfillment.note = el.value; }; A.inp.dAddr = el => { D().fulfillment.address = el.value; };

    /* mapa do editor */
    let edMap = null, edPin = null;
    function destroyEditorMap() { if (edMap) { edMap.remove(); edMap = null; edPin = null; } }
    function initEditorMap() {
        const box = document.getElementById('ed-map'); if (!box || !window.L) { const g = document.getElementById('ed-geo'); if (g && !window.L) g.textContent = 'Mapa indisponível sem conexão. O endereço em texto continua valendo.'; return; }
        const st = A.S().store, geo = D().fulfillment.geo;
        edMap = L.map(box, { zoomControl: true, attributionControl: true }).setView(geo ? [geo.lat, geo.lng] : [st.lat, st.lng], geo ? 15 : 13);
        A.mk.tiles(edMap); A.mk.store(edMap); A.mk.rings(edMap);
        edMap.on('click', e => { D().fulfillment.geo = { lat: +e.latlng.lat.toFixed(5), lng: +e.latlng.lng.toFixed(5) }; setEditorPin(D().fulfillment.geo, false); updateGeoInfo(); });
        setEditorPin(geo, true); updateGeoInfo(); setTimeout(() => edMap && edMap.invalidateSize(), 60);
    }
    function setEditorPin(geo, fly) {
        if (!edMap) return; if (edPin) { edPin.remove(); edPin = null; } if (!geo) return;
        edPin = L.marker([geo.lat, geo.lng], { draggable: true, icon: A.mk.pin('#3b82f6', '') }).addTo(edMap);
        edPin.on('dragend', () => { const p = edPin.getLatLng(); D().fulfillment.geo = { lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5) }; updateGeoInfo(); });
        if (fly) edMap.setView([geo.lat, geo.lng], Math.max(edMap.getZoom(), 15));
    }
    function updateGeoInfo() {
        const el = document.getElementById('ed-geo'); if (!el) return; const g = D().fulfillment.geo, st = A.S().store;
        if (!g) { el.innerHTML = '<span class="muted">Ainda sem ponto no mapa. Clique no mapa para marcar o local da entrega.</span>'; return; }
        const km = A.km(st, g), fr = A.freightFor(km);
        el.innerHTML = '<span>' + ic('route') + 'A <b>' + A.fmtKm(km) + '</b> da loja, em linha reta.</span>' + (A.S().freightBands.length ? '<span>Frete sugerido: <b>' + A.money(fr.fee) + '</b>' + (fr.beyond ? ' (acima da última faixa)' : '') + '</span><button type="button" class="btn ghost xs" data-act="dApplyFreight" data-fee="' + fr.fee + '">Aplicar frete</button>' : '');
    }
    A.acts.dApplyFreight = el => { D().freight = +el.dataset.fee; const i = document.getElementById('d-freight'); if (i) i.value = A.moneyN(D().freight); refreshSummary(); A.toast('Frete aplicado: ' + A.money(D().freight)); };
    A.acts.dGeocode = async el => {
        const q = (D().fulfillment.address || '').trim(); if (!q) { A.toast('Digite o endereço antes de buscar.', 'err'); return; }
        el.disabled = true;
        try {
            const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&bounded=1&viewbox=-47.62,-4.86,-47.38,-5.04&q=' + encodeURIComponent(q + ', Açailândia, Maranhão');
            const r = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } }); const j = await r.json();
            if (j && j[0]) { D().fulfillment.geo = { lat: +(+j[0].lat).toFixed(5), lng: +(+j[0].lon).toFixed(5) }; setEditorPin(D().fulfillment.geo, true); updateGeoInfo(); A.toast('Endereço localizado. Confira o ponto no mapa.'); }
            else A.toast('Endereço não encontrado. Clique no mapa para marcar o local.', 'err');
        } catch (e) { A.toast('Não consegui buscar agora. Clique no mapa para marcar o local.', 'err'); }
        el.disabled = false;
    };

    /* pagamentos */
    function secPay() {
        const d = D(), methods = A.S().methods.filter(m => m.active !== false);
        return '<div class="card-h"><h2>Pagamento</h2><span class="muted sm">combine quantas formas precisar na mesma venda</span></div><div class="addpay">' +
            methods.map(m => '<button type="button" class="btn ghost" data-act="dAddPay" data-m="' + esc(m.id) + '">' + A.dot(m.color) + esc(m.label) + '</button>').join('') + '</div>' +
            (d.payments.length ? d.payments.map(payCard).join('') : '<div class="note-box">' + ic('wallet') + '<span>Nenhuma forma escolhida ainda. Escolha acima. Se salvar sem pagamento, o valor total fica como <b>A combinar</b>.</span></div>') + '<div id="pay-diff" class="pay-diff"></div>';
    }
    function payCard(p) {
        const methods = A.S().methods.filter(m => m.active !== false || m.id === p.method); const n = p.parcels.length;
        const per = n ? Math.round(p.amount / Math.max(1, n)) : 0; const first = p.parcels[0], last = p.parcels[n - 1];
        let ctl = '';
        if (p.kind === 'now') ctl = '<label class="check"><input type="checkbox" data-chg="dPayRecv" ' + (p.parcels.every(q => q.status === 'pago') ? 'checked' : '') + '><span>Recebido agora</span></label>';
        else ctl = '<div class="fld"><label class="lbl">Parcelas</label><select class="input sm" data-chg="dPayN">' + Array.from({ length: 24 }, (_, k) => '<option value="' + (k + 1) + '" ' + (k + 1 === n ? 'selected' : '') + '>' + (k + 1) + 'x</option>').join('') + '</select></div><div class="fld"><label class="lbl">' + (p.kind === 'credit' ? '1ª parcela em' : '1º vencimento') + '</label><input class="input sm" type="date" value="' + esc(p.firstDue || '') + '" data-chg="dPayFirst"></div>';
        const summary = p.kind === 'now' ? '' : '<span class="muted sm">' + (n > 1 ? n + 'x de ' + A.money(per) : A.money(p.amount)) + (first && first.due ? ', ' + A.fmtShort(first.due) + (n > 1 && last.due ? ' a ' + A.fmtShort(last.due) : '') : ', sem data definida (a combinar)') + '</span>';
        let rows = '';
        if (p._open) {
            const sum = p.parcels.reduce((a, q) => a + q.amount, 0);
            rows = '<div class="pars">' + p.parcels.map((q, i) => '<div class="prow" data-qid="' + q.id + '"><span class="muted">' + (i + 1) + '</span><input class="input sm" type="date" value="' + esc(q.due || '') + '" data-chg="dParDue" aria-label="Vencimento da parcela ' + (i + 1) + '"><input class="input sm" inputmode="decimal" value="' + A.moneyN(q.amount) + '" data-chg="dParAmt" aria-label="Valor da parcela ' + (i + 1) + '"><select class="input sm" data-chg="dParSt" aria-label="Situação da parcela ' + (i + 1) + '"><option value="pendente" ' + (q.status !== 'pago' ? 'selected' : '') + '>A receber</option><option value="pago" ' + (q.status === 'pago' ? 'selected' : '') + '>Recebida</option></select><button type="button" class="icon-btn" data-act="dParDel" aria-label="Remover parcela">' + ic('x') + '</button></div>').join('') +
                '<div class="prow-f"><button type="button" class="btn ghost xs" data-act="dParAdd">' + ic('plus') + 'Adicionar parcela</button>' + (p.manual ? '<button type="button" class="btn ghost xs" data-act="dParRedo">' + ic('reset') + 'Refazer pelo valor e nº</button>' : '') + '<span class="muted sm">Soma das parcelas: <b>' + A.money(sum) + '</b></span></div></div>';
        }
        return '<div class="pcard" data-pid="' + p.id + '"><div class="pc-h"><select class="input sm pm" data-chg="dPayMethod" aria-label="Forma de pagamento">' + methods.map(m => '<option value="' + esc(m.id) + '" ' + (m.id === p.method ? 'selected' : '') + '>' + esc(m.label) + '</option>').join('') + '</select><span class="pc-dot">' + A.dot(A.payColor(p)) + '</span>' +
            '<div class="fld amt"><label class="lbl">Valor</label><input class="input sm" inputmode="decimal" value="' + A.moneyN(p.amount) + '" data-inp="dPayAmt" data-chg="dPayAmtCh"></div>' + ctl + '<button type="button" class="icon-btn" data-act="dPayDel" aria-label="Remover forma de pagamento">' + ic('trash') + '</button></div>' +
            '<div class="pc-b"><div class="fld grow"><label class="lbl">Condição combinada ou observação</label><input class="input sm" value="' + esc(p.note) + '" placeholder="' + (p.method === 'outra' ? 'Descreva a condição (ex.: paga na colheita, troca por serviço)' : 'Opcional') + '" data-inp="dPayNote"></div><div class="pc-sum">' + summary + '<button type="button" class="btn ghost xs" data-act="dPayToggle">' + (p._open ? 'Ocultar parcelas' : 'Editar parcelas') + '</button></div></div>' + rows + (p.fee ? '<p class="hint">Taxa da forma de pagamento: ' + String(p.fee).replace('.', ',') + '%. Líquido estimado: ' + A.money(A.net(p, p.amount)) + '.</p>' : '') + '</div>';
    }
    const lineOf = el => D().payments.find(p => p.id === el.closest('[data-pid]').dataset.pid);
    const regen = p => { const keep = p.parcels.map(q => q.status); p.parcels = A.genParcels(p, D().date); if (p.kind !== 'now') { /* mantém recebimentos já marcados, na mesma ordem */ p.parcels.forEach((q, i) => { if (keep[i] === 'pago') { q.status = 'pago'; q.paidAt = A.today(); } }); } };
    A.acts.dAddPay = el => {
        const d = D(), rest = Math.max(0, A.calc(d).total - sumPay()); const p = A.newPay(el.dataset.m, rest, d.date); p.auto = !d.payments.length; d.payments.push(p); rerender('pay');
    };
    A.acts.dPayDel = el => { const d = D(), id = el.closest('[data-pid]').dataset.pid; d.payments = d.payments.filter(p => p.id !== id); rerender('pay'); };
    A.acts.dPayToggle = el => { const p = lineOf(el); p._open = !p._open; rerender('pay', true); };
    A.chg.dPayMethod = el => { const d = D(), p = lineOf(el), np = A.newPay(el.value, p.amount, d.date); np.note = p.note; np.auto = p.auto; d.payments[d.payments.indexOf(p)] = np; rerender('pay'); };
    A.inp.dPayAmt = el => { const p = lineOf(el); p.amount = A.parseMoney(el.value); p.auto = false; refreshSummary(true); };
    A.chg.dPayAmtCh = el => { const p = lineOf(el); p.amount = A.parseMoney(el.value); if (!p.manual) regen(p); rerender('pay'); };
    A.chg.dPayN = el => { const p = lineOf(el); p.n = +el.value; p.manual = false; regen(p); rerender('pay'); };
    A.chg.dPayFirst = el => { const p = lineOf(el); p.firstDue = el.value; p.manual = false; regen(p); rerender('pay'); };
    A.chg.dPayRecv = el => { const p = lineOf(el); p.received = el.checked; p.parcels.forEach(q => { q.status = el.checked ? 'pago' : 'pendente'; q.paidAt = el.checked ? D().date : null; }); rerender('pay', true); };
    A.inp.dPayNote = el => { lineOf(el).note = el.value; };
    const parcelOf = el => { const p = lineOf(el); return { p, q: p.parcels.find(x => x.id === el.closest('[data-qid]').dataset.qid) }; };
    const sync = p => { p.manual = true; p.amount = p.parcels.reduce((a, q) => a + q.amount, 0); p.n = p.parcels.length; p._open = true; rerender('pay'); };
    A.chg.dParDue = el => { const r = parcelOf(el); r.q.due = el.value || null; sync(r.p); };
    A.chg.dParAmt = el => { const r = parcelOf(el); r.q.amount = A.parseMoney(el.value); sync(r.p); };
    A.chg.dParSt = el => { const r = parcelOf(el); r.q.status = el.value; r.q.paidAt = el.value === 'pago' ? D().date : null; sync(r.p); };
    A.acts.dParDel = el => { const r = parcelOf(el); r.p.parcels = r.p.parcels.filter(x => x !== r.q); if (!r.p.parcels.length) r.p.parcels.push({ id: A.uid('p'), due: null, amount: 0, status: 'pendente', paidAt: null }); sync(r.p); };
    A.acts.dParAdd = el => { const p = lineOf(el), last = p.parcels[p.parcels.length - 1]; p.parcels.push({ id: A.uid('p'), due: last && last.due ? A.addMonths(last.due, 1) : null, amount: 0, status: 'pendente', paidAt: null }); sync(p); };
    A.acts.dParRedo = el => { const p = lineOf(el); p.manual = false; p.n = p.parcels.length; regen(p); p._open = true; rerender('pay'); };

    /* resumo lateral */
    function secSum() {
        const d = D(), t = A.ftype(d.fulfillment.type);
        return '<div class="card-h"><h2>Resumo</h2></div><div class="sum"><div class="sum-r"><span>Subtotal</span><b id="sum-sub">R$ 0,00</b></div>' +
            '<div class="sum-r"><span>Desconto</span><span class="sum-in"><select class="input xs" data-chg="dDiscMode" aria-label="Tipo de desconto"><option value="val" ' + (d.discountMode === 'val' ? 'selected' : '') + '>R$</option><option value="pct" ' + (d.discountMode === 'pct' ? 'selected' : '') + '>%</option></select><input class="input xs" id="d-disc" inputmode="decimal" value="' + esc(d.discountInput) + '" placeholder="0" data-inp="dDisc" aria-label="Desconto"></span></div>' +
            (t.freight || d.freight ? '<div class="sum-r"><span>Frete</span><span class="sum-in"><input class="input xs w" id="d-freight" inputmode="decimal" value="' + (d.freight ? A.moneyN(d.freight) : '') + '" placeholder="0,00" data-inp="dFreight" data-chg="fmtMoney" aria-label="Frete"></span></div>' : '') +
            '<div class="sum-total"><span>Total</span><b id="sum-total">R$ 0,00</b></div></div>' +
            '<div class="fld"><label class="lbl" for="d-date">Data da venda</label><input class="input" type="date" id="d-date" value="' + esc(d.date) + '" data-chg="dDate"><small class="hint">Pode ser uma data passada, para lançar vendas atrasadas.</small></div>' +
            '<div class="fld"><span class="lbl">Tags</span><div class="tagpick">' + A.S().tags.map(x => '<button type="button" class="tag ' + (d.tags.indexOf(x) >= 0 ? 'on' : '') + '" data-act="dTag" data-t="' + esc(x) + '" aria-pressed="' + (d.tags.indexOf(x) >= 0) + '">' + esc(x) + '</button>').join('') + d.tags.filter(x => A.S().tags.indexOf(x) < 0).map(x => '<button type="button" class="tag on" data-act="dTag" data-t="' + esc(x) + '" aria-pressed="true">' + esc(x) + '</button>').join('') + '</div><div class="inline"><input class="input sm" id="d-newtag" placeholder="Criar tag (ex.: Pago na colheita)"><button type="button" class="btn ghost sm" data-act="dNewTag">' + ic('plus') + '</button></div></div>' +
            '<div class="fld"><label class="lbl" for="d-note">Observação</label><textarea class="input" id="d-note" rows="3" data-inp="dNote" placeholder="Qualquer combinado com o cliente">' + esc(d.note) + '</textarea></div>' +
            '<button class="btn primary block" data-act="dSave">' + ic('check') + (d._editId ? 'Salvar alterações' : 'Concluir venda') + '</button><p class="form-err" id="d-err" role="alert" hidden></p>';
    }
    A.inp.dDisc = el => { D().discountInput = el.value; refreshSummary(); };
    A.chg.dDiscMode = el => { D().discountMode = el.value; refreshSummary(); };
    A.inp.dFreight = el => { D().freight = A.parseMoney(el.value); refreshSummary(); };
    A.chg.dDate = el => { const d = D(); d.date = el.value || A.today(); d.payments.forEach(p => { if (p.manual) return; if (p.kind === 'credit') p.firstDue = A.addDays(d.date, p.firstDays == null ? 30 : p.firstDays); regen(p); }); rerender('pay'); };
    A.inp.dNote = el => { D().note = el.value; };
    A.acts.dTag = el => { const d = D(), t = el.dataset.t, i = d.tags.indexOf(t); if (i >= 0) d.tags.splice(i, 1); else d.tags.push(t); rerender('sum', true); refreshSummary(true); };
    A.acts.dNewTag = () => { const i = document.getElementById('d-newtag'), v = i.value.trim(); if (!v) return; const d = D(); if (d.tags.indexOf(v) < 0) d.tags.push(v); if (A.S().tags.indexOf(v) < 0) A._newTags = (A._newTags || []).concat(v); rerender('sum', true); refreshSummary(true); };

    function refreshSummary(skipAuto) {
        const d = D(), c = A.calc(d);
        if (!skipAuto && d.payments.length === 1 && d.payments[0].auto && !d.payments[0].manual && d.payments[0].amount !== c.total) {
            const p = d.payments[0]; p.amount = c.total; regen(p); rerender('pay', true);
        }
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        set('sum-sub', A.money(c.sub)); set('sum-total', A.money(c.total));
        const dif = document.getElementById('pay-diff'); if (!dif) return;
        if (!d.payments.length) { dif.innerHTML = ''; return; }
        const diff = c.total - sumPay();
        dif.innerHTML = diff > 0 ? '<span class="t-warn">' + ic('alert') + 'Faltam <b>' + A.money(diff) + '</b> para completar o total. Se salvar assim, o restante entra como "A combinar".</span>' : diff < 0 ? '<span class="t-warn">' + ic('alert') + 'Os pagamentos passam do total em <b>' + A.money(-diff) + '</b>.</span><button type="button" class="btn ghost xs" data-act="dFixLast">Ajustar última linha</button>' : '<span class="t-ok">' + ic('check') + 'Pagamentos conferem com o total.</span>';
    }
    A.acts.dFixLast = () => { const d = D(), p = d.payments[d.payments.length - 1]; if (!p) return; p.amount = Math.max(0, A.calc(d).total - d.payments.slice(0, -1).reduce((a, x) => a + x.amount, 0)); p.auto = false; if (!p.manual) regen(p); rerender('pay'); };

    /* salvar */
    A.acts.dSave = () => {
        const d = D(), err = document.getElementById('d-err'); err.hidden = true;
        const items = d.items.filter(i => i.name.trim() || i.price).map(i => Object.assign({}, i, { name: i.name.trim() || 'Item avulso', qty: i.qty > 0 ? i.qty : 1 }));
        if (!items.length) { err.textContent = 'Adicione pelo menos um item (pode ser avulso, só com descrição e preço).'; err.hidden = false; return; }
        const c = A.calc(Object.assign({}, d, { items })); if (c.total <= 0) { err.textContent = 'O total da venda está zerado. Confira os preços.'; err.hidden = false; return; }
        const pays = d.payments.filter(p => p.amount > 0 || p.parcels.some(q => q.amount > 0));
        pays.forEach(p => { if (!p.manual) regen(p); delete p._open; });
        let notes = [];
        const paid = pays.reduce((a, p) => a + p.amount, 0);
        if (paid < c.total) {
            const rest = A.newPay('outra', c.total - paid, d.date); rest.note = pays.length ? 'Restante a combinar' : 'Pagamento a combinar'; rest.firstDue = ''; rest.parcels = A.genParcels(rest, d.date); pays.push(rest);
            if (d.tags.indexOf('A combinar') < 0) d.tags.push('A combinar'); notes.push('O valor sem forma definida ficou como "A combinar".');
        }
        pays.forEach(p => { const m = A.method(p.method); if (m.tag && d.tags.indexOf(m.tag) < 0) d.tags.push(m.tag); });
        (A._newTags || []).forEach(t => { if (A.S().tags.indexOf(t) < 0 && d.tags.indexOf(t) >= 0) A.S().tags.push(t); }); A._newTags = [];
        let cust = matchCust(d.customerName);
        if (!cust && d.customerName.trim() && d.saveCust) { cust = { id: A.uid('c'), name: d.customerName.trim(), phone: d.customerPhone.trim(), address: d.fulfillment.address || '', geo: d.fulfillment.geo || null, note: '' }; A.db.customers.push(cust); notes.push('Cliente cadastrado.'); }
        if (cust && !cust.phone && d.customerPhone) cust.phone = d.customerPhone; if (cust && !cust.address && d.fulfillment.address) { cust.address = d.fulfillment.address; cust.geo = d.fulfillment.geo; }
        const f = d.fulfillment, t = A.ftype(f.type);
        const rec = { id: d._editId || A.uid('v'), number: d.number, date: d.date, time: d.time, customerId: cust ? cust.id : '', customerName: d.customerName.trim(), customerPhone: d.customerPhone.trim(), items, subtotal: c.sub, discount: c.disc, freight: t.freight || d.freight ? c.fr : 0, total: c.total, fulfillment: { type: f.type, status: f.status, address: t.addr ? f.address : '', geo: t.addr ? f.geo : null, date: t.schedule ? f.date : '', time: t.schedule ? f.time : '', courier: t.addr ? f.courier : '', note: f.note }, payments: pays, tags: d.tags.slice(), note: d.note.trim(), canceled: false };
        if (d._editId) { const old = A.sale(d._editId); A.applyStock(old, 1); rec.canceled = old.canceled; rec.number = old.number; A.db.sales[A.db.sales.indexOf(old)] = rec; A.applyStock(rec, -1); }
        else { A.db.seq += 1; rec.number = A.db.seq; A.db.sales.push(rec); A.applyStock(rec, -1); }
        A.save(); A.toast('Venda ' + A.pad(rec.number) + ' ' + (d._editId ? 'atualizada' : 'registrada') + '. ' + notes.join(' ')); A.ui.expand = rec.id; A.go('vendas');
    };
})();
