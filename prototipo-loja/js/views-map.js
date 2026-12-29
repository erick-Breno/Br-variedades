/* Mapa de entregas (Leaflet + OpenStreetMap): pontos, faixas de frete, montagem de rota */
(function () {
    'use strict';
    const A = window.A, esc = A.esc, ic = A.ic;

    A.stColor = id => ({ novo: '#8b93a7', separando: '#d28e05', pronto: '#00a888', rota: '#3b82f6', concluido: '#0aac23' }[id] || '#8b93a7');

    A.mk = {
        tiles(map) { L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map); },
        pin(color, label, ring) { return L.divIcon({ className: 'mk-wrap', html: '<span class="mk-pin' + (ring ? ' ring' : '') + '" style="--c:' + color + '"><i>' + esc(label || '') + '</i></span>', iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32] }); },
        store(map) {
            const st = A.S().store;
            return L.marker([st.lat, st.lng], { icon: L.divIcon({ className: 'mk-wrap', html: '<span class="mk-store">' + ic('store') + '</span>', iconSize: [38, 38], iconAnchor: [19, 19] }), zIndexOffset: 800, keyboard: false }).addTo(map).bindTooltip(esc(st.name) + ' (loja)', { direction: 'top', offset: [0, -16] });
        },
        rings(map) {
            const st = A.S().store; A.S().freightBands.slice().sort((a, b) => a.km - b.km).forEach(b => {
                L.circle([st.lat, st.lng], { radius: b.km * 1000, color: '#3b82f6', weight: 1, opacity: .55, dashArray: '3 7', fillColor: '#3b82f6', fillOpacity: .025, interactive: false }).addTo(map);
            });
        }
    };

    let M = null; /* estado do mapa de entregas */
    function destroy() { if (M && M.map) M.map.remove(); M = null; }

    A.views.entregas = root => {
        const U = A.ui.map = Object.assign({ f: 'abertas', courier: '', sel: [], focus: null, route: null }, A.ui.map || {});
        A.views.beforeLeave = destroy;
        root.innerHTML = '<div class="page-head"><div><h1>Entregas no mapa</h1><p class="muted">Veja os pedidos para entrega, escolha os que saem juntos e monte a rota.</p></div><a class="btn primary" href="#/nova">' + ic('plus') + 'Nova venda</a></div>' +
            '<div class="toolbar"><select class="input sm" data-chg="mapF"><option value="abertas">Entregas em aberto</option><option value="hoje">Para hoje ou atrasadas</option><option value="rota">Em rota</option><option value="todas">Últimos 14 dias</option></select><select class="input sm" data-chg="mapCourier"></select><div class="legend" id="mp-legend"></div></div>' +
            '<div class="map-layout"><aside class="map-side" id="mp-side"></aside><div class="map-wrap"><div id="map" class="map big"></div></div></div>';
        root.querySelector('[data-chg=mapF]').value = U.f;
        if (!window.L) { document.getElementById('map').innerHTML = '<div class="empty">' + ic('map') + '<b>Mapa indisponível</b><span>A biblioteca do mapa não carregou. A lista de entregas continua funcionando.</span></div>'; }
        else {
            const st = A.S().store; M = { map: L.map('map', { zoomControl: true }).setView([st.lat, st.lng], 13), layer: L.layerGroup(), route: L.layerGroup(), markers: {} };
            A.mk.tiles(M.map); A.mk.rings(M.map); A.mk.store(M.map); M.layer.addTo(M.map); M.route.addTo(M.map);
            M.map.on('popupopen', () => { /* mantém delegação de eventos do documento */ });
        }
        refreshMap(true);
    };

    const T = () => A.today();
    function deliveries() {
        const U = A.ui.map, t = T();
        return A.activeSales().filter(s => { const f = s.fulfillment; if (!A.ftype(f.type).addr || !f.geo) return false; const done = A.status(f.status).done; if (U.courier && (f.courier || '') !== (U.courier === '-' ? '' : U.courier)) return false; if (U.f === 'abertas') return !done; if (U.f === 'hoje') return !done && (f.date || s.date) <= t; if (U.f === 'rota') return f.status === 'rota'; return s.date >= A.addDays(t, -14); })
            .sort((a, b) => (a.fulfillment.date || a.date).localeCompare(b.fulfillment.date || b.date) || a.number - b.number);
    }
    function legendHtml() { return A.S().statuses.map(s => '<span class="lg">' + A.dot(A.stColor(s.id)) + esc(s.label) + '</span>').join(''); }

    function refreshMap(fit) {
        const U = A.ui.map, list = deliveries(), st = A.S().store;
        const couriers = Array.from(new Set(A.activeSales().map(s => s.fulfillment.courier).filter(Boolean)));
        const cs = document.querySelector('[data-chg=mapCourier]'); if (cs) { cs.innerHTML = '<option value="">Todos os entregadores</option><option value="-">Sem entregador</option>' + couriers.map(c => '<option value="' + esc(c) + '">' + esc(c) + '</option>').join(''); cs.value = U.courier; }
        const lg = document.getElementById('mp-legend'); if (lg) lg.innerHTML = legendHtml();
        U.sel = U.sel.filter(id => list.some(s => s.id === id));
        const order = U.route ? U.route.filter(id => U.sel.indexOf(id) >= 0) : [];
        if (M) {
            M.layer.clearLayers(); M.route.clearLayers(); M.markers = {};
            const pts = [[st.lat, st.lng]];
            list.forEach(s => {
                const f = s.fulfillment, g = f.geo, pos = order.indexOf(s.id), selected = U.sel.indexOf(s.id) >= 0;
                const mk = L.marker([g.lat, g.lng], { icon: A.mk.pin(A.stColor(f.status), pos >= 0 ? String(pos + 1) : '', selected), title: A.custName(s) }).addTo(M.layer).bindPopup(popupHtml(s), { minWidth: 230, maxWidth: 280 });
                M.markers[s.id] = mk; pts.push([g.lat, g.lng]);
            });
            if (order.length) {
                const line = [[st.lat, st.lng]].concat(order.map(id => { const g = A.sale(id).fulfillment.geo; return [g.lat, g.lng]; }));
                L.polyline(line, { color: '#3b82f6', weight: 3, opacity: .9, dashArray: '8 8' }).addTo(M.route);
            }
            if (fit && pts.length > 1) M.map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
            if (U.focus && M.markers[U.focus]) { const m = M.markers[U.focus]; M.map.setView(m.getLatLng(), 16); m.openPopup(); U.focus = null; }
        }
        renderSide(list, order);
    }
    function popupHtml(s) {
        const f = s.fulfillment, fin = A.saleFinance(s), sel = A.ui.map.sel.indexOf(s.id) >= 0;
        return '<div class="pop"><b>' + esc(A.custName(s)) + '</b><span>' + esc(f.address) + '</span><span class="pop-m">' + A.badge(A.status(f.status).label, f.status === 'rota' ? 'info' : 'mute') + '<small>Venda ' + A.pad(s.number) + ', ' + A.money(s.total) + '</small></span>' +
            (fin.open ? '<span class="pop-w">Falta receber ' + A.money(fin.open) + '</span>' : '<span class="pop-ok">Pagamento completo</span>') +
            '<span class="pop-a"><button class="btn ' + (sel ? 'primary' : 'ghost') + ' xs" data-act="mapToggle" data-id="' + s.id + '">' + (sel ? 'Na rota' : 'Adicionar à rota') + '</button><button class="btn ghost xs" data-act="mapDone" data-id="' + s.id + '">Concluir</button><button class="btn ghost xs" data-act="openSale" data-id="' + s.id + '">Abrir</button></span></div>';
    }

    function routeOrder(ids) {
        const st = A.S().store, pts = ids.map(id => ({ id, g: A.sale(id).fulfillment.geo })); if (pts.length < 2) return ids.slice();
        let cur = { lat: st.lat, lng: st.lng }, left = pts.slice(), path = [];
        while (left.length) { let bi = 0, bd = 1e9; left.forEach((p, i) => { const d = A.km(cur, p.g); if (d < bd) { bd = d; bi = i; } }); const n = left.splice(bi, 1)[0]; path.push(n); cur = n.g; }
        const len = p => { let t = 0, c = { lat: st.lat, lng: st.lng }; p.forEach(x => { t += A.km(c, x.g); c = x.g; }); return t; };
        let improved = true, guard = 0;
        while (improved && guard++ < 40) { improved = false; for (let i = 0; i < path.length - 1; i++) for (let j = i + 1; j < path.length; j++) { const np = path.slice(0, i).concat(path.slice(i, j + 1).reverse(), path.slice(j + 1)); if (len(np) + 1e-9 < len(path)) { path = np; improved = true; } } }
        return path.map(p => p.id);
    }
    function routeStats(order) {
        const st = A.S().store; let c = { lat: st.lat, lng: st.lng }, d = 0; order.forEach(id => { const g = A.sale(id).fulfillment.geo; d += A.km(c, g); c = g; });
        const road = d * 1.3, min = Math.round(road / 25 * 60 + order.length * 4); return { km: d, road, min };
    }

    function renderSide(list, order) {
        const U = A.ui.map, el = document.getElementById('mp-side'); if (!el) return; const st = A.S().store;
        const selN = U.sel.length;
        let routeBox = '';
        if (order.length) {
            const r = routeStats(order);
            routeBox = '<div class="route-box"><div class="route-h">' + ic('route') + '<b>Rota sugerida</b><span class="muted sm">' + order.length + ' parada(s)</span></div><ol class="route-l">' + order.map(id => { const s = A.sale(id); return '<li><b>' + esc(A.custName(s)) + '</b><small>' + esc(s.fulfillment.address) + '</small></li>'; }).join('') + '</ol>' +
                '<p class="muted sm">Cerca de <b>' + A.fmtKm(r.km) + '</b> em linha reta, ' + A.fmtKm(r.road) + ' estimados por ruas, uns <b>' + r.min + ' min</b> com paradas. Estimativa: confira no app de navegação.</p>' +
                '<div class="route-a"><button class="btn primary sm" data-act="mapGmaps">' + ic('ext') + 'Abrir no Google Maps</button><button class="btn ghost sm" data-act="mapCopy">Copiar roteiro</button><button class="btn ghost sm" data-act="mapAssign">' + ic('truck') + 'Entregador</button></div></div>';
        }
        el.innerHTML = '<div class="side-h"><b>' + list.length + ' entrega(s)</b><span class="muted sm">' + selN + ' selecionada(s)</span></div>' +
            '<div class="side-a"><button class="btn ghost xs" data-act="mapAll">Selecionar todas</button><button class="btn ghost xs" data-act="mapNone">Limpar</button><button class="btn primary xs" data-act="mapRoute" ' + (selN ? '' : 'disabled') + '>' + ic('route') + 'Montar rota</button></div>' + routeBox +
            '<div class="dl-list">' + (list.length ? list.map(s => {
                const f = s.fulfillment, km = A.km(st, f.geo), sel = U.sel.indexOf(s.id) >= 0, pos = order.indexOf(s.id), fin = A.saleFinance(s);
                return '<div class="dl ' + (sel ? 'sel' : '') + '"><label class="check"><input type="checkbox" data-chg="mapSel" data-id="' + s.id + '" ' + (sel ? 'checked' : '') + ' aria-label="Selecionar entrega de ' + esc(A.custName(s)) + '"></label><button class="dl-main" data-act="mapFocus" data-id="' + s.id + '">' +
                    '<b>' + (pos >= 0 ? '<span class="ord">' + (pos + 1) + '</span>' : '') + esc(A.custName(s)) + '</b><small>' + esc(f.address) + '</small><span class="dl-meta">' + A.dot(A.stColor(f.status)) + esc(A.status(f.status).label) + '<span class="sep-sp"></span>' + esc(A.fmtKm(km)) + '<span class="sep-sp"></span>' + esc(f.date ? A.fmtShort(f.date) + (f.time ? ' ' + f.time : '') : 'sem data') + (fin.open ? '<span class="sep-sp"></span><span class="t-warn">cobrar ' + esc(A.money(fin.open)) + '</span>' : '') + (f.courier ? '<span class="sep-sp"></span>' + esc(f.courier) : '') + '</span></button></div>';
            }).join('') : A.empty('Nenhuma entrega neste filtro', 'Troque o filtro ou registre uma venda com atendimento de entrega.')) + '</div>' +
            '<p class="hint pt">' + esc(st.name) + ': ' + esc(st.address) + '. Os círculos tracejados no mapa são as faixas de frete configuradas.</p>';
    }

    A.chg.mapF = el => { A.ui.map.f = el.value; A.ui.map.route = null; refreshMap(true); };
    A.chg.mapCourier = el => { A.ui.map.courier = el.value; A.ui.map.route = null; refreshMap(true); };
    A.chg.mapSel = el => { const U = A.ui.map, i = U.sel.indexOf(el.dataset.id); if (el.checked && i < 0) U.sel.push(el.dataset.id); if (!el.checked && i >= 0) U.sel.splice(i, 1); U.route = null; refreshMap(false); };
    A.acts.mapToggle = el => { const U = A.ui.map, i = U.sel.indexOf(el.dataset.id); if (i >= 0) U.sel.splice(i, 1); else U.sel.push(el.dataset.id); U.route = null; if (M) M.map.closePopup(); refreshMap(false); };
    A.acts.mapAll = () => { const U = A.ui.map; U.sel = deliveries().map(s => s.id); U.route = null; refreshMap(false); };
    A.acts.mapNone = () => { const U = A.ui.map; U.sel = []; U.route = null; refreshMap(false); };
    A.acts.mapFocus = el => { const U = A.ui.map; U.focus = el.dataset.id; if (M && M.markers[U.focus]) { const m = M.markers[U.focus]; M.map.setView(m.getLatLng(), 16); m.openPopup(); U.focus = null; } };
    A.acts.mapRoute = () => { const U = A.ui.map; if (!U.sel.length) return; U.route = routeOrder(U.sel); refreshMap(false); if (M) { const st = A.S().store, pts = [[st.lat, st.lng]].concat(U.route.map(id => { const g = A.sale(id).fulfillment.geo; return [g.lat, g.lng]; })); M.map.fitBounds(pts, { padding: [50, 50], maxZoom: 15 }); } };
    A.acts.mapDone = el => { const s = A.sale(el.dataset.id), d = A.S().statuses.find(x => x.done); if (!s || !d) return; s.fulfillment.status = d.id; A.save(); A.toast('Entrega concluída.'); if (M) M.map.closePopup(); refreshMap(false); };
    A.acts.mapGmaps = () => {
        const U = A.ui.map, st = A.S().store, o = U.route || []; if (!o.length) return;
        const g = id => { const p = A.sale(id).fulfillment.geo; return p.lat + ',' + p.lng; };
        const use = o.slice(0, 10); if (o.length > 10) A.toast('O Google Maps aceita até 10 paradas. Abri as 10 primeiras.', 'err');
        const url = 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + st.lat + ',' + st.lng + '&destination=' + g(use[use.length - 1]) + (use.length > 1 ? '&waypoints=' + encodeURIComponent(use.slice(0, -1).map(g).join('|')) : '');
        window.open(url, '_blank', 'noopener');
    };
    A.acts.mapCopy = () => {
        const U = A.ui.map, st = A.S().store, o = U.route || []; if (!o.length) return;
        const txt = 'Roteiro de entregas, ' + A.fmtDate(T()) + '\nSaída: ' + st.name + ' (' + st.address + ')\n\n' + o.map((id, i) => { const s = A.sale(id), f = s.fulfillment, fin = A.saleFinance(s); return (i + 1) + '. ' + A.custName(s) + '\n   ' + f.address + (s.customerPhone ? '\n   Tel.: ' + s.customerPhone : '') + '\n   Venda ' + A.pad(s.number) + (fin.open ? ', cobrar na entrega: ' + A.money(fin.open) : ', já pago') + (f.note ? '\n   Obs.: ' + f.note : ''); }).join('\n\n');
        const ok = () => A.toast('Roteiro copiado. Cole no WhatsApp do entregador.');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, () => A.download('roteiro-entregas.txt', txt)); else A.download('roteiro-entregas.txt', txt);
    };
    A.acts.mapAssign = () => {
        const U = A.ui.map, ids = U.route && U.route.length ? U.route : U.sel; if (!ids.length) return;
        A.form({
            title: 'Atribuir entregador', submit: 'Aplicar', fields: [{ key: 'courier', label: 'Nome do entregador', type: 'text', ph: 'Ex.: Rafael' }, { key: 'rota', label: 'Marcar os pedidos como "Em rota"', type: 'check' }],
            values: { courier: '', rota: true }, onSubmit: v => { if (!v.courier) return 'Informe o nome do entregador.'; ids.forEach(id => { const s = A.sale(id); s.fulfillment.courier = v.courier; if (v.rota && A.S().statuses.some(x => x.id === 'rota')) s.fulfillment.status = 'rota'; }); A.save(); A.toast(ids.length + ' pedido(s) com ' + v.courier + '.'); refreshMap(false); }
        });
    };
})();
