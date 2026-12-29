/* Protótipo de gestão de loja: núcleo (utilitários, dados, cálculos, dados de exemplo) */
(function () {
    'use strict';
    const A = window.A = { acts: {}, chg: {}, inp: {}, views: {}, ui: {}, charts: [] };
    A.LS = 'loja_proto_v1';

    /* ---------- utilitários ---------- */
    A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    A.uid = (p) => (p || 'i') + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
    const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    const num2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    A.money = c => brl.format((c || 0) / 100).replace(/\u00a0/g, ' ');
    A.moneyN = c => num2.format((c || 0) / 100);
    A.compact = c => { const v = (c || 0) / 100; if (Math.abs(v) >= 1e6) return 'R$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' mi'; if (Math.abs(v) >= 1e4) return 'R$ ' + Math.round(v / 1e3) + ' mil'; if (Math.abs(v) >= 1e3) return 'R$ ' + (v / 1e3).toFixed(1).replace('.', ',') + ' mil'; return 'R$ ' + Math.round(v); };
    A.parseMoney = v => {
        let s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
        if (!s) return 0;
        const neg = s[0] === '-'; s = s.replace(/-/g, '');
        if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
        else { const p = s.split('.'); if (p.length > 2) s = p.join(''); else if (p.length === 2 && p[1].length === 3) s = p.join(''); }
        const n = Math.round(parseFloat(s || '0') * 100) || 0;
        return neg ? -n : n;
    };
    A.parseNum = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
    A.iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    A.today = () => A.iso(new Date());
    A.parseDate = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
    A.addDays = (s, n) => { const d = A.parseDate(s); d.setDate(d.getDate() + n); return A.iso(d); };
    A.addMonths = (s, n) => { const d = A.parseDate(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return A.iso(d); };
    A.diffDays = (a, b) => Math.round((A.parseDate(a) - A.parseDate(b)) / 864e5);
    A.fmtDate = s => s ? s.split('-').reverse().join('/') : '';
    A.fmtShort = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
    const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    A.monthKey = s => s.slice(0, 7);
    A.monthLabel = k => MES[+k.slice(5, 7) - 1] + '/' + k.slice(2, 4);
    A.monthLong = k => MESL[+k.slice(5, 7) - 1] + ' de ' + k.slice(0, 4);
    A.addMonthKey = (k, n) => A.monthKey(A.addMonths(k + '-01', n));
    A.relDays = s => { if (!s) return ''; const d = A.diffDays(s, A.today()); if (d === 0) return 'hoje'; if (d === 1) return 'amanhã'; if (d === -1) return 'ontem'; return d > 0 ? 'em ' + d + ' dias' : 'há ' + (-d) + ' dias'; };
    A.pad = (n, w) => String(n).padStart(w || 4, '0');
    A.digits = s => String(s || '').replace(/\D/g, '');
    A.km = (a, b) => {
        const R = 6371, r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(h));
    };
    A.fmtKm = k => (k < 10 ? k.toFixed(1) : Math.round(k)).toString().replace('.', ',') + ' km';

    /* ---------- configuração padrão ---------- */
    A.KINDS = {
        now: 'À vista (recebe na hora)',
        credit: 'Cartão parcelado (recebe a prazo)',
        later: 'A prazo ou a combinar (fiado, crediário, boleto...)'
    };
    /* cores categóricas em ordem fixa (validadas para fundo escuro) */
    A.SLOTS = [
        { id: 'azul', name: 'Azul', hex: '#338ced' }, { id: 'laranja', name: 'Laranja', hex: '#e76624' },
        { id: 'agua', name: 'Verde-água', hex: '#00a888' }, { id: 'amarelo', name: 'Amarelo', hex: '#d28e05' },
        { id: 'magenta', name: 'Magenta', hex: '#e24d8b' }, { id: 'verde', name: 'Verde', hex: '#0aac23' },
        { id: 'violeta', name: 'Violeta', hex: '#9887ef' }, { id: 'vermelho', name: 'Vermelho', hex: '#eb6263' },
        { id: 'cinza', name: 'Cinza', hex: '#8b93a7' }
    ];
    A.STREETS = [
        ['Avenida Engenheiro Bernardo Sayão', -4.94532, -47.50346], ['Rua Pedro Álvares Cabral', -4.94657, -47.50512],
        ['Rua João Pessoa', -4.9479, -47.50609], ['Rua Benjamin Constant', -4.94886, -47.50663],
        ['Rua Tocantins', -4.94854, -47.48206], ['Rua Topázio', -4.94495, -47.47956],
        ['Rua Quinze de Novembro', -4.9458, -47.47934], ['Avenida Ministro José Reinaldo Tavares', -4.94877, -47.4694],
        ['Rua Maranhão', -4.95177, -47.46956], ['Rua São Pedro', -4.95294, -47.46873],
        ['Rua Bonaíre', -4.95179, -47.49902], ['Rua São Raimundo', -4.9542, -47.49834],
        ['Avenida Contorno', -4.96012, -47.49458], ['Rua Rafael de Almeida', -4.95906, -47.48856],
        ['Avenida Doutor Evandro Sarney', -4.9627, -47.48908], ['Rua São Francisco', -4.94209, -47.495],
        ['Rua das Flores', -4.94039, -47.49255], ['Rua Rosendo Teixeira Lima', -4.93781, -47.4921],
        ['Rua Tertuliano Sampaio', -4.93384, -47.49633], ['Rua Paraguai', -4.93789, -47.47027],
        ['Rua Pedro Maranhão', -4.94104, -47.50596], ['Rua Brasil', -4.93877, -47.507],
        ['Rua Dom Pedro I', -4.94645, -47.50445], ['Rua da Assembleia', -4.94598, -47.48711],
        ['Rua Santa Bárbara', -4.94492, -47.48698], ['Rua Dez de Outubro', -4.9496, -47.49083]
    ].map(s => ({ name: s[0], lat: s[1], lng: s[2] }));

    A.defaults = () => ({
        v: 1, seq: 1000,
        settings: {
            store: { name: 'Loja Exemplo', address: 'Rua Sete de Setembro, Centro, Açailândia - MA', lat: -4.94563, lng: -47.50076 },
            methods: [
                { id: 'pix', label: 'Pix', kind: 'now', fee: 0, firstDays: 0, color: '#338ced', active: true },
                { id: 'credito', label: 'Cartão de crédito', kind: 'credit', fee: 3, firstDays: 30, color: '#e76624', active: true },
                { id: 'debito', label: 'Cartão de débito', kind: 'now', fee: 1.2, firstDays: 0, color: '#00a888', active: true },
                { id: 'dinheiro', label: 'Dinheiro', kind: 'now', fee: 0, firstDays: 0, color: '#d28e05', active: true },
                { id: 'fiado', label: 'Fiado', kind: 'later', fee: 0, firstDays: 30, color: '#e24d8b', active: true, tag: 'Fiado' },
                { id: 'outra', label: 'Outra condição', kind: 'later', fee: 0, firstDays: 30, color: '#8b93a7', active: true }
            ],
            tags: ['Fiado', 'A combinar', 'Encomenda', 'Cliente fiel', 'Troca', 'Combinado no WhatsApp'],
            fulfillments: [
                { id: 'balcao', label: 'Presencial: leva na hora', addr: false, schedule: false, freight: false, status: 'concluido' },
                { id: 'retirada', label: 'Presencial: retira depois', addr: false, schedule: true, freight: false, status: 'separando' },
                { id: 'entrega', label: 'Entrega', addr: true, schedule: true, freight: true, status: 'separando' }
            ],
            statuses: [
                { id: 'novo', label: 'Novo', done: false }, { id: 'separando', label: 'Separando', done: false },
                { id: 'pronto', label: 'Pronto para retirada', done: false }, { id: 'rota', label: 'Em rota', done: false },
                { id: 'concluido', label: 'Concluído', done: true }
            ],
            freightBands: [{ km: 2, fee: 500 }, { km: 5, fee: 800 }, { km: 10, fee: 1500 }]
        },
        customers: [], products: [], sales: []
    });

    /* ---------- persistência ---------- */
    A.load = () => {
        try { const raw = localStorage.getItem(A.LS); if (raw) { A.db = JSON.parse(raw); A.migrate(); return; } } catch (e) { /* segue para dados de exemplo */ }
        A.db = A.seed(); A.save();
    };
    A.save = () => {
        try { localStorage.setItem(A.LS, JSON.stringify(A.db)); }
        catch (e) { if (A.toast) A.toast('Não foi possível salvar no navegador. Exporte um backup em Configurações.', 'err'); }
    };
    A.migrate = () => {
        const d = A.defaults(); const db = A.db;
        db.settings = Object.assign({}, d.settings, db.settings || {});
        ['methods', 'tags', 'fulfillments', 'statuses', 'freightBands'].forEach(k => { if (!Array.isArray(db.settings[k])) db.settings[k] = d.settings[k]; });
        db.settings.store = Object.assign({}, d.settings.store, db.settings.store || {});
        ['customers', 'products', 'sales'].forEach(k => { if (!Array.isArray(db[k])) db[k] = []; });
    };
    A.reset = () => { A.db = A.seed(); A.save(); };
    A.exportJson = () => JSON.stringify(A.db, null, 1);
    A.importJson = text => {
        const o = JSON.parse(text);
        if (!o || !Array.isArray(o.sales) || !o.settings) throw new Error('Arquivo não parece ser um backup deste sistema.');
        A.db = o; A.migrate(); A.save();
    };

    /* ---------- acessores (nunca quebram se algo foi apagado da configuração) ---------- */
    A.S = () => A.db.settings;
    A.method = id => A.S().methods.find(m => m.id === id) || { id, label: id || 'Outra', kind: 'later', fee: 0, color: '#8b93a7', active: false };
    A.payLabel = p => p.label || A.method(p.method).label;
    A.payColor = p => A.method(p.method).color;
    A.status = id => A.S().statuses.find(s => s.id === id) || { id, label: id || 'Sem status', done: false };
    A.ftype = id => A.S().fulfillments.find(f => f.id === id) || { id, label: id || 'Atendimento', addr: false, schedule: false, freight: false, status: 'concluido' };
    A.cust = id => A.db.customers.find(c => c.id === id);
    A.sale = id => A.db.sales.find(s => s.id === id);
    A.prod = id => A.db.products.find(p => p.id === id);
    A.custName = s => s.customerName || 'Cliente de balcão';
    A.fIcon = id => id === 'balcao' ? 'store' : id === 'retirada' ? 'clock' : id === 'entrega' ? 'truck' : 'package';

    /* ---------- cálculos de venda ---------- */
    A.itemTotal = i => Math.round((+i.qty || 0) * (+i.price || 0));
    A.calc = d => {
        const sub = d.items.reduce((a, i) => a + A.itemTotal(i), 0);
        let disc = 0;
        if (d.discountMode === 'pct') disc = Math.round(sub * (Math.min(100, Math.max(0, A.parseNum(d.discountInput))) / 100));
        else disc = Math.min(sub, Math.max(0, A.parseMoney(d.discountInput)));
        const fr = Math.max(0, d.freight || 0);
        return { sub, disc, fr, total: sub - disc + fr };
    };
    A.genParcels = (pay, saleDate) => {
        const total = pay.amount || 0, kind = pay.kind;
        const n = kind === 'now' ? 1 : Math.max(1, Math.min(60, Math.round(+pay.n || 1)));
        const base = Math.floor(total / n), rem = total - base * n, out = [];
        for (let i = 0; i < n; i++) {
            let due = null, status = 'pendente', paidAt = null;
            if (kind === 'now') { due = saleDate; if (pay.received !== false) { status = 'pago'; paidAt = saleDate; } }
            else if (kind === 'credit') { const first = pay.firstDue || A.addDays(saleDate, pay.firstDays == null ? 30 : pay.firstDays); due = A.addMonths(first, i); }
            else due = pay.firstDue ? A.addMonths(pay.firstDue, i) : null;
            out.push({ id: A.uid('p'), due, amount: base + (i === 0 ? rem : 0), status, paidAt });
        }
        return out;
    };
    A.newPay = (methodId, amount, saleDate) => {
        const m = A.method(methodId);
        const pay = { id: A.uid('pg'), method: m.id, label: '', kind: m.kind, fee: m.fee || 0, amount: amount || 0, n: 1, received: true, manual: false, auto: false, note: '', firstDays: m.firstDays == null ? 30 : m.firstDays, firstDue: '' };
        if (m.kind === 'credit') pay.firstDue = A.addDays(saleDate, pay.firstDays);
        if (m.kind === 'later' && m.firstDays && m.id !== 'outra') pay.firstDue = '';
        pay.parcels = A.genParcels(pay, saleDate);
        return pay;
    };
    A.parcelState = p => p.status === 'pago' ? 'pago' : !p.due ? 'semdata' : p.due < A.today() ? 'atrasado' : 'avencer';
    A.net = (pay, cents) => Math.round(cents * (1 - (pay.fee || 0) / 100));
    A.activeSales = () => A.db.sales.filter(s => !s.canceled);
    A.saleFinance = s => {
        let paid = 0, overdue = 0, pending = 0, nodate = 0;
        s.payments.forEach(pay => pay.parcels.forEach(p => {
            if (p.status === 'pago') paid += p.amount;
            else { pending += p.amount; const st = A.parcelState(p); if (st === 'atrasado') overdue += p.amount; if (st === 'semdata') nodate += p.amount; }
        }));
        const open = Math.max(0, s.total - paid);
        let state = 'pendente';
        if (s.canceled) state = 'cancelada'; else if (open === 0) state = 'paga'; else if (overdue > 0) state = 'atrasada'; else if (paid > 0) state = 'parcial'; else if (nodate >= open && nodate > 0) state = 'semdata';
        return { total: s.total, paid, pending, open, overdue, nodate, state };
    };
    A.PAYSTATE = { paga: ['Paga', 'ok'], parcial: ['Parcial', 'info'], pendente: ['Pendente', 'mute'], atrasada: ['Atrasada', 'bad'], semdata: ['A combinar', 'warn'], cancelada: ['Cancelada', 'dead'] };
    A.parcelList = () => {
        const out = [];
        A.activeSales().forEach(s => s.payments.forEach(pay => pay.parcels.forEach((p, i) => out.push({ s, pay, p, i, n: pay.parcels.length, method: A.method(pay.method) }))));
        return out;
    };
    A.custBalance = id => {
        let open = 0, overdue = 0, bought = 0;
        A.activeSales().forEach(s => { if (s.customerId !== id) return; bought += s.total; const f = A.saleFinance(s); open += f.open; overdue += f.overdue; });
        return { open, overdue, bought };
    };
    A.freightFor = km => {
        const b = A.S().freightBands.slice().sort((x, y) => x.km - y.km);
        if (!b.length) return { fee: 0, band: null, beyond: false };
        const hit = b.find(x => km <= x.km);
        return hit ? { fee: hit.fee, band: hit, beyond: false } : { fee: b[b.length - 1].fee, band: b[b.length - 1], beyond: true };
    };
    A.applyStock = (s, sign) => {
        if (s.canceled) return;
        s.items.forEach(i => { const p = i.productId && A.prod(i.productId); if (p && p.stock != null && p.stock !== '') p.stock = (+p.stock) + sign * (+i.qty || 0); });
    };

    /* ---------- dados de exemplo (determinísticos, com ruas reais de Açailândia) ---------- */
    function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    A.seed = () => {
        const db = A.defaults(); A.db = db;
        const rnd = mulberry32(29122026), R = (a, b) => a + rnd() * (b - a), I = (a, b) => Math.floor(R(a, b + 1)), pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p;
        const T = A.today(), store = db.settings.store;
        const names = ['Maria das Graças Souza', 'João Batista Lima', 'Ana Paula Ferreira', 'Carlos Eduardo Alves', 'Francisca Silva Rocha', 'Antônio Carlos Pereira', 'Luciana Martins', 'Raimundo Nonato Costa', 'Patrícia Oliveira', 'José Ribamar Santos', 'Sandra Regina Gomes', 'Pedro Henrique Araújo', 'Tereza Cristina Barros', 'Marcos Vinícius Dias'];
        names.forEach((n, i) => {
            const st = A.STREETS[(i * 5 + 2) % A.STREETS.length], num = I(12, 980);
            db.customers.push({
                id: 'c' + (i + 1), name: n, phone: '(99) 9' + (8100 + i * 17) + '-' + String(2000 + i * 131).slice(-4),
                address: st.name + ', ' + num + ', Açailândia - MA', geo: { lat: +(st.lat + R(-0.0004, 0.0004)).toFixed(5), lng: +(st.lng + R(-0.0004, 0.0004)).toFixed(5) }, note: ''
            });
        });
        const prods = [['Camiseta básica algodão', 49.9], ['Camiseta estampada', 59.9], ['Calça jeans masculina', 139.9], ['Calça jeans feminina', 149.9], ['Bermuda sarja', 89.9], ['Vestido casual', 119.9], ['Tênis casual', 219.9], ['Chinelo slide', 39.9], ['Sandália feminina', 79.9], ['Mochila escolar', 129.9], ['Boné aba curva', 44.9], ['Relógio digital', 99.9], ['Fone Bluetooth', 89.9], ['Carregador USB-C', 34.9], ['Caixa de som portátil', 159.9], ['Garrafa térmica 1 L', 69.9], ['Jogo de cama casal', 129.9], ['Toalha de banho', 39.9], ['Panela antiaderente 24 cm', 74.9], ['Jogo de copos (6 un.)', 29.9], ['Ventilador de mesa', 189.9], ['Lençol solteiro', 54.9], ['Perfume 100 ml', 129.9], ['Kit maquiagem', 84.9]];
        prods.forEach((p, i) => db.products.push({ id: 'pr' + (i + 1), sku: 'P' + A.pad(i + 1, 3), name: p[0], price: Math.round(p[1] * 100), cost: Math.round(p[1] * 100 * R(0.5, 0.65)), stock: I(4, 60) }));

        const sales = [];
        function makeSale(date, opt) {
            opt = opt || {};
            const items = []; const nIt = I(1, 4);
            for (let k = 0; k < nIt; k++) { const p = pick(db.products); items.push({ id: A.uid('it'), name: p.name, qty: chance(0.2) ? I(2, 3) : 1, price: p.price, productId: p.id }); }
            const sub = items.reduce((a, i) => a + A.itemTotal(i), 0);
            const disc = chance(0.18) ? Math.round(sub * 0.05 / 100) * 100 : 0;
            const r = rnd(); let ft = opt.force || (r < 0.55 ? 'balcao' : r < 0.7 ? 'retirada' : 'entrega');
            let cust = (ft !== 'balcao' || chance(0.45)) ? pick(db.customers) : null;
            let freight = 0, address = '', geo = null;
            if (ft === 'entrega') { address = cust.address; geo = cust.geo; freight = A.freightFor(A.km(store, geo)).fee; }
            const total = sub - disc + freight;
            const fdate = ft === 'balcao' ? date : A.addDays(date, I(0, 2));
            let status = 'concluido', courier = '';
            if (ft === 'retirada') status = fdate < T ? 'concluido' : pick(['separando', 'pronto']);
            if (ft === 'entrega') { status = (fdate < T && !opt.open) ? 'concluido' : pick(['novo', 'separando', 'rota']); if (status === 'rota') courier = pick(['Rafael', 'Diego']); }
            if (opt.status) status = opt.status;
            if (opt.fdate) { /* sobrescreve data prevista */ }
            const q = rnd(); const lines = [];
            const mk = (m, amt, n, firstDue) => {
                const pay = A.newPay(m, amt, date); if (n) pay.n = n; if (firstDue !== undefined) pay.firstDue = firstDue;
                pay.parcels = A.genParcels(pay, date);
                pay.parcels.forEach(p => { if (pay.kind === 'now') return; p.status = 'pendente'; p.paidAt = null; if (p.due && p.due <= T && chance(m === 'fiado' ? 0.5 : 0.96)) { p.status = 'pago'; p.paidAt = p.due; } });
                return pay;
            };
            if (q < 0.30) lines.push(mk('pix', total));
            else if (q < 0.42) lines.push(mk('dinheiro', total));
            else if (q < 0.56) lines.push(mk('debito', total));
            else if (q < 0.84) lines.push(mk('credito', total, pick([1, 2, 3, 3, 4, 5, 6, 6, 10, 12])));
            else if (q < 0.92) { if (!cust) cust = pick(db.customers); lines.push(mk('fiado', total, pick([1, 1, 2, 3]), chance(0.4) ? '' : A.addDays(date, pick([15, 30, 30, 45])))); }
            else {
                const first = Math.round(total * pick([0.3, 0.5, 0.6]) / 100) * 100;
                lines.push(mk('pix', first));
                if (chance(0.5)) lines.push(mk('credito', total - first, pick([2, 3, 6])));
                else { if (!cust) cust = pick(db.customers); lines.push(mk('fiado', total - first, 1, chance(0.5) ? '' : A.addDays(date, 30))); }
            }
            const tags = []; lines.forEach(l => { const m = A.method(l.method); if (m.tag && tags.indexOf(m.tag) < 0) tags.push(m.tag); });
            return {
                id: A.uid('v'), number: 0, date, time: String(I(8, 18)).padStart(2, '0') + ':' + pick(['00', '15', '30', '45']),
                customerId: cust ? cust.id : '', customerName: cust ? cust.name : '', customerPhone: cust ? cust.phone : '',
                items, subtotal: sub, discount: disc, freight, total,
                fulfillment: { type: ft, status, address, geo, date: ft === 'balcao' ? '' : fdate, time: ft === 'balcao' ? '' : pick(['09:00', '10:30', '14:00', '16:00']), courier, note: '' },
                payments: lines, tags, note: '', canceled: !opt.force && date < A.addDays(T, -3) && chance(0.03)
            };
        }
        for (let d = 120; d >= 0; d--) {
            const date = A.addDays(T, -d); const cnt = d === 0 ? I(3, 4) : d > 30 ? I(0, 2) : I(1, 4);
            for (let k = 0; k < cnt; k++) sales.push(makeSale(date));
        }
        /* entregas em aberto garantidas, espalhadas pela cidade, para o mapa */
        const open = ['novo', 'separando', 'rota', 'separando', 'novo', 'rota', 'separando', 'novo'];
        open.forEach((st, i) => { const s = makeSale(A.addDays(T, i < 4 ? 0 : -1), { force: 'entrega', open: true, status: st }); s.customerId = db.customers[(i * 3 + 1) % db.customers.length].id; const c = A.cust(s.customerId); s.customerName = c.name; s.customerPhone = c.phone; s.fulfillment.address = c.address; s.fulfillment.geo = c.geo; s.fulfillment.date = i % 3 === 0 ? T : A.addDays(T, 1); s.fulfillment.courier = st === 'rota' ? (i % 2 ? 'Rafael' : 'Diego') : ''; s.freight = A.freightFor(A.km(store, c.geo)).fee; s.total = s.subtotal - s.discount + s.freight; s.payments.forEach(p => p.parcels = p.parcels); const pay = A.newPay('pix', s.total, s.date); s.payments = [pay]; s.tags = []; sales.push(s); });
        ['pronto', 'separando', 'pronto'].forEach((st, i) => { const s = makeSale(A.addDays(T, -i % 2), { force: 'retirada', status: st }); s.fulfillment.date = A.addDays(T, i); s.fulfillment.time = ['16:00', '10:00', '15:30'][i]; if (!s.customerId) { const c = db.customers[(i * 4 + 3) % db.customers.length]; s.customerId = c.id; s.customerName = c.name; s.customerPhone = c.phone; } sales.push(s); });
        sales.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        sales.forEach((s, i) => { s.number = 1001 + i; });
        db.seq = 1000 + sales.length; db.sales = sales;
        return db;
    };
})();
