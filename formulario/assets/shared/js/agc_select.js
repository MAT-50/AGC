/**
 * AGC Analytics — Universal Custom Dropdown (AgcSelect)
 * Fonte Canônica Única (shared/js/agc_select.js)
 *
 * Transforma elementos <select> nativos em dropdowns flutuantes modernos e padronizados
 * (100% offline-first, Light/Dark mode, acessível via teclado, imune a overflow de cards/tabelas),
 * mantendo o <select> nativo totalmente sincronizado para listeners 'change', 'onchange' e FormData.
 */
(function(global) {
    'use strict';

    var CHEVRON_SVG = '<svg class="agc-select-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    var CHECK_SVG = '<svg class="agc-select-check" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

    var menuEl = null;
    var activeCtx = null;
    var highlightedIdx = -1;
    var instances = new WeakMap();
    var bodyObserver = null;

    function escHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function ensureMenu() {
        if (menuEl) return menuEl;
        menuEl = document.createElement('div');
        menuEl.className = 'agc-select-menu';
        menuEl.setAttribute('role', 'listbox');
        menuEl.style.display = 'none';
        document.body.appendChild(menuEl);

        document.addEventListener('mousedown', function(e) {
            if (!activeCtx) return;
            if (menuEl.contains(e.target) || activeCtx.trigger.contains(e.target)) return;
            closeMenu();
        });

        window.addEventListener('resize', repositionMenu, { passive: true });
        window.addEventListener('scroll', repositionMenu, true);

        return menuEl;
    }

    function closeMenu(returnFocus) {
        if (!activeCtx) return;
        var ctx = activeCtx;
        activeCtx = null;
        highlightedIdx = -1;
        if (menuEl) {
            menuEl.style.display = 'none';
            menuEl.classList.remove('is-open');
        }
        ctx.wrapper.classList.remove('is-open');
        ctx.trigger.setAttribute('aria-expanded', 'false');
        if (returnFocus) ctx.trigger.focus();
    }

    function repositionMenu() {
        if (!activeCtx || !menuEl || menuEl.style.display === 'none') return;
        var rect = activeCtx.trigger.getBoundingClientRect();
        var vw = window.innerWidth;
        var vh = window.innerHeight;
        var minW = Math.max(rect.width, 150);

        menuEl.style.minWidth = minW + 'px';
        menuEl.style.maxWidth = Math.min(Math.max(rect.width + 120, 320), vw - 24) + 'px';

        var menuRect = menuEl.getBoundingClientRect();
        var menuH = Math.min(menuRect.height || 240, 280);
        var menuW = Math.max(menuRect.width, minW);

        var left = rect.left;
        if (left + menuW > vw - 12) {
            left = Math.max(12, rect.right - menuW);
        }

        var spaceBelow = vh - rect.bottom - 12;
        var spaceAbove = rect.top - 12;
        var top;
        if (spaceBelow >= menuH || spaceBelow >= spaceAbove) {
            top = rect.bottom + 5;
            menuEl.style.maxHeight = Math.max(120, Math.min(280, spaceBelow)) + 'px';
        } else {
            var h = Math.min(menuH, spaceAbove);
            top = Math.max(12, rect.top - h - 5);
            menuEl.style.maxHeight = Math.max(120, Math.min(280, spaceAbove)) + 'px';
        }

        menuEl.style.left = left + 'px';
        menuEl.style.top = top + 'px';
    }

    function syncTrigger(ctx) {
        var sel = ctx.select;
        var opt = sel.options[sel.selectedIndex] || sel.options[0];
        var label = opt ? opt.textContent.trim() : '';
        ctx.labelEl.textContent = label || 'Selecione...';
        ctx.trigger.classList.toggle('is-placeholder', !opt || opt.value === '');
        ctx.trigger.disabled = !!sel.disabled;
        ctx.wrapper.classList.toggle('is-disabled', !!sel.disabled);
        ctx.wrapper.style.display = (sel.style.display === 'none') ? 'none' : '';
        ctx.trigger.title = sel.title || label;
    }

    function renderOptions(ctx) {
        var menu = ensureMenu();
        var sel = ctx.select;
        var html = '';
        var selectedIndex = sel.selectedIndex;

        for (var i = 0; i < sel.options.length; i++) {
            var opt = sel.options[i];
            var txt = opt.textContent.trim();
            if (!txt && opt.value === '') continue;
            var isSel = i === selectedIndex;
            var isDis = !!opt.disabled;
            html += '<button type="button" class="agc-select-option'
                + (isSel ? ' is-selected' : '')
                + (isDis ? ' is-disabled' : '')
                + '" role="option" aria-selected="' + (isSel ? 'true' : 'false')
                + '" data-idx="' + i + '"' + (isDis ? ' disabled' : '') + '>'
                + '<span class="agc-select-option-label">' + escHtml(txt) + '</span>'
                + (isSel ? CHECK_SVG : '')
                + '</button>';
        }

        menu.innerHTML = html || '<div class="agc-select-empty">Nenhuma opção disponível</div>';
        highlightedIdx = selectedIndex;

        menu.querySelectorAll('.agc-select-option:not(.is-disabled)').forEach(function(btn) {
            btn.addEventListener('click', function() {
                var idx = parseInt(btn.getAttribute('data-idx'), 10);
                selectOption(ctx, idx);
            });
            btn.addEventListener('mouseenter', function() {
                setHighlight(parseInt(btn.getAttribute('data-idx'), 10));
            });
        });
    }

    function setHighlight(optIdx) {
        if (!menuEl) return;
        highlightedIdx = optIdx;
        menuEl.querySelectorAll('.agc-select-option').forEach(function(btn) {
            var idx = parseInt(btn.getAttribute('data-idx'), 10);
            var active = idx === optIdx;
            btn.classList.toggle('is-highlighted', active);
            if (active && btn.scrollIntoView) {
                btn.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    function selectOption(ctx, idx) {
        var sel = ctx.select;
        if (idx < 0 || idx >= sel.options.length) return;
        var changed = sel.selectedIndex !== idx;
        sel.selectedIndex = idx;
        syncTrigger(ctx);
        closeMenu(true);
        if (changed) {
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function openMenu(ctx) {
        if (ctx.select.disabled) return;
        if (activeCtx === ctx) {
            closeMenu(false);
            return;
        }
        closeMenu(false);
        activeCtx = ctx;
        renderOptions(ctx);
        var menu = ensureMenu();
        menu.style.display = 'block';
        ctx.wrapper.classList.add('is-open');
        ctx.trigger.setAttribute('aria-expanded', 'true');
        repositionMenu();
        requestAnimationFrame(function() {
            if (menuEl) menuEl.classList.add('is-open');
        });
    }

    function hookSelectProperties(ctx) {
        var sel = ctx.select;
        var proto = HTMLSelectElement.prototype;
        var valDesc = Object.getOwnPropertyDescriptor(proto, 'value');
        var idxDesc = Object.getOwnPropertyDescriptor(proto, 'selectedIndex');
        try {
            if (valDesc && valDesc.configurable) {
                Object.defineProperty(sel, 'value', {
                    get: function() { return valDesc.get.call(this); },
                    set: function(v) {
                        valDesc.set.call(this, v);
                        syncTrigger(ctx);
                    },
                    configurable: true
                });
            }
            if (idxDesc && idxDesc.configurable) {
                Object.defineProperty(sel, 'selectedIndex', {
                    get: function() { return idxDesc.get.call(this); },
                    set: function(v) {
                        idxDesc.set.call(this, v);
                        syncTrigger(ctx);
                    },
                    configurable: true
                });
            }
        } catch (e) {}
    }

    function enhance(selectEl) {
        if (!selectEl || selectEl.tagName !== 'SELECT') return null;
        if (instances.has(selectEl)) {
            syncTrigger(instances.get(selectEl));
            return instances.get(selectEl);
        }
        if (selectEl.multiple || selectEl.size > 1) return null;
        if (selectEl.dataset.nativeSelect === 'true' || selectEl.dataset.searchableInit === '1' || selectEl.dataset.agcSelectInit === '1') {
            return null;
        }
        if (selectEl.closest('.searchable-select-wrapper')) return null;

        selectEl.dataset.agcSelectInit = '1';

        var wrapper = document.createElement('span');
        wrapper.className = 'agc-select-wrapper';
        if (
            selectEl.classList.contains('chart-mode-select') ||
            selectEl.classList.contains('compact-select') ||
            selectEl.classList.contains('select-modo-valores-chart') ||
            selectEl.closest('.chart-header')
        ) {
            wrapper.classList.add('agc-select-compact');
        }
        if (selectEl.id === 'select-modo-valores-global' || selectEl.dataset.agcSelect === 'inline') {
            wrapper.classList.add('agc-select-inline');
        }
        if (selectEl.classList.contains('table-select') || selectEl.closest('table')) {
            wrapper.classList.add('agc-select-table');
        }

        // Preserva largura e margens explícitas se definidas no select original
        if (selectEl.style.width) wrapper.style.width = selectEl.style.width;
        if (selectEl.style.minWidth) wrapper.style.minWidth = selectEl.style.minWidth;
        if (selectEl.style.maxWidth) wrapper.style.maxWidth = selectEl.style.maxWidth;
        if (selectEl.style.marginLeft) wrapper.style.marginLeft = selectEl.style.marginLeft;
        if (selectEl.style.marginRight) wrapper.style.marginRight = selectEl.style.marginRight;

        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'agc-select-trigger';
        trigger.setAttribute('role', 'combobox');
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        var labelEl = document.createElement('span');
        labelEl.className = 'agc-select-label';
        trigger.appendChild(labelEl);
        trigger.insertAdjacentHTML('beforeend', CHEVRON_SVG);

        selectEl.parentNode.insertBefore(wrapper, selectEl);
        wrapper.appendChild(selectEl);
        wrapper.appendChild(trigger);
        selectEl.classList.add('agc-select-native-hidden');

        var ctx = { select: selectEl, wrapper: wrapper, trigger: trigger, labelEl: labelEl };
        instances.set(selectEl, ctx);

        syncTrigger(ctx);
        hookSelectProperties(ctx);

        trigger.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            openMenu(ctx);
        });

        trigger.addEventListener('keydown', function(e) {
            var isOpen = activeCtx === ctx;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!isOpen) {
                    openMenu(ctx);
                    return;
                }
                var opts = Array.prototype.slice.call(menuEl.querySelectorAll('.agc-select-option:not(.is-disabled)'));
                if (!opts.length) return;
                var curPos = opts.findIndex(function(b) { return parseInt(b.getAttribute('data-idx'), 10) === highlightedIdx; });
                var nextPos = e.key === 'ArrowDown'
                    ? (curPos + 1) % opts.length
                    : (curPos - 1 + opts.length) % opts.length;
                setHighlight(parseInt(opts[nextPos].getAttribute('data-idx'), 10));
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!isOpen) {
                    openMenu(ctx);
                } else if (highlightedIdx >= 0) {
                    selectOption(ctx, highlightedIdx);
                }
            } else if (e.key === 'Escape' && isOpen) {
                e.preventDefault();
                closeMenu(true);
            } else if (e.key === 'Tab' && isOpen) {
                closeMenu(false);
            }
        });

        selectEl.addEventListener('change', function() {
            syncTrigger(ctx);
        });

        // Observa mudanças nas <option> ou atributo disabled
        var optObs = new MutationObserver(function() {
            syncTrigger(ctx);
            if (activeCtx === ctx) {
                renderOptions(ctx);
                repositionMenu();
            }
        });
        optObs.observe(selectEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'style'] });

        return ctx;
    }

    function initAll(root) {
        var scope = root || document;
        scope.querySelectorAll('select').forEach(enhance);

        if (!bodyObserver && typeof MutationObserver !== 'undefined' && document.body) {
            bodyObserver = new MutationObserver(function(mutations) {
                mutations.forEach(function(m) {
                    m.addedNodes.forEach(function(node) {
                        if (node.nodeType !== 1) return;
                        if (node.tagName === 'SELECT') {
                            enhance(node);
                        } else if (node.querySelectorAll) {
                            node.querySelectorAll('select').forEach(enhance);
                        }
                    });
                });
            });
            bodyObserver.observe(document.body, { childList: true, subtree: true });
        }
    }

    function refresh(selectEl) {
        if (selectEl && instances.has(selectEl)) {
            syncTrigger(instances.get(selectEl));
        } else {
            document.querySelectorAll('select[data-agc-select-init="1"]').forEach(function(s) {
                if (instances.has(s)) syncTrigger(instances.get(s));
            });
        }
    }

    global.AgcSelect = Object.freeze({
        enhance: enhance,
        initAll: initAll,
        refresh: refresh,
        close: closeMenu
    });
})(typeof window !== 'undefined' ? window : globalThis);
