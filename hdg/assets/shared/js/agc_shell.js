/**
 * AGC Analytics — Ecosystem App Shell, Switcher & Unified Theme Sync
 * Fonte Canônica Única (shared/js/agc_shell.js)
 *
 * Responsabilidades:
 * 1. Sincronização unificada do tema Claro/Escuro (chave mestre `agc-theme`,
 *    mantendo retrocompatibilidade total com `pedigree-theme`, `dashboard-theme` e `darkMode`).
 * 2. Menu flutuante App Switcher no emblema DNA (.agc-brand-badge / .brand-badge),
 *    adaptando-se automaticamente ao ambiente (Local XAMPP vs. GitHub Pages vs. Offline).
 * 3. Utilitário de handoff 1-clique (Gerador com IA -> Formulário Clínico) via localStorage.
 */
(function(global) {
    'use strict';

    var THEME_MASTER_KEY = 'agc-theme';
    var HANDOFF_KEY = 'agc_handoff_hf_v1';
    var HANDOFF_TTL_MS = 1000 * 60 * 30; // 30 minutos

    var ICONS = {
        grid: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
        chart: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
        book: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
        clipboard: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
        sparkles: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>',
        users: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        dna: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m17 6-2.5-2.5"/><path d="m7 18 2.5 2.5"/></svg>',
        refresh: '<svg class="agc-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
        external: '<svg class="agc-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
        chevron: '<svg class="agc-switcher-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
    };

    function safeStorageGet(k) {
        try { return localStorage.getItem(k); } catch (_) { return null; }
    }

    function safeStorageSet(k, v) {
        try { localStorage.setItem(k, v); } catch (_) {}
    }

    function safeStorageRemove(k) {
        try { localStorage.removeItem(k); } catch (_) {}
    }

    // 1. SINCRONIZAÇÃO UNIFICADA DE TEMA CLARO / ESCURO
    function writeUnifiedTheme(theme) {
        var norm = theme === 'dark' ? 'dark' : 'light';
        safeStorageSet(THEME_MASTER_KEY, norm);
        safeStorageSet('pedigree-theme', norm);
        safeStorageSet('dashboard-theme', norm);
        safeStorageSet('darkMode', norm === 'dark' ? 'enabled' : 'disabled');
    }

    function detectInitialTheme() {
        var master = safeStorageGet(THEME_MASTER_KEY);
        if (master === 'dark' || master === 'light') return master;
        var dash = safeStorageGet('dashboard-theme');
        if (dash === 'dark' || dash === 'light') return dash;
        var ped = safeStorageGet('pedigree-theme');
        if (ped === 'dark' || ped === 'light') return ped;
        var hdg = safeStorageGet('darkMode');
        if (hdg === 'enabled') return 'dark';
        if (hdg === 'disabled') return 'light';
        return null;
    }

    // Sincroniza imediatamente antes dos scripts DOMContentLoaded das páginas
    (function bootstrapThemeSync() {
        var isRecalcular = /\/Recalcular\//i.test(window.location.pathname || '');
        if (isRecalcular) return; // Mantém tema escuro padrão no Recalcular
        var current = detectInitialTheme();
        if (current) {
            writeUnifiedTheme(current);
        }
    })();

    var themeObserverAttached = false;
    function attachThemeObserver(preserveDefault) {
        if (themeObserverAttached || preserveDefault) return;
        themeObserverAttached = true;

        var syncing = false;
        var obs = new MutationObserver(function() {
            if (syncing) return;
            var attr = document.documentElement.getAttribute('data-theme');
            if (attr === 'dark' || attr === 'light') {
                if (safeStorageGet(THEME_MASTER_KEY) !== attr) {
                    writeUnifiedTheme(attr);
                }
            }
        });
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

        // Sincronização em tempo real entre abas abertas na mesma origem
        window.addEventListener('storage', function(e) {
            if (!e || e.key !== THEME_MASTER_KEY) return;
            var next = e.newValue;
            if (next !== 'dark' && next !== 'light') return;
            if (document.documentElement.getAttribute('data-theme') === next) return;
            syncing = true;
            document.documentElement.setAttribute('data-theme', next);
            if (typeof global.Dashboard !== 'undefined' && typeof global.Dashboard.configurarTema === 'function') {
                global.Dashboard.temaAtual = next;
                global.Dashboard.atualizarIconeTema();
                if (typeof global.Dashboard.renderizarGraficos === 'function') {
                    global.Dashboard.renderizarGraficos();
                }
            } else if (typeof global.atualizarIconeTema === 'function') {
                global.atualizarIconeTema(next);
            }
            setTimeout(function() { syncing = false; }, 60);
        });
    }

    // 2. DETECÇÃO DE AMBIENTE E CONSTRUÇÃO DE ROTAS DO APP SWITCHER
    function detectEnvironment(currentApp) {
        var path = (window.location.pathname || '').replace(/\\/g, '/');
        var host = (window.location.hostname || '').toLowerCase();
        var proto = window.location.protocol || '';

        if (
            global.AGC_BUILD_TARGET === 'github_pages' ||
            /github_pages\/AGC(\/|$)/i.test(path) ||
            host.endsWith('github.io')
        ) {
            return 'public';
        }

        if (/\/Antigravity\//i.test(path)) {
            if (proto === 'http:' || proto === 'https:') return 'local_http';
            return 'local_file';
        }

        if (currentApp === 'dashboards' && typeof global.DADOS_COORTE_INJETADOS !== 'undefined') {
            return 'offline_standalone';
        }

        return 'public';
    }

    function getLocalBaseUrl() {
        var href = window.location.href;
        var idx = href.search(/\/Antigravity\//i);
        if (idx >= 0) {
            return href.slice(0, idx + '/Antigravity/'.length);
        }
        return '../';
    }

    function buildMenuItems(currentApp, env) {
        var isSubdirPublic = currentApp === 'docs' || currentApp === 'formulario' || currentApp === 'gerador_ia';
        var pubPrefix = isSubdirPublic ? '../' : '';

        if (env === 'local_http' || env === 'local_file') {
            var base = getLocalBaseUrl();
            var isFile = env === 'local_file';
            return [
                {
                    section: 'Ecossistema Local (XAMPP)',
                    items: [
                        { id: 'hub', label: 'Portal AGC (Início)', desc: 'Visão geral dos 6 sistemas', href: base + 'index.php', icon: 'grid', hidden: isFile },
                        { id: 'dashboards', label: 'Dashboards Analíticos', desc: 'Bioestatística, KPIs e coorte', href: isFile ? base + 'Dashboards/github_pages/AGC/index.html' : base + 'Dashboards/index.php', icon: 'chart' },
                        { id: 'docs', label: 'Catálogo Visual & Guia', desc: 'Busca semântica dos 77 elementos', href: base + 'Dashboards/docs/index.html', icon: 'book' },
                        { id: 'formulario', label: 'Formulário Clínico', desc: 'Coleta REDCap + CDSS NCCN', href: isFile ? base + 'Dashboards/github_pages/AGC/formulario/index.html' : base + 'Formul%C3%A1rio/index.php', icon: 'clipboard' },
                        { id: 'gerador_ia', label: 'Gerador com IA', desc: 'Prontuário → Heredograma + JSON v1.3', href: isFile ? base + 'Dashboards/github_pages/AGC/hdg/index.html' : base + 'Gerador%20com%20IA/index.php', icon: 'sparkles' },
                        { id: 'historia_familiar', label: 'História Familiar', desc: 'Construtor didático em 2 abas', href: base + 'Hist%C3%B3ria%20Familiar/index.php', icon: 'users', hidden: isFile }
                    ]
                },
                {
                    section: 'Institucional & Operação',
                    items: [
                        { id: 'heredograma', label: 'Heredograma (REDCap)', desc: 'Visualizador institucional Zero-Trust', href: base + 'Heredograma/index.php', icon: 'dna', hidden: isFile },
                        { id: 'heredograma_demo', label: 'Heredograma (Demo)', desc: '5 casos demonstrativos offline', href: base + 'Heredograma/demo.html', icon: 'dna' },
                        { id: 'recalcular', label: 'Recalcular REDCap', desc: 'Recálculo paralelo 2x em lote', href: base + 'Recalcular/recalcular.php', icon: 'refresh', hidden: isFile }
                    ]
                }
            ];
        }

        if (env === 'offline_standalone') {
            return [
                {
                    section: 'Suíte Pública AGC Analytics',
                    items: [
                        { id: 'dashboards', label: 'Dashboards (Online)', desc: 'Versão pública mat-50.github.io/AGC', href: 'https://mat-50.github.io/AGC/', icon: 'chart', external: true },
                        { id: 'formulario', label: 'Formulário Clínico', desc: 'Coleta REDCap + CDSS NCCN', href: 'https://mat-50.github.io/AGC/formulario/', icon: 'clipboard', external: true },
                        { id: 'gerador_ia', label: 'Gerador com IA', desc: 'Prontuário → Heredograma SVG', href: 'https://mat-50.github.io/AGC/hdg/', icon: 'sparkles', external: true },
                        { id: 'heredograma_ext', label: 'Heredograma FMRP-USP', desc: 'Acesso protegido (rge.fmrp.usp.br)', href: 'https://rge.fmrp.usp.br/hdg/', icon: 'dna', external: true }
                    ]
                }
            ];
        }

        // Ambiente público (GitHub Pages / build estática) — estritamente LGPD (sem módulos locais)
        return [
            {
                section: 'Suíte Pública AGC Analytics',
                items: [
                    { id: 'dashboards', label: 'Dashboards Analíticos', desc: 'Painel analítico (coorte sintética)', href: pubPrefix + 'index.html', icon: 'chart' },
                    { id: 'docs', label: 'Catálogo Visual & Guia', desc: 'Busca semântica dos 77 elementos', href: pubPrefix + 'docs/index.html', icon: 'book' },
                    { id: 'formulario', label: 'Formulário Clínico', desc: 'Coleta REDCap + CDSS NCCN', href: pubPrefix + 'formulario/index.html', icon: 'clipboard' },
                    { id: 'gerador_ia', label: 'Gerador com IA', desc: 'Prontuário → Heredograma SVG', href: pubPrefix + 'hdg/index.html', icon: 'sparkles' }
                ]
            },
            {
                section: 'Acesso Institucional',
                items: [
                    { id: 'heredograma_ext', label: 'Heredograma FMRP-USP', desc: 'Servidor institucional protegido', href: 'https://rge.fmrp.usp.br/hdg/', icon: 'dna', external: true }
                ]
            }
        ];
    }

    function getFormularioUrl(currentApp) {
        var env = detectEnvironment(currentApp);
        if (env === 'local_http') {
            return getLocalBaseUrl() + 'Formul%C3%A1rio/index.php?from_ia=1';
        }
        if (env === 'local_file') {
            return getLocalBaseUrl() + 'Dashboards/github_pages/AGC/formulario/index.html?from_ia=1';
        }
        if (env === 'public') {
            return '../formulario/index.html?from_ia=1';
        }
        return '../formulario/index.html?from_ia=1';
    }

    // 3. MENU FLUTUANTE DO APP SWITCHER
    var switcherPopover = null;
    var activeTrigger = null;

    function closeSwitcher() {
        if (!switcherPopover) return;
        switcherPopover.style.display = 'none';
        switcherPopover.classList.remove('is-open');
        if (activeTrigger) {
            activeTrigger.classList.remove('is-open');
            activeTrigger.setAttribute('aria-expanded', 'false');
        }
    }

    function positionSwitcher(trigger) {
        if (!switcherPopover || !trigger) return;
        var rect = trigger.getBoundingClientRect();
        var vw = window.innerWidth;
        var popW = 295;
        var left = rect.left;
        if (left + popW > vw - 12) left = Math.max(12, vw - popW - 12);
        switcherPopover.style.left = left + 'px';
        switcherPopover.style.top = (rect.bottom + 8) + 'px';
    }

    function renderSwitcherPopover(currentApp, env) {
        if (!switcherPopover) {
            switcherPopover = document.createElement('div');
            switcherPopover.className = 'agc-switcher-popover';
            switcherPopover.setAttribute('role', 'menu');
            switcherPopover.style.display = 'none';
            document.body.appendChild(switcherPopover);

            document.addEventListener('mousedown', function(e) {
                if (!switcherPopover || switcherPopover.style.display === 'none') return;
                if (switcherPopover.contains(e.target)) return;
                if (activeTrigger && activeTrigger.contains(e.target)) return;
                closeSwitcher();
            });
            document.addEventListener('keydown', function(e) {
                if (e.key === 'Escape') closeSwitcher();
            });
            window.addEventListener('resize', function() {
                if (switcherPopover && switcherPopover.style.display === 'block' && activeTrigger) {
                    positionSwitcher(activeTrigger);
                }
            });
        }

        var groups = buildMenuItems(currentApp, env);
        var envLabel = env === 'local_http' ? 'Local XAMPP' : (env === 'public' ? 'GitHub Pages' : 'Offline');
        var html = '<div class="agc-switcher-header">'
            + '<span class="agc-switcher-title">Ecossistema AGC Analytics</span>'
            + '<span class="agc-switcher-env">' + envLabel + '</span>'
            + '</div>';

        groups.forEach(function(g) {
            var visible = g.items.filter(function(it) { return !it.hidden; });
            if (!visible.length) return;
            html += '<div class="agc-switcher-section">' + g.section + '</div>';
            visible.forEach(function(it) {
                var isCur = it.id === currentApp;
                var targetAttr = it.external ? ' target="_blank" rel="noopener noreferrer"' : '';
                html += '<a class="agc-switcher-item' + (isCur ? ' is-current' : '') + '" href="' + it.href + '"' + targetAttr + ' role="menuitem">'
                    + '<span class="agc-switcher-item-icon">' + (ICONS[it.icon] || ICONS.dna) + '</span>'
                    + '<span class="agc-switcher-item-body">'
                    + '<span class="agc-switcher-item-name">' + it.label + (it.external ? ' ' + ICONS.external : '') + '</span>'
                    + '<span class="agc-switcher-item-desc">' + it.desc + '</span>'
                    + '</span>'
                    + (isCur ? '<span class="agc-switcher-current-pill">Atual</span>' : '')
                    + '</a>';
            });
        });

        switcherPopover.innerHTML = html;
    }

    function attachSwitcherToBadge(currentApp, env) {
        var badge = document.querySelector('.agc-brand-badge, .brand-badge');
        if (!badge || badge.dataset.agcSwitcherInit === '1') return;
        badge.dataset.agcSwitcherInit = '1';

        badge.classList.add('agc-switcher-trigger');
        badge.setAttribute('role', 'button');
        badge.setAttribute('tabindex', '0');
        badge.setAttribute('aria-haspopup', 'menu');
        badge.setAttribute('aria-expanded', 'false');
        badge.setAttribute('title', 'Trocar módulo do ecossistema AGC Analytics');

        // Adiciona indicador discreto de dropdown no canto inferior direito do emblema
        if (!badge.querySelector('.agc-switcher-dot-caret')) {
            var dot = document.createElement('span');
            dot.className = 'agc-switcher-dot-caret';
            dot.innerHTML = ICONS.chevron;
            badge.appendChild(dot);
        }

        function toggle(e) {
            e.preventDefault();
            e.stopPropagation();
            if (switcherPopover && switcherPopover.style.display === 'block' && activeTrigger === badge) {
                closeSwitcher();
                return;
            }
            activeTrigger = badge;
            renderSwitcherPopover(currentApp, env);
            switcherPopover.style.display = 'block';
            badge.classList.add('is-open');
            badge.setAttribute('aria-expanded', 'true');
            positionSwitcher(badge);
            requestAnimationFrame(function() {
                if (switcherPopover) switcherPopover.classList.add('is-open');
            });
        }

        badge.addEventListener('click', toggle);
        badge.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' || e.key === ' ') toggle(e);
        });
    }

    // 4. HANDOFF 1-CLIQUE: GERADOR COM IA -> FORMULÁRIO CLÍNICO (JSON v1.3)
    function savePedigreeHandoff(payload, sourceLabel) {
        if (!payload || !Array.isArray(payload.parentes)) return false;
        var envelope = {
            version: '1.3',
            createdAt: Date.now(),
            source: sourceLabel || 'Gerador com IA',
            payload: payload
        };
        try {
            localStorage.setItem(HANDOFF_KEY, JSON.stringify(envelope));
            return true;
        } catch (err) {
            console.warn('Falha ao salvar handoff no localStorage:', err);
            return false;
        }
    }

    function readPedigreeHandoff() {
        var raw = safeStorageGet(HANDOFF_KEY);
        if (!raw) return null;
        try {
            var env = JSON.parse(raw);
            if (!env || !env.payload || !Array.isArray(env.payload.parentes)) return null;
            if (env.createdAt && (Date.now() - env.createdAt > HANDOFF_TTL_MS)) {
                safeStorageRemove(HANDOFF_KEY);
                return null;
            }
            return env;
        } catch (_) {
            return null;
        }
    }

    function clearPedigreeHandoff() {
        safeStorageRemove(HANDOFF_KEY);
    }

    function init(opts) {
        var cfg = opts || {};
        var currentApp = cfg.currentApp || 'dashboards';
        var env = detectEnvironment(currentApp);
        attachThemeObserver(!!cfg.preserveDefaultTheme);

        var run = function() {
            attachSwitcherToBadge(currentApp, env);
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', run);
        } else {
            run();
        }
    }

    global.AgcShell = Object.freeze({
        init: init,
        writeUnifiedTheme: writeUnifiedTheme,
        detectEnvironment: detectEnvironment,
        getFormularioUrl: getFormularioUrl,
        savePedigreeHandoff: savePedigreeHandoff,
        readPedigreeHandoff: readPedigreeHandoff,
        clearPedigreeHandoff: clearPedigreeHandoff
    });
})(typeof window !== 'undefined' ? window : globalThis);
