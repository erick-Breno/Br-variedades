/* Inicialização */
(function () {
    'use strict';
    const A = window.A;
    const q = new URLSearchParams(location.search);
    if (q.get('reset') === '1') { try { localStorage.removeItem(A.LS); } catch (e) { /* ignora */ } }
    A.load(); A.initChartDefaults();
    document.getElementById('nav').innerHTML = A.NAV.map(n => '<a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + A.ic(n[2]) + '<span>' + n[1] + '</span></a>').join('');
    document.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('clickable') && e.target.dataset.act) { e.preventDefault(); e.target.click(); }
    });
    A.render();
})();
