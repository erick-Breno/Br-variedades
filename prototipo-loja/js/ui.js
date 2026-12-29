/* Protótipo de gestão de loja: interface base (ícones, modais, formulários, rotas, gráficos) */
(function () {
    'use strict';
    const A = window.A, esc = A.esc;

    /* ---------- ícones (traços no estilo Lucide) ---------- */
    const P = {
        dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
        list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
        wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
        chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
        map: '<path d="M14.1 5.55a2 2 0 0 0 1.8 0l3.66-1.83A1 1 0 0 1 21 4.62v12.76a1 1 0 0 1-.55.9l-4.55 2.28a2 2 0 0 1-1.79 0l-4.21-2.1a2 2 0 0 0-1.79 0l-3.66 1.83A1 1 0 0 1 3 19.38V6.62a1 1 0 0 1 .55-.9l4.55-2.27a2 2 0 0 1 1.79 0z"/><path d="M15 5.76v15"/><path d="M9 3.24v15"/>',
        pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
        sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
        plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
        edit: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>',
        check: '<path d="M20 6 9 17l-5-5"/>',
        truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
        store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
        upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
        chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
        route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
        ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        cash: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
        trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
        alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
        calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
        tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
        menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
        card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
        locate: '<circle cx="12" cy="12" r="10"/><line x1="22" x2="18" y1="12" y2="12"/><line x1="6" x2="2" y1="12" y2="12"/><line x1="12" x2="12" y1="6" y2="2"/><line x1="12" x2="12" y1="22" y2="18"/>',
        undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
        reset: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
        arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
    };
    A.ic = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';

    /* ---------- avisos e modais ---------- */
    A.toast = (msg, type) => {
        const box = document.getElementById('toasts'); const t = document.createElement('div');
        t.className = 'toast ' + (type || 'ok'); t.setAttribute('role', 'status');
        t.innerHTML = A.ic(type === 'err' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
        box.appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, type === 'err' ? 5200 : 3200);
    };
    A.modals = [];
    A.modal = (html, opt) => {
        opt = opt || {}; const el = document.createElement('div'); el.className = 'modal-back';
        el.innerHTML = '<div class="modal ' + (opt.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
        document.body.appendChild(el); A.modals.push(el); document.body.classList.add('noscroll');
        el.addEventListener('mousedown', e => { if (e.target === el) A.closeModal(el); });
        el._onClose = opt.onClose;
        const f = el.querySelector('[autofocus]'); if (f) setTimeout(() => f.focus(), 40);
        return el;
    };
    A.closeModal = el => {
        el = el || A.modals[A.modals.length - 1]; if (!el) return;
        el.remove(); A.modals = A.modals.filter(x => x !== el);
        if (!A.modals.length) document.body.classList.remove('noscroll');
        if (el._onClose) el._onClose();
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && A.modals.length) A.closeModal(); });
    A.acts.closeModal = el => A.closeModal(el.closest('.modal-back'));

    A.confirm = o => {
        const m = A.modal('<div class="m-head"><h3>' + esc(o.title) + '</h3></div><div class="m-body"><p class="muted">' + esc(o.text || '') + '</p></div><div class="m-foot"><button class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-act="confirmOk" autofocus>' + esc(o.ok || 'Confirmar') + '</button></div>');
        m._ok = o.onOk;
    };
    A.acts.confirmOk = el => { const m = el.closest('.modal-back'); const fn = m._ok; A.closeModal(m); if (fn) fn(); };

    /* formulário modal genérico: campos declarativos, nunca trava a ação por validação "dura" */
    function fieldHtml(f, v) {
        const id = 'f_' + f.key, hint = f.hint ? '<small class="hint">' + esc(f.hint) + '</small>' : '';
        const lab = '<label class="lbl" for="' + id + '">' + esc(f.label) + '</label>';
        const span = f.full ? ' full' : '';
        if (f.type === 'check') return '<div class="fld' + span + '"><label class="check"><input type="checkbox" id="' + id + '" name="' + f.key + '" ' + (v ? 'checked' : '') + '><span>' + esc(f.label) + '</span></label>' + hint + '</div>';
        let ctl;
        if (f.type === 'select') ctl = '<select class="input" id="' + id + '" name="' + f.key + '">' + f.options.map(o => '<option value="' + esc(o.v) + '" ' + (String(o.v) === String(v) ? 'selected' : '') + '>' + esc(o.l) + '</option>').join('') + '</select>';
        else if (f.type === 'color') ctl = '<select class="input" id="' + id + '" name="' + f.key + '">' + A.SLOTS.map(o => '<option value="' + o.hex + '" ' + (o.hex === v ? 'selected' : '') + '>' + o.name + '</option>').join('') + '</select>';
        else if (f.type === 'textarea') ctl = '<textarea class="input" id="' + id + '" name="' + f.key + '" rows="3" placeholder="' + esc(f.ph || '') + '">' + esc(v || '') + '</textarea>';
        else if (f.type === 'money') ctl = '<input class="input" id="' + id + '" name="' + f.key + '" inputmode="decimal" value="' + (v ? A.moneyN(v) : '') + '" placeholder="' + esc(f.ph || '0,00') + '" data-chg="fmtMoney">';
        else ctl = '<input class="input" id="' + id + '" name="' + f.key + '" type="' + (f.type === 'date' ? 'date' : 'text') + '" ' + (f.type === 'number' ? 'inputmode="decimal"' : '') + ' value="' + esc(v == null ? '' : v) + '" placeholder="' + esc(f.ph || '') + '">';
        return '<div class="fld' + span + '">' + lab + ctl + hint + '</div>';
    }
    A.chg.fmtMoney = el => { if (el.value.trim()) el.value = A.moneyN(A.parseMoney(el.value)); };
    A.form = o => {
        const v = o.values || {};
        const m = A.modal('<form class="m-form" novalidate><div class="m-head"><h3>' + esc(o.title) + '</h3><button type="button" class="icon-btn" data-act="closeModal" aria-label="Fechar">' + A.ic('x') + '</button></div><div class="m-body"><div class="fgrid">' + o.fields.map(f => fieldHtml(f, v[f.key])).join('') + '</div>' + (o.extra || '') + '<p class="form-err" role="alert" hidden></p></div><div class="m-foot">' + (o.danger ? '<button type="button" class="btn danger-ghost mr-auto" data-act="formDanger">' + esc(o.danger.label) + '</button>' : '') + '<button type="button" class="btn ghost" data-act="closeModal">Cancelar</button><button class="btn primary" type="submit">' + esc(o.submit || 'Salvar') + '</button></div></form>', { wide: o.wide });
        m._danger = o.danger;
        const form = m.querySelector('form');
        const first = form.querySelector('input:not([type=checkbox]),select,textarea'); if (first) setTimeout(() => first.focus(), 40);
        form.addEventListener('submit', e => {
            e.preventDefault(); const out = {};
            o.fields.forEach(f => {
                const el = form.elements[f.key]; if (!el) return;
                out[f.key] = f.type === 'check' ? el.checked : f.type === 'money' ? A.parseMoney(el.value) : f.type === 'number' ? A.parseNum(el.value) : el.value.trim();
            });
            const err = o.onSubmit(out, m);
            if (err) { const p = form.querySelector('.form-err'); p.textContent = err; p.hidden = false; return; }
            A.closeModal(m);
        });
        return m;
    };
    A.acts.formDanger = el => { const m = el.closest('.modal-back'); const d = m._danger; A.closeModal(m); if (d && d.onClick) d.onClick(); };

    /* ---------- gráficos ---------- */
    A.killCharts = () => { A.charts.forEach(c => { try { c.destroy(); } catch (e) { /* já removido */ } }); A.charts = []; };
    A.initChartDefaults = () => {
        if (!window.Chart) return;
        const C = Chart.defaults; C.color = '#9aa1b4'; C.borderColor = '#1e2330'; C.font.family = "'Inter', system-ui, sans-serif"; C.font.size = 12;
        C.plugins.legend.labels.usePointStyle = true; C.plugins.legend.labels.pointStyle = 'rectRounded'; C.plugins.legend.labels.boxWidth = 8; C.plugins.legend.labels.boxHeight = 8; C.plugins.legend.labels.padding = 14;
        C.plugins.tooltip.backgroundColor = '#131722'; C.plugins.tooltip.borderColor = '#2a3247'; C.plugins.tooltip.borderWidth = 1; C.plugins.tooltip.titleColor = '#eef0f5'; C.plugins.tooltip.bodyColor = '#c5cad8'; C.plugins.tooltip.padding = 10; C.plugins.tooltip.cornerRadius = 10; C.plugins.tooltip.boxPadding = 4; C.plugins.tooltip.usePointStyle = true;
        C.maintainAspectRatio = false; C.animation = { duration: 450 };
    };
    A.chart = (id, cfg) => { const cv = document.getElementById(id); if (!cv || !window.Chart) return null; const c = new Chart(cv, cfg); A.charts.push(c); return c; };

    /* ---------- rotas ---------- */
    A.NAV = [['dashboard', 'Painel', 'dashboard'], ['vendas', 'Vendas', 'list'], ['recebimentos', 'Recebimentos', 'wallet'], ['projecao', 'Projeção', 'chart'], ['entregas', 'Entregas', 'map'], ['clientes', 'Clientes', 'users'], ['produtos', 'Produtos', 'package'], ['config', 'Configurações', 'sliders']];
    A.parseRoute = () => { const h = (location.hash || '#/dashboard').replace(/^#\/?/, ''); const p = h.split('/').filter(Boolean); return { name: p[0] || 'dashboard', args: p.slice(1) }; };
    A.go = path => { const t = '#/' + path; if (location.hash === t) A.render(); else location.hash = t; };
    A.render = () => {
        const r = A.parseRoute(); const view = document.getElementById('view');
        A.killCharts(); if (A.views.beforeLeave) { A.views.beforeLeave(); A.views.beforeLeave = null; }
        const fn = A.views[r.name] || A.views.dashboard; const nav = r.name === 'nova' ? 'vendas' : r.name;
        document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
        document.getElementById('sidebar').classList.remove('open');
        view.innerHTML = ''; fn(view, r.args);
        const item = A.NAV.find(n => n[0] === nav); document.title = (item ? item[1] : 'Nova venda') + ' | ' + A.S().store.name;
        document.getElementById('store-name').textContent = A.S().store.name;
    };
    window.addEventListener('hashchange', () => { if (!A.suppressRoute) { window.scrollTo(0, 0); A.render(); } });

    /* ---------- delegação de eventos ---------- */
    document.addEventListener('click', e => {
        const el = e.target.closest('[data-act]'); if (!el) return;
        const fn = A.acts[el.dataset.act]; if (fn) { if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault(); fn(el, e); }
    });
    document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (el && A.chg[el.dataset.chg]) A.chg[el.dataset.chg](el, e); });
    document.addEventListener('input', e => { const el = e.target.closest('[data-inp]'); if (el && A.inp[el.dataset.inp]) A.inp[el.dataset.inp](el, e); });
    /* campos numéricos: ao entrar, seleciona o conteúdo para digitar por cima */
    document.addEventListener('focusin', e => { const t = e.target; if (t.tagName === 'INPUT' && t.getAttribute('inputmode') === 'decimal') setTimeout(() => { try { t.select(); } catch (x) { /* ignora */ } }, 0); });
    A.acts.menu = () => document.getElementById('sidebar').classList.toggle('open');

    /* ---------- componentes de apresentação reutilizáveis ---------- */
    A.badge = (txt, kind) => '<span class="badge ' + (kind || 'mute') + '">' + esc(txt) + '</span>';
    A.payBadge = state => { const s = A.PAYSTATE[state] || ['', 'mute']; return A.badge(s[0], s[1]); };
    A.dot = c => '<i class="dot" style="background:' + esc(c) + '"></i>';
    A.empty = (t, s) => '<div class="empty">' + A.ic('package') + '<b>' + esc(t) + '</b><span>' + esc(s || '') + '</span></div>';
    A.download = (name, text, type) => { const b = new Blob([text], { type: type || 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
})();
