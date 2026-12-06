/**
 * AGC Analytics — Motor Compartilhado da Tabela de Parentes e Comboboxes
 * Fonte Canônica Única (shared/js/tabela_core.js)
 * Consumido por: Gerador com IA/, História Familiar/ e Formulário/ (+ tabela_adapter.js)
 */

/**
 * Gerenciador da Tabela de Parentes
 * FMRP-USP - Ambulatório de Aconselhamento Genético do Câncer (AGC)
 * 
 * Regras estritas:
 * - codA: Campo aberto com validação em tempo real (^Z?[A-O][1-9]\d*$)
 * - codB e codC: Campos abertos permitindo exclusivamente números inteiros (>= 0)
 * - Proibição e detecção de códigos idênticos (A.B.C) em 2 linhas
 * - Novo parente adicionado com campos vazios (exceto Estado Vital = "Vivo")
 * - Compactação sequencial ao remover (ex: ao remover A2, A3 vira A2, A4 vira A3...)
 * - Auto-correção de buracos de sequência na digitação (ex: A5 vira A3 se não houver A3 nem A4)
 * - Sexo antes de Parentesco com reatividade mútua de gênero (Irmã + M = Irmão)
 */

/**
 * Utilitário de escape de HTML
 */
function escapeHTML(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Normalizador de strings para buscas case-insensitive e acento-insensíveis em Português
 */
function normalizarTextoParentesco(texto) {
    return (texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

/**
 * Controlador de Combobox com Busca e Autocompletar para o Campo Parentesco
 * Permite digitar livremente, abre dropdown e filtra por correspondência (ex: "MA" -> Mãe, Irmã, parentes maternos),
 * seleciona automaticamente quando houver match exato do termo digitado.
 */
const ParentescoCombobox = {
    menuEl: null,
    activeInput: null,
    activeWrapper: null,
    activeRowIndex: null,
    highlightedIndex: -1,
    filteredItems: [],
    onSelectCallback: null,

    init: function() {
        if (this.menuEl) return;

        this.menuEl = document.createElement("div");
        this.menuEl.id = "parentesco-floating-menu";
        this.menuEl.className = "parentesco-floating-menu";

        // Estilos estruturais inline garantem funcionamento mesmo em caso de cache de CSS do navegador
        Object.assign(this.menuEl.style, {
            position: "fixed",
            zIndex: "99999",
            display: "none",
            maxHeight: "240px",
            overflowY: "auto",
            padding: "4px 0",
            borderRadius: "8px",
            boxShadow: "0 12px 28px -4px rgba(0, 0, 0, 0.25), 0 8px 12px -6px rgba(0, 0, 0, 0.2)",
            background: "var(--bg-card-solid, #ffffff)",
            border: "1px solid var(--border-color, #cbd5e1)",
            color: "var(--text-main, #0f172a)"
        });

        document.body.appendChild(this.menuEl);

        // Fecha ao clicar fora
        document.addEventListener("mousedown", (e) => {
            if (!this.menuEl || this.menuEl.style.display === "none") return;
            if (this.menuEl.contains(e.target)) return;
            if (this.activeWrapper && this.activeWrapper.contains(e.target)) return;
            this.fechar();
        });

        // Reposiciona ao rolar a janela ou a tabela
        window.addEventListener("scroll", () => this.reposicionar(), { passive: true });
        window.addEventListener("resize", () => this.reposicionar(), { passive: true });
        const tableWrapper = document.querySelector(".table-wrapper");
        if (tableWrapper) {
            tableWrapper.addEventListener("scroll", () => this.reposicionar(), { passive: true });
        }
    },

    destacarTermo: function(label, query) {
        if (!query || !query.trim()) return escapeHTML(label);
        const normLabel = normalizarTextoParentesco(label);
        const normQuery = normalizarTextoParentesco(query);
        const idx = normLabel.indexOf(normQuery);
        if (idx === -1) return escapeHTML(label);

        let res = "";
        let cursor = 0;
        let searchFrom = 0;
        while ((searchFrom = normLabel.indexOf(normQuery, cursor)) !== -1) {
            res += escapeHTML(label.slice(cursor, searchFrom));
            res += `<mark class="combobox-highlight" style="background:rgba(14, 165, 233, 0.25); color:var(--accent, #0ea5e9); font-weight:700; border-radius:2px; padding:0 2px;">${escapeHTML(label.slice(searchFrom, searchFrom + normQuery.length))}</mark>`;
            cursor = searchFrom + normQuery.length;
        }
        res += escapeHTML(label.slice(cursor));
        return res;
    },

    abrir: function(wrapper, input, rowIndex, onSelect, filtroInicial = null) {
        this.init();
        // Fecha outros menus flutuantes ativos (inclusive SearchableSelect do Formulário)
        if (window.SearchableSelect && typeof window.SearchableSelect.fechar === "function") {
            window.SearchableSelect.fechar();
        }
        if (this.activeWrapper && this.activeWrapper !== wrapper) {
            this.activeWrapper.classList.remove("is-open");
        }
        this.activeWrapper = wrapper;
        this.activeInput = input;
        this.activeRowIndex = rowIndex;
        this.onSelectCallback = onSelect;
        this.highlightedIndex = -1;

        if (wrapper) wrapper.classList.add("is-open");

        this.filtrar(filtroInicial !== null ? filtroInicial : input.value);
        this.menuEl.classList.add("is-active");
        this.menuEl.style.display = "block";
        this.reposicionar();
    },

    obterItemPorTexto: function(texto, rowIndex = null) {
        if (!texto || !texto.trim()) return null;
        const norm = normalizarTextoParentesco(texto);
        const normSemPrep = norm.replace(/\b(de|do|da|dos|das)\b/g, "").replace(/\s+/g, " ").trim();
        const parente = (rowIndex !== null && TabelaParentes.parentes[rowIndex]) ? TabelaParentes.parentes[rowIndex] : null;
        const codA = parente ? (parente.codA || "").toUpperCase().trim() : "";
        const isZRow = codA.startsWith("Z");

        // 1. Se a linha for cônjuge (Z) ou a busca contém termos de cônjuge, prioriza opções contextuais de cônjuges
        const isSpouseQuery = ["conj", "espos", "marid", "mulher", "madrast", "padrast"].some(t => norm.includes(t));
        if (isZRow || isSpouseQuery) {
            const opcoesConjuges = TabelaParentes.obterOpcoesConjuges(rowIndex);
            const matchConjuge = opcoesConjuges.find(item => {
                const nItem = normalizarTextoParentesco(item.label);
                const nItemSemPrep = nItem.replace(/\b(de|do|da|dos|das)\b/g, "").replace(/\s+/g, " ").trim();
                return nItem === norm || nItemSemPrep === normSemPrep;
            });
            if (matchConjuge) return matchConjuge;
        }

        // 2. Busca no dicionário de parentescos consanguíneos
        const matchDict = DICIONARIO_PARENTESCOS.find(item => normalizarTextoParentesco(item.label) === norm);
        if (matchDict) return matchDict;

        // 3. Fallback para opções de cônjuges caso não tenha encontrado no dicionário consanguíneo
        const opcoesFallback = TabelaParentes.obterOpcoesConjuges(rowIndex);
        return opcoesFallback.find(item => {
            const nItem = normalizarTextoParentesco(item.label);
            const nItemSemPrep = nItem.replace(/\b(de|do|da|dos|das)\b/g, "").replace(/\s+/g, " ").trim();
            return nItem === norm || nItemSemPrep === normSemPrep;
        }) || null;
    },

    fechar: function() {
        if (this.activeInput && this.activeInput._selectTimeoutId) {
            clearTimeout(this.activeInput._selectTimeoutId);
            this.activeInput._selectTimeoutId = null;
        }
        if (this.menuEl) {
            this.menuEl.classList.remove("is-active");
            this.menuEl.style.display = "none";
        }
        if (this.activeWrapper) this.activeWrapper.classList.remove("is-open");

        if (this.activeInput && this.activeRowIndex !== null) {
            const parente = TabelaParentes.parentes[this.activeRowIndex];
            if (parente) {
                const valDigitado = this.activeInput.value.trim();
                if (valDigitado === "") {
                    this.activeInput.value = "";
                    if (parente.parentesco !== "") {
                        parente.parentesco = "";
                        TabelaParentes.sincronizarHeredograma();
                    }
                } else {
                    const matchVal = this.obterItemPorTexto(valDigitado, this.activeRowIndex);
                    if (matchVal) {
                        this.activeInput.value = matchVal.label;
                        if (parente.parentesco !== matchVal.label && this.onSelectCallback) {
                            this.onSelectCallback(this.activeRowIndex, matchVal.label, true, matchVal);
                        }
                    } else {
                        this.activeInput.value = parente.parentesco || "";
                    }
                }
            }
        }

        this.activeWrapper = null;
        this.activeInput = null;
        this.activeRowIndex = null;
        this.highlightedIndex = -1;
    },

    reposicionar: function() {
        if (!this.menuEl || this.menuEl.style.display === "none" || !this.activeInput) return;

        const rect = this.activeInput.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
            this.fechar();
            return;
        }

        const menuHeight = Math.min(this.menuEl.scrollHeight || 220, 240);
        const espacoAbaixo = window.innerHeight - rect.bottom;
        const abrirParaCima = espacoAbaixo < menuHeight && rect.top > menuHeight;

        const top = abrirParaCima ? (rect.top - menuHeight - 4) : (rect.bottom + 4);
        const left = Math.max(8, rect.left);
        const width = Math.max(rect.width, 320);

        this.menuEl.style.position = "fixed";
        this.menuEl.style.top = `${top}px`;
        this.menuEl.style.left = `${left}px`;
        this.menuEl.style.width = `${width}px`;
        this.menuEl.style.zIndex = "99999";
    },

    filtrar: function(query) {
        if (!this.menuEl) return;
        const normQuery = normalizarTextoParentesco(query);
        const querySemHifen = normQuery.replace(/[-_]/g, " ");

        const parenteAtual = this.activeRowIndex !== null ? TabelaParentes.parentes[this.activeRowIndex] : null;
        const codAAtual = parenteAtual ? (parenteAtual.codA || "").toUpperCase().trim() : "";
        const isZRow = codAAtual.startsWith("Z");

        // Palavras-chave indicando busca intencional por cônjuge / afinidade no campo parentesco
        const isSpouseQuery = [
            "conj", "espos", "marid", "mulher", "madrast", "padrast", "afinid"
        ].some(term => normQuery.includes(term));

        let listaBase = [];
        if (isZRow || isSpouseQuery) {
            listaBase = TabelaParentes.obterOpcoesConjuges(this.activeRowIndex);
        } else {
            listaBase = DICIONARIO_PARENTESCOS;
        }

        if (!normQuery) {
            this.filteredItems = [...listaBase];
        } else {
            this.filteredItems = listaBase.filter(item => {
                const normItem = normalizarTextoParentesco(item.label);
                const itemSemHifen = normItem.replace(/[-_]/g, " ");
                const matchCod = item.codA && (
                    normalizarTextoParentesco(item.codA).includes(normQuery) || 
                    normalizarTextoParentesco(item.codA.replace(".", "")).includes(normQuery)
                );
                return normItem.includes(normQuery) || itemSemHifen.includes(querySemHifen) || matchCod;
            });
        }

        this.renderizarOpcoes(query);
    },

    renderizarOpcoes: function(queryHighlight = "") {
        this.menuEl.innerHTML = "";

        if (this.filteredItems.length === 0) {
            const empty = document.createElement("div");
            empty.className = "parentesco-menu-empty";
            empty.style.padding = "10px 14px";
            empty.style.color = "var(--text-muted, #64748b)";
            empty.style.fontStyle = "italic";
            empty.style.textAlign = "center";
            empty.textContent = "Nenhum parentesco correspondente";
            this.menuEl.appendChild(empty);
            return;
        }

        const parenteAtual = this.activeRowIndex !== null ? TabelaParentes.parentes[this.activeRowIndex] : null;
        const valorSelecionado = parenteAtual ? (parenteAtual.parentesco || "") : "";

        this.filteredItems.forEach((item, idx) => {
            const rowEl = document.createElement("div");
            rowEl.className = "parentesco-menu-item";
            rowEl.style.display = "flex";
            rowEl.style.justifyContent = "space-between";
            rowEl.style.alignItems = "center";
            rowEl.style.padding = "7px 12px";
            rowEl.style.cursor = "pointer";
            rowEl.style.transition = "background 0.12s ease";

            if (idx === this.highlightedIndex) {
                rowEl.classList.add("is-highlighted");
                rowEl.style.background = "rgba(14, 165, 233, 0.14)";
            }
            if (item.label === valorSelecionado) {
                rowEl.classList.add("is-selected");
                rowEl.style.fontWeight = "700";
                rowEl.style.background = "rgba(14, 165, 233, 0.2)";
            }

            const labelSpan = document.createElement("span");
            labelSpan.innerHTML = this.destacarTermo(item.label, queryHighlight);
            labelSpan.style.flex = "1 1 auto";
            labelSpan.style.overflow = "hidden";
            labelSpan.style.textOverflow = "ellipsis";
            labelSpan.style.whiteSpace = "nowrap";

            if (item.isDynamicSpouse && item.codA) {
                const hintSpan = document.createElement("span");
                hintSpan.className = "spouse-code-hint";
                hintSpan.textContent = ` [${item.codA}]`;
                hintSpan.style.opacity = "0.75";
                hintSpan.style.fontSize = "11px";
                hintSpan.style.fontFamily = "monospace";
                hintSpan.style.color = "var(--accent, #0ea5e9)";
                hintSpan.style.marginLeft = "4px";
                labelSpan.appendChild(hintSpan);
            }

            const badgesContainer = document.createElement("div");
            badgesContainer.className = "parentesco-badges-container";
            badgesContainer.style.display = "inline-flex";
            badgesContainer.style.alignItems = "center";
            badgesContainer.style.justifyContent = "flex-end";
            badgesContainer.style.gap = "5px";
            badgesContainer.style.marginLeft = "auto";
            badgesContainer.style.width = "53px";
            badgesContainer.style.minWidth = "53px";
            badgesContainer.style.flexShrink = "0";

            // 1. Badge de Grau de Parentesco (1°, 2°, 3°, 4°, N para cônjuges, P para probando)
            const g = (item.grau !== undefined && item.grau !== null) ? String(item.grau).trim().toUpperCase() : "";
            if (g) {
                const grauNum = g.replace("°", "");
                const badgeGrau = document.createElement("span");
                badgeGrau.className = `parentesco-degree-badge grau-${grauNum.toLowerCase()}`;
                
                // Exibe 1°, 2°, 3°, 4° ou P, N
                const textoGrau = ["1", "2", "3", "4"].includes(grauNum) ? `${grauNum}°` : g;
                badgeGrau.textContent = textoGrau;
                badgeGrau.style.fontSize = "10px";
                badgeGrau.style.fontWeight = "700";
                badgeGrau.style.width = "27px";
                badgeGrau.style.minWidth = "27px";
                badgeGrau.style.maxWidth = "27px";
                badgeGrau.style.height = "18px";
                badgeGrau.style.display = "inline-flex";
                badgeGrau.style.alignItems = "center";
                badgeGrau.style.justifyContent = "center";
                badgeGrau.style.padding = "0";
                badgeGrau.style.borderRadius = "4px";
                badgeGrau.style.boxSizing = "border-box";
                badgeGrau.style.lineHeight = "1";

                if (grauNum === "1") {
                    badgeGrau.title = "1º Grau de Parentesco (50% de genes compartilhados)";
                    badgeGrau.style.background = "rgba(220, 38, 38, 0.14)";
                    badgeGrau.style.color = "#dc2626";
                    badgeGrau.style.border = "1px solid rgba(220, 38, 38, 0.4)";
                } else if (grauNum === "2") {
                    badgeGrau.title = "2º Grau de Parentesco (25% de genes compartilhados)";
                    badgeGrau.style.background = "rgba(234, 88, 12, 0.14)";
                    badgeGrau.style.color = "#ea580c";
                    badgeGrau.style.border = "1px solid rgba(234, 88, 12, 0.4)";
                } else if (grauNum === "3") {
                    badgeGrau.title = "3º Grau de Parentesco (12.5% de genes compartilhados)";
                    badgeGrau.style.background = "rgba(22, 163, 74, 0.14)";
                    badgeGrau.style.color = "#16a34a";
                    badgeGrau.style.border = "1px solid rgba(22, 163, 74, 0.4)";
                } else if (grauNum === "N") {
                    badgeGrau.title = "Não-Consanguíneo (Cônjuge / Parceiro)";
                    badgeGrau.style.background = "rgba(124, 58, 237, 0.14)";
                    badgeGrau.style.color = "#7c3aed";
                    badgeGrau.style.border = "1px solid rgba(124, 58, 237, 0.4)";
                } else if (grauNum === "P") {
                    badgeGrau.title = "Probando (Caso Índice / Referência)";
                    badgeGrau.style.background = "rgba(13, 148, 136, 0.14)";
                    badgeGrau.style.color = "#0d9488";
                    badgeGrau.style.border = "1px solid rgba(13, 148, 136, 0.4)";
                } else {
                    badgeGrau.title = `${textoGrau} Grau de Parentesco`;
                    badgeGrau.style.background = "rgba(146, 64, 14, 0.14)";
                    badgeGrau.style.color = "#92400e";
                    badgeGrau.style.border = "1px solid rgba(146, 64, 14, 0.4)";
                }
                badgesContainer.appendChild(badgeGrau);
            }

            // 2. Badge de Sexo (M, F ou I)
            const badgeSpan = document.createElement("span");
            const s = (item.sexo || "I").toUpperCase();
            badgeSpan.className = `parentesco-gender-badge ${s.toLowerCase()}`;
            badgeSpan.textContent = s;
            badgeSpan.style.fontSize = "10px";
            badgeSpan.style.fontWeight = "700";
            badgeSpan.style.width = "21px";
            badgeSpan.style.minWidth = "21px";
            badgeSpan.style.maxWidth = "21px";
            badgeSpan.style.height = "18px";
            badgeSpan.style.display = "inline-flex";
            badgeSpan.style.alignItems = "center";
            badgeSpan.style.justifyContent = "center";
            badgeSpan.style.padding = "0";
            badgeSpan.style.borderRadius = "4px";
            badgeSpan.style.boxSizing = "border-box";
            badgeSpan.style.lineHeight = "1";

            if (s === "F") {
                badgeSpan.style.background = "rgba(192, 38, 211, 0.14)";
                badgeSpan.style.color = "#c026d3";
                badgeSpan.style.border = "1px solid rgba(192, 38, 211, 0.4)";
                badgeSpan.title = "Sexo Feminino";
            } else if (s === "M") {
                badgeSpan.style.background = "rgba(37, 99, 235, 0.14)";
                badgeSpan.style.color = "#2563eb";
                badgeSpan.style.border = "1px solid rgba(37, 99, 235, 0.4)";
                badgeSpan.title = "Sexo Masculino";
            } else {
                badgeSpan.style.background = "rgba(100, 116, 139, 0.14)";
                badgeSpan.style.color = "#64748b";
                badgeSpan.style.border = "1px solid rgba(100, 116, 139, 0.4)";
                badgeSpan.title = "Sexo Indeterminado";
            }

            badgesContainer.appendChild(badgeSpan);

            rowEl.appendChild(labelSpan);
            rowEl.appendChild(badgesContainer);

            rowEl.addEventListener("mouseenter", () => {
                rowEl.style.background = "rgba(14, 165, 233, 0.14)";
            });
            rowEl.addEventListener("mouseleave", () => {
                if (idx !== this.highlightedIndex && item.label !== valorSelecionado) {
                    rowEl.style.background = "transparent";
                }
            });

            rowEl.addEventListener("mousedown", (e) => {
                e.preventDefault();
                this.selecionarItem(item);
            });

            this.menuEl.appendChild(rowEl);
        });

        const highlightedEl = this.menuEl.querySelector(".is-highlighted, .is-selected");
        if (highlightedEl) {
            highlightedEl.scrollIntoView({ block: "nearest" });
        }

        this.reposicionar();
    },

    selecionarItem: function(itemOrLabel) {
        if (!this.activeInput || this.activeRowIndex === null) return;
        const label = (typeof itemOrLabel === "object" && itemOrLabel !== null) ? itemOrLabel.label : itemOrLabel;
        const itemObj = (typeof itemOrLabel === "object" && itemOrLabel !== null)
            ? itemOrLabel
            : this.obterItemPorTexto(label, this.activeRowIndex);

        this.activeInput.value = label;
        if (this.onSelectCallback) {
            this.onSelectCallback(this.activeRowIndex, label, true, itemObj);
        }
        this.fechar();
    },

    attach: function(wrapper, input, btnArrow, rowIndex, onSelect) {
        // Garante posicionamento estrutural absoluto e relativo
        wrapper.style.position = "relative";
        wrapper.style.display = "flex";
        wrapper.style.alignItems = "center";
        wrapper.style.width = "100%";
        wrapper.style.minWidth = "180px";
        wrapper.style.maxWidth = "300px";

        input.style.width = "100%";
        input.style.paddingRight = "28px";
        input.style.boxSizing = "border-box";

        btnArrow.style.position = "absolute";
        btnArrow.style.right = "6px";
        btnArrow.style.top = "50%";
        btnArrow.style.transform = "translateY(-50%)";
        btnArrow.style.background = "transparent";
        btnArrow.style.border = "none";
        btnArrow.style.cursor = "pointer";
        btnArrow.style.zIndex = "2";
        btnArrow.style.padding = "3px";
        input.addEventListener("focus", () => {
            this.abrir(wrapper, input, rowIndex, onSelect, "");
            clearTimeout(input._selectTimeoutId);
            input._selectTimeoutId = setTimeout(() => {
                if (document.activeElement === input) {
                    if (typeof input.setSelectionRange === "function" && input.value) {
                        input.setSelectionRange(0, input.value.length);
                    } else if (typeof input.select === "function") {
                        input.select();
                    }
                }
            }, 10);
        });

        input.addEventListener("blur", () => {
            clearTimeout(input._selectTimeoutId);
        });

        input.addEventListener("mousedown", (e) => {
            if (e.shiftKey) {
                e.preventDefault();
                input.focus();
            }
        });

        input.addEventListener("click", () => {
            if (!this.menuEl || !this.menuEl.classList.contains("is-active")) {
                this.abrir(wrapper, input, rowIndex, onSelect, "");
            }
        });

        input.addEventListener("input", (e) => {
            const digitado = e.target.value;
            if (!this.menuEl || !this.menuEl.classList.contains("is-active")) {
                this.abrir(wrapper, input, rowIndex, onSelect, digitado);
            } else {
                this.filtrar(digitado);
            }

            // "Se for digitado corretamente seleciona automaticamente o parentesco digitado"
            const normDigitado = normalizarTextoParentesco(digitado);
            if (normDigitado) {
                const matchExato = this.obterItemPorTexto(digitado, rowIndex);
                if (matchExato) {
                    if (onSelect) {
                        onSelect(rowIndex, matchExato.label, false, matchExato);
                    }
                    this.renderizarOpcoes(digitado);
                }
            }
        });

        input.addEventListener("keydown", (e) => {
            const isOpen = this.menuEl && this.menuEl.classList.contains("is-active");

            if (e.key === "ArrowDown") {
                e.preventDefault();
                if (!isOpen) {
                    this.abrir(wrapper, input, rowIndex, onSelect, "");
                    return;
                }
                if (this.filteredItems.length > 0) {
                    this.highlightedIndex = Math.min(this.highlightedIndex + 1, this.filteredItems.length - 1);
                    this.renderizarOpcoes(input.value);
                }
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (isOpen && this.filteredItems.length > 0) {
                    this.highlightedIndex = Math.max(this.highlightedIndex - 1, 0);
                    this.renderizarOpcoes(input.value);
                }
            } else if (e.key === "Enter") {
                if (isOpen) {
                    e.preventDefault();
                    if (this.highlightedIndex >= 0 && this.highlightedIndex < this.filteredItems.length) {
                        this.selecionarItem(this.filteredItems[this.highlightedIndex]);
                    } else if (this.filteredItems.length === 1) {
                        this.selecionarItem(this.filteredItems[0]);
                    } else {
                        const match = this.obterItemPorTexto(input.value, rowIndex);
                        if (match) {
                            this.selecionarItem(match);
                        } else {
                            this.fechar();
                        }
                    }
                }
            } else if (e.key === "Escape") {
                if (isOpen) {
                    e.preventDefault();
                    this.fechar();
                }
            } else if (e.key === "Tab") {
                if (isOpen) {
                    const match = this.obterItemPorTexto(input.value, rowIndex);
                    if (match) {
                        input.value = match.label;
                        if (onSelect) onSelect(rowIndex, match.label, true, match);
                    }
                    this.fechar();
                }
            }
        });

        btnArrow.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.activeInput === input && this.menuEl && this.menuEl.classList.contains("is-active")) {
                this.fechar();
            } else {
                input.focus();
                this.abrir(wrapper, input, rowIndex, onSelect, "");
            }
        });
    }
};

/**
 * Controlador de Combobox com Busca e Autocompletar para o Campo de Diagnóstico
 * Permite digitar livremente, abre dropdown e filtra por correspondência (ex: "MA" -> Câncer de Mama, "PULM" -> Câncer de Pulmão),
 * destaca o termo buscado e seleciona com clique ou teclado.
 */
const DiagnosticoCombobox = {
    menuEl: null,
    activeInput: null,
    activeWrapper: null,
    activeRowEl: null,
    activeSexo: "F",
    highlightedIndex: -1,
    filteredItems: [],
    onSelectCallback: null,

    init: function() {
        if (this.menuEl) return;

        this.menuEl = document.createElement("div");
        this.menuEl.id = "diagnostico-floating-menu";
        this.menuEl.className = "diagnostico-floating-menu";

        Object.assign(this.menuEl.style, {
            position: "fixed",
            zIndex: "999999",
            display: "none",
            maxHeight: "250px",
            overflowY: "auto",
            padding: "4px 0",
            borderRadius: "8px",
            boxShadow: "0 12px 28px -4px rgba(0, 0, 0, 0.28), 0 8px 12px -6px rgba(0, 0, 0, 0.22)",
            background: "var(--bg-card-solid, #ffffff)",
            border: "1px solid var(--border-color, #cbd5e1)",
            color: "var(--text-main, #0f172a)"
        });

        document.body.appendChild(this.menuEl);

        // Fecha ao clicar fora
        document.addEventListener("mousedown", (e) => {
            if (!this.menuEl || this.menuEl.style.display === "none") return;
            if (this.menuEl.contains(e.target)) return;
            if (this.activeWrapper && this.activeWrapper.contains(e.target)) return;
            this.fechar();
        });

        window.addEventListener("scroll", () => this.reposicionar(), { passive: true });
        window.addEventListener("resize", () => this.reposicionar(), { passive: true });
        const modalBody = document.querySelector(".modal-body");
        if (modalBody) {
            modalBody.addEventListener("scroll", () => this.reposicionar(), { passive: true });
        }
    },

    destacarTermo: function(label, query) {
        if (!query || !query.trim()) return escapeHTML(label);
        const normLabel = normalizarTextoParentesco(label);
        const normQuery = normalizarTextoParentesco(query);
        const idx = normLabel.indexOf(normQuery);
        if (idx === -1) return escapeHTML(label);

        let res = "";
        let cursor = 0;
        let searchFrom = 0;
        while ((searchFrom = normLabel.indexOf(normQuery, cursor)) !== -1) {
            res += escapeHTML(label.slice(cursor, searchFrom));
            res += `<mark class="combobox-highlight" style="background:rgba(14, 165, 233, 0.25); color:var(--accent, #0ea5e9); font-weight:700; border-radius:2px; padding:0 2px;">${escapeHTML(label.slice(searchFrom, searchFrom + normQuery.length))}</mark>`;
            cursor = searchFrom + normQuery.length;
        }
        res += escapeHTML(label.slice(cursor));
        return res;
    },

    abrir: function(wrapper, input, rowEl, sexo, onSelect, filtroInicial = null) {
        this.init();
        if (this.activeWrapper && this.activeWrapper !== wrapper) {
            this.activeWrapper.classList.remove("is-open");
        }
        this.activeWrapper = wrapper;
        this.activeInput = input;
        this.activeRowEl = rowEl;
        this.activeSexo = sexo || "F";
        this.onSelectCallback = onSelect;
        this.highlightedIndex = -1;

        if (wrapper) wrapper.classList.add("is-open");

        this.filtrar(filtroInicial !== null ? filtroInicial : input.value);
        this.menuEl.classList.add("is-active");
        this.menuEl.style.display = "block";
        this.reposicionar();
    },

    obterItemPorTexto: function(texto, sexo) {
        if (!texto || !texto.trim()) return null;
        const norm = normalizarTextoParentesco(texto);
        const lista = obterListaTumoresPorSexo(sexo || this.activeSexo || "F");
        return lista.find(item => {
            const normLabel = normalizarTextoParentesco(item.label);
            const normEn = item.en ? normalizarTextoParentesco(item.en) : "";
            const normNorm = normalizarTextoParentesco(normalizarNomeTumor(item.label));
            return normLabel === norm || normEn === norm || normNorm === norm;
        }) || null;
    },

    fechar: function() {
        if (this.menuEl) {
            this.menuEl.classList.remove("is-active");
            this.menuEl.style.display = "none";
        }
        if (this.activeWrapper) this.activeWrapper.classList.remove("is-open");

        if (this.activeInput) {
            const val = this.activeInput.value.trim();
            if (val === "") {
                this.activeInput.value = "Sem histórico";
                const itemSemHist = this.obterItemPorTexto("Sem histórico", this.activeSexo);
                if (this.onSelectCallback && itemSemHist) {
                    this.onSelectCallback(itemSemHist);
                }
            } else {
                const matchVal = this.obterItemPorTexto(val, this.activeSexo);
                if (matchVal) {
                    this.activeInput.value = matchVal.label;
                    if (this.onSelectCallback) {
                        this.onSelectCallback(matchVal);
                    }
                }
            }
        }

        this.activeWrapper = null;
        this.activeInput = null;
        this.activeRowEl = null;
        this.highlightedIndex = -1;
    },

    reposicionar: function() {
        if (!this.menuEl || this.menuEl.style.display === "none" || !this.activeInput) return;

        const rect = this.activeInput.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
            this.fechar();
            return;
        }

        const menuHeight = Math.min(this.menuEl.scrollHeight || 220, 250);
        const espacoAbaixo = window.innerHeight - rect.bottom;
        const abrirParaCima = espacoAbaixo < menuHeight && rect.top > menuHeight;

        const top = abrirParaCima ? (rect.top - menuHeight - 4) : (rect.bottom + 4);
        const left = Math.max(8, rect.left);
        const width = Math.max(rect.width, 320);

        this.menuEl.style.position = "fixed";
        this.menuEl.style.top = `${top}px`;
        this.menuEl.style.left = `${left}px`;
        this.menuEl.style.width = `${width}px`;
        this.menuEl.style.zIndex = "999999";
    },

    filtrar: function(query) {
        if (!this.menuEl) return;
        const normQuery = normalizarTextoParentesco(query);
        const lista = obterListaTumoresPorSexo(this.activeSexo || "F");

        if (!normQuery) {
            this.filteredItems = [...lista];
        } else {
            this.filteredItems = lista.filter(item => {
                const normLabel = normalizarTextoParentesco(item.label);
                const normEn = item.en ? normalizarTextoParentesco(item.en) : "";
                return normLabel.includes(normQuery) || normEn.includes(normQuery);
            });
        }

        this.renderizarOpcoes(query);
    },

    renderizarOpcoes: function(queryHighlight = "") {
        this.menuEl.innerHTML = "";

        if (this.filteredItems.length === 0) {
            const empty = document.createElement("div");
            empty.className = "diagnostico-menu-empty";
            empty.style.padding = "10px 14px";
            empty.style.color = "var(--text-muted, #64748b)";
            empty.style.fontStyle = "italic";
            empty.style.textAlign = "center";
            empty.textContent = "Nenhum diagnóstico correspondente";
            this.menuEl.appendChild(empty);
            return;
        }

        const valorSelecionado = this.activeInput ? this.activeInput.value.trim() : "";

        this.filteredItems.forEach((item, idx) => {
            const rowEl = document.createElement("div");
            rowEl.className = "diagnostico-menu-item";
            rowEl.style.display = "flex";
            rowEl.style.justifyContent = "space-between";
            rowEl.style.alignItems = "center";
            rowEl.style.padding = "7px 12px";
            rowEl.style.cursor = "pointer";
            rowEl.style.transition = "background 0.12s ease";

            if (idx === this.highlightedIndex) {
                rowEl.classList.add("is-highlighted");
                rowEl.style.background = "rgba(14, 165, 233, 0.14)";
            }
            if (item.label === valorSelecionado) {
                rowEl.classList.add("is-selected");
                rowEl.style.fontWeight = "700";
                rowEl.style.background = "rgba(14, 165, 233, 0.2)";
            }

            const labelSpan = document.createElement("span");
            labelSpan.innerHTML = this.destacarTermo(item.label, queryHighlight);
            labelSpan.style.flex = "1 1 auto";
            labelSpan.style.overflow = "hidden";
            labelSpan.style.textOverflow = "ellipsis";
            labelSpan.style.whiteSpace = "nowrap";

            // Badge / Ponto visual indicativo do tipo
            const badgeSpan = document.createElement("span");
            badgeSpan.style.display = "inline-flex";
            badgeSpan.style.alignItems = "center";
            badgeSpan.style.gap = "4px";
            badgeSpan.style.flexShrink = "0";
            badgeSpan.style.marginLeft = "8px";

            if (item.code === "SEM_HIST" || item.label === "Sem histórico") {
                badgeSpan.innerHTML = `<span style="width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block;"></span><span style="font-size:10px; font-weight:700; color:#047857; background:rgba(16,185,129,0.12); padding:1px 5px; border-radius:3px; border:1px solid rgba(16,185,129,0.3);">Saudável</span>`;
            } else if (item.code === "HIST_DESC" || item.label === "Histórico desconhecido") {
                badgeSpan.innerHTML = `<span style="width:7px; height:7px; border-radius:50%; background:#9333ea; display:inline-block;"></span><span style="font-size:10px; font-weight:700; color:#7c3aed; background:rgba(147,51,234,0.12); padding:1px 5px; border-radius:3px; border:1px solid rgba(147,51,234,0.3);">Desc.</span>`;
            } else if (item.label === "Outro" || item.isOutro) {
                badgeSpan.innerHTML = `<span style="font-size:10px; font-weight:700; color:#475569; background:rgba(100,116,139,0.14); padding:1px 5px; border-radius:3px; border:1px solid rgba(100,116,139,0.3);">Livre</span>`;
            } else {
                const cor = PALETA_CORES_TUMORES[item.label] || "#3b82f6";
                badgeSpan.innerHTML = `<span style="width:10px; height:10px; min-width:10px; border-radius:50%; background:${cor}; display:inline-block; border:1px solid rgba(0,0,0,0.15);" title="Cor no Heredograma"></span>`;
            }

            rowEl.appendChild(labelSpan);
            rowEl.appendChild(badgeSpan);

            rowEl.addEventListener("mouseenter", () => {
                rowEl.style.background = "rgba(14, 165, 233, 0.14)";
            });
            rowEl.addEventListener("mouseleave", () => {
                if (idx !== this.highlightedIndex && item.label !== valorSelecionado) {
                    rowEl.style.background = "transparent";
                }
            });

            rowEl.addEventListener("mousedown", (e) => {
                e.preventDefault();
                this.selecionarItem(item);
            });

            this.menuEl.appendChild(rowEl);
        });

        const highlightedEl = this.menuEl.querySelector(".is-highlighted, .is-selected");
        if (highlightedEl) {
            highlightedEl.scrollIntoView({ block: "nearest" });
        }

        this.reposicionar();
    },

    selecionarItem: function(item) {
        if (!this.activeInput) return;
        this.activeInput.value = item.label;
        if (this.onSelectCallback) {
            this.onSelectCallback(item);
        }
        this.fechar();
    },

    attach: function(wrapper, input, btnArrow, rowEl, getSexoFn, onSelect) {
        wrapper.style.position = "relative";
        wrapper.style.display = "flex";
        wrapper.style.alignItems = "center";
        wrapper.style.flex = "1";
        wrapper.style.minWidth = "170px";

        input.style.width = "100%";
        input.style.paddingRight = "28px";
        input.style.boxSizing = "border-box";

        btnArrow.style.position = "absolute";
        btnArrow.style.right = "6px";
        btnArrow.style.top = "50%";
        btnArrow.style.transform = "translateY(-50%)";
        btnArrow.style.background = "transparent";
        btnArrow.style.border = "none";
        btnArrow.style.cursor = "pointer";
        btnArrow.style.zIndex = "2";
        btnArrow.style.padding = "3px";

        input.addEventListener("focus", () => {
            const sexo = typeof getSexoFn === "function" ? getSexoFn() : "F";
            this.abrir(wrapper, input, rowEl, sexo, onSelect, "");
            setTimeout(() => input.select(), 10);
        });

        input.addEventListener("click", () => {
            if (!this.menuEl || !this.menuEl.classList.contains("is-active")) {
                const sexo = typeof getSexoFn === "function" ? getSexoFn() : "F";
                this.abrir(wrapper, input, rowEl, sexo, onSelect, "");
            }
        });

        input.addEventListener("input", (e) => {
            const digitado = e.target.value;
            const sexo = typeof getSexoFn === "function" ? getSexoFn() : "F";
            if (!this.menuEl || !this.menuEl.classList.contains("is-active")) {
                this.abrir(wrapper, input, rowEl, sexo, onSelect, digitado);
            } else {
                this.filtrar(digitado);
            }

            const matchExato = this.obterItemPorTexto(digitado, sexo);
            if (matchExato && matchExato.label.toLowerCase() === digitado.trim().toLowerCase()) {
                if (onSelect) onSelect(matchExato);
            }
        });

        input.addEventListener("keydown", (e) => {
            const isOpen = this.menuEl && this.menuEl.classList.contains("is-active");

            if (e.key === "ArrowDown") {
                e.preventDefault();
                if (!isOpen) {
                    const sexo = typeof getSexoFn === "function" ? getSexoFn() : "F";
                    this.abrir(wrapper, input, rowEl, sexo, onSelect, "");
                } else if (this.filteredItems.length > 0) {
                    this.highlightedIndex = (this.highlightedIndex + 1) % this.filteredItems.length;
                    this.renderizarOpcoes(input.value);
                }
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                if (isOpen && this.filteredItems.length > 0) {
                    this.highlightedIndex = (this.highlightedIndex - 1 + this.filteredItems.length) % this.filteredItems.length;
                    this.renderizarOpcoes(input.value);
                }
            } else if (e.key === "Enter") {
                if (isOpen) {
                    e.preventDefault();
                    if (this.highlightedIndex >= 0 && this.highlightedIndex < this.filteredItems.length) {
                        this.selecionarItem(this.filteredItems[this.highlightedIndex]);
                    } else if (this.filteredItems.length > 0) {
                        this.selecionarItem(this.filteredItems[0]);
                    } else {
                        this.fechar();
                    }
                }
            } else if (e.key === "Escape") {
                if (isOpen) {
                    e.preventDefault();
                    e.stopPropagation();
                    this.fechar();
                }
            } else if (e.key === "Tab") {
                if (isOpen) {
                    if (this.highlightedIndex >= 0 && this.highlightedIndex < this.filteredItems.length) {
                        this.selecionarItem(this.filteredItems[this.highlightedIndex]);
                    }
                    this.fechar();
                }
            }
        });

        btnArrow.addEventListener("click", (e) => {
            e.stopPropagation();
            if (this.activeInput === input && this.menuEl && this.menuEl.classList.contains("is-active")) {
                this.fechar();
            } else {
                input.focus();
                const sexo = typeof getSexoFn === "function" ? getSexoFn() : "F";
                this.abrir(wrapper, input, rowEl, sexo, onSelect, "");
            }
        });
    }
};

const TabelaParentes = {
    config: {
        modo: "gerador_ia",
        travarProbando: false,
        habilitarExameGenetico: true
    },
    parentes: [],
    parenteEditandoIndex: null,

    _isProbando: function(p) {
        if (!p) return false;
        const a = (p.codA || "").toUpperCase().trim();
        const b = parseInt(p.codB, 10) || 0;
        const strC = (p.codC !== null && p.codC !== undefined) ? String(p.codC).trim() : "0";
        return a === "A1" && b === 0 && (strC === "" || strC === "0");
    },

    init: function() {
        ParentescoCombobox.init();
        DiagnosticoCombobox.init();
        this.carregarPreset("hboc");
        this.registrarEventosGlobais();
    },

    registrarEventosGlobais: function() {
        const inputDataAtendimento = document.getElementById("input-data-atendimento");
        if (inputDataAtendimento) {
            const hoje = new Date();
            const a = hoje.getFullYear();
            const m = String(hoje.getMonth() + 1).padStart(2, "0");
            const d = String(hoje.getDate()).padStart(2, "0");
            inputDataAtendimento.value = `${a}-${m}-${d}`;
            inputDataAtendimento.addEventListener("change", () => {
                this.recalcularTodasIdadesPorData();
            });
        }

        const btnAdd = document.getElementById("btn-add-parente");
        if (btnAdd) btnAdd.addEventListener("click", () => this.adicionarParente());

        const selectPreset = document.getElementById("select-preset-didatico");
        if (selectPreset) {
            selectPreset.addEventListener("change", (e) => {
                if (e.target.value) this.carregarPreset(e.target.value);
            });
        }

        const btnRandom = document.getElementById("btn-gerar-caso-aleatorio");
        if (btnRandom) {
            btnRandom.addEventListener("click", () => this.carregarCasoAleatorio());
        }

        const btnClear = document.getElementById("btn-clear-table");
        if (btnClear) {
            btnClear.addEventListener("click", () => {
                if (confirm("Deseja limpar toda a tabela de parentes?")) {
                    this.carregarPreset("branco");
                }
            });
        }

        const btnExportJson = document.getElementById("btn-export-json");
        if (btnExportJson) btnExportJson.addEventListener("click", () => this.exportarJSON());

        const btnSendForm = document.getElementById("btn-send-to-formulario");
        if (btnSendForm) btnSendForm.addEventListener("click", () => this.enviarParaFormulario());

        const fileInputImport = document.getElementById("input-import-json");
        if (fileInputImport) {
            fileInputImport.addEventListener("change", (e) => this.importarJSON(e));
        }

        const btnAddTumor = document.getElementById("btn-modal-add-tumor");
        if (btnAddTumor) btnAddTumor.addEventListener("click", () => this.adicionarLinhaTumorModal());

        const btnSaveDiags = document.getElementById("btn-modal-save-diags");
        if (btnSaveDiags) btnSaveDiags.addEventListener("click", () => this.salvarDiagnosticosModal());

        const selGenStatus = document.getElementById("modal-gen-status");
        if (selGenStatus) selGenStatus.addEventListener("change", () => this.atualizarReatividadeExameGenetico());

        const inGenGene = document.getElementById("modal-gen-gene");
        if (inGenGene) inGenGene.addEventListener("input", () => this.atualizarReatividadeExameGenetico());

        const inGenVariante = document.getElementById("modal-gen-variante");
        if (inGenVariante) inGenVariante.addEventListener("input", () => this.atualizarReatividadeExameGenetico());
    },

    /**
     * Obtém a data de referência clínica (data do atendimento / preenchimento da consulta)
     */
    obterDataReferencia: function() {
        const input = document.getElementById("input-data-atendimento");
        if (input && input.value) {
            const partes = input.value.split("-");
            if (partes.length === 3) {
                const a = parseInt(partes[0], 10);
                const m = parseInt(partes[1], 10) - 1;
                const d = parseInt(partes[2], 10);
                if (!isNaN(a) && !isNaN(m) && !isNaN(d)) {
                    return new Date(a, m, d);
                }
            }
        }
        return new Date();
    },

    /**
     * Retorna o ano da consulta e se a data está no começo do ano ou no fim do ano.
     * Ponto de virada: 1º de julho (semestre 2).
     * - Antes de 1 de julho (começo do ano): chuta que o parente AINDA NÃO fez aniversário.
     * - A partir de 1 de julho (fim do ano): chuta que o parente JÁ FEZ aniversário.
     */
    obterInfoAnoReferencia: function() {
        const dataRef = this.obterDataReferencia();
        const anoRef = dataRef.getFullYear();
        const pontoMedio = new Date(anoRef, 6, 1); // 1º de Julho
        const jaFezAniversario = dataRef >= pontoMedio;
        return { anoRef, jaFezAniversario, dataRef };
    },

    /**
     * Calcula a idade provável a partir do ano de nascimento:
     * - Começo do ano: idade = (anoRef - anoNasc) - 1
     * - Fim do ano: idade = anoRef - anoNasc
     */
    calcularIdadePorAnoNasc: function(anoNasc) {
        if (!anoNasc || isNaN(anoNasc)) return null;
        const { anoRef, jaFezAniversario } = this.obterInfoAnoReferencia();
        return jaFezAniversario ? (anoRef - anoNasc) : (anoRef - anoNasc - 1);
    },

    /**
     * Calcula o ano de nascimento provável a partir da idade:
     * - Começo do ano: anoNasc = anoRef - (idade + 1)
     * - Fim do ano: anoNasc = anoRef - idade
     */
    calcularAnoNascPorIdade: function(idade) {
        if (idade === null || idade === undefined || isNaN(idade)) return null;
        const { anoRef, jaFezAniversario } = this.obterInfoAnoReferencia();
        return jaFezAniversario ? (anoRef - idade) : (anoRef - (idade + 1));
    },

    /**
     * Atualiza as idades calculadas de todos os membros vivos caso o usuário altere a data da consulta
     */
    recalcularTodasIdadesPorData: function() {
        this.parentes.forEach(p => {
            if (p.anoNasc && p.estadoVital !== "Falecido") {
                p.idade = this.calcularIdadePorAnoNasc(p.anoNasc);
            }
        });
        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    carregarPreset: function(chavePreset) {
        const preset = CASOS_DIDATICOS[chavePreset];
        if (!preset) return;

        this.parentes = JSON.parse(JSON.stringify(preset.parentes)).map(p => {
            if (!p.exameGenetico) {
                p.exameGenetico = { status: "nao_realizado", gene: "", variante: "" };
            }
            return p;
        });

        const badgeDesc = document.getElementById("case-description-text");
        if (badgeDesc) badgeDesc.textContent = preset.descricao;

        this.renderizarTabela();
        this.sincronizarHeredograma();

        // Se o usuário estiver na tela do heredograma, reajusta visualização
        const viewHeredograma = document.getElementById("view-heredograma");
        if (viewHeredograma && viewHeredograma.style.display !== "none") {
            setTimeout(() => {
                if (window.HeredogramaEngine && typeof window.HeredogramaEngine.autoFit === "function") {
                    window.HeredogramaEngine.autoFit();
                }
            }, 60);
        }
    },

    /**
     * Gera e carrega uma família aleatória de Estresse Máximo (20+ parentes, 4 gerações, múltiplos casamentos)
     */
    carregarCasoAleatorio: function() {
        if (!window.GeradorCasosAleatorios || typeof window.GeradorCasosAleatorios.gerarCasoExtremo !== "function") {
            alert("Gerador de Casos Aleatórios não disponível.");
            return;
        }

        const caso = window.GeradorCasosAleatorios.gerarCasoExtremo();
        this.parentes = JSON.parse(JSON.stringify(caso.parentes)).map(p => {
            if (!p.exameGenetico) {
                p.exameGenetico = { status: "nao_realizado", gene: "", variante: "" };
            }
            return p;
        });

        const badgeDesc = document.getElementById("case-description-text");
        if (badgeDesc) badgeDesc.textContent = caso.descricao;

        const selectPreset = document.getElementById("select-preset-didatico");
        if (selectPreset) selectPreset.value = "";

        this.renderizarTabela();
        this.sincronizarHeredograma();

        const viewHeredograma = document.getElementById("view-heredograma");
        if (viewHeredograma && viewHeredograma.style.display !== "none") {
            setTimeout(() => {
                if (window.HeredogramaEngine && typeof window.HeredogramaEngine.autoFit === "function") {
                    window.HeredogramaEngine.autoFit();
                }
            }, 60);
        }
    },

    /**
     * Alterna para a visualização do Heredograma em Tela Cheia (Opção 2)
     */
    atualizarAbasAtivas: function(abaAtiva) {
        document.querySelectorAll('.tab-nav-btn').forEach(btn => {
            const isActive = btn.dataset.tab === abaAtiva;
            btn.classList.toggle('is-active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
    },

    abrirAbaIA: function() {
        const viewIA = document.getElementById("view-ia");
        const viewTabela = document.getElementById("view-tabela");
        const viewHeredograma = document.getElementById("view-heredograma");
        if (viewTabela) {
            viewTabela.style.display = "none";
            viewTabela.classList.remove("is-active-view");
        }
        if (viewHeredograma) {
            viewHeredograma.style.display = "none";
            viewHeredograma.classList.remove("is-active-view");
        }
        if (viewIA) {
            viewIA.style.display = "block";
            viewIA.classList.add("is-active-view");
        }
        this.atualizarAbasAtivas('ia');
    },

    abrirHeredograma: function() {
        const viewIA = document.getElementById("view-ia");
        const viewTabela = document.getElementById("view-tabela");
        const viewHeredograma = document.getElementById("view-heredograma");
        if (viewIA) {
            viewIA.style.display = "none";
            viewIA.classList.remove("is-active-view");
        }
        if (viewTabela) viewTabela.style.display = "none";
        if (viewHeredograma) {
            viewHeredograma.style.display = "block";
            viewHeredograma.classList.add("is-active-view");
        }
        if (viewTabela) viewTabela.classList.remove("is-active-view");

        this.atualizarAbasAtivas('heredograma');
        this.sincronizarHeredograma();

        setTimeout(() => {
            if (window.HeredogramaEngine && typeof window.HeredogramaEngine.autoFit === "function") {
                window.HeredogramaEngine.autoFit();
            }
        }, 80);
    },

    /**
     * Retorna da tela do Heredograma para a tela de edição da Tabela
     */
    voltarParaTabela: function() {
        const viewIA = document.getElementById("view-ia");
        const viewTabela = document.getElementById("view-tabela");
        const viewHeredograma = document.getElementById("view-heredograma");
        if (viewIA) {
            viewIA.style.display = "none";
            viewIA.classList.remove("is-active-view");
        }
        if (viewHeredograma) {
            viewHeredograma.style.display = "none";
            viewHeredograma.classList.remove("is-active-view");
        }
        if (viewTabela) {
            viewTabela.style.display = "block";
            viewTabela.classList.add("is-active-view");
        }
        this.atualizarAbasAtivas('tabela');
    },

    sincronizarHeredograma: function() {
        // Envia apenas parentes válidos e sem duplicidade para desenhar
        const parentesValidos = this.parentes.filter(p => {
            const vA = validarCodigoCodA(p.codA);
            if (!vA.valido) return false;

            if (vA.isConjuge) {
                p.isConjuge = true;
                const bVal = (p.codB !== "" && p.codB !== null && p.codB !== undefined) ? parseInt(p.codB, 10) : (vA.codB || 0);
                p.codB = bVal;
                const tronco = vA.parceiro.split('.')[0];
                p.parceiro = bVal > 0 ? `${tronco}.${bVal}` : vA.parceiro;
                if (p.codC === "" || p.codC === null || p.codC === undefined) p.codC = 0;
                return true;
            }

            if (p.codB === "" || p.codB === null || p.codB === undefined) p.codB = 0;
            if (p.codC === "" || p.codC === null || p.codC === undefined) p.codC = 0;
            return true;
        });

        HeredogramaEngine.renderizar(parentesValidos);
        const countBadges = document.querySelectorAll(".count-total-parentes, #count-total-parentes, #count-total-parentes-heredograma");
        countBadges.forEach(b => {
            b.textContent = `${this.parentes.length} membros`;
        });
    },

    /**
     * Verifica e sinaliza duplicidades de códigos (codA.codB.codC) em todas as linhas
     */
    verificarDuplicidades: function() {
        const contagem = {};
        this.parentes.forEach((p, idx) => {
            const a = (p.codA || "").trim().toUpperCase();
            const b = p.codB !== "" && p.codB !== null && p.codB !== undefined ? String(p.codB).trim() : "";
            const c = p.codC !== "" && p.codC !== null && p.codC !== undefined ? String(p.codC).trim() : "";

            if (a && b !== "" && c !== "") {
                const chave = `${a}.${b}.${c}`;
                if (!contagem[chave]) contagem[chave] = [];
                contagem[chave].push(idx);
            }
        });

        // Itera pelas linhas da tabela e aplica/remove classe de erro de duplicidade
        const tbody = document.getElementById("tbody-parentes");
        if (!tbody) return false;

        let temDuplicata = false;
        const rows = tbody.querySelectorAll("tr");

        rows.forEach((tr, idx) => {
            const p = this.parentes[idx];
            if (!p) return;

            const a = (p.codA || "").trim().toUpperCase();
            const b = p.codB !== "" && p.codB !== null && p.codB !== undefined ? String(p.codB).trim() : "";
            const c = p.codC !== "" && p.codC !== null && p.codC !== undefined ? String(p.codC).trim() : "";
            const chave = `${a}.${b}.${c}`;

            const inputs = tr.querySelectorAll(".table-input-code");
            if (a && b !== "" && c !== "" && contagem[chave] && contagem[chave].length > 1) {
                temDuplicata = true;
                tr.classList.add("has-duplicate-code");
                inputs.forEach(inp => {
                    inp.classList.add("is-duplicate");
                    inp.title = `Código Duplicado: já existe outro membro com a identificação ${chave}`;
                });
            } else {
                tr.classList.remove("has-duplicate-code");
                inputs.forEach(inp => {
                    inp.classList.remove("is-duplicate");
                });
            }
        });

        return temDuplicata;
    },

    /**
     * Gera dinamicamente a lista de cônjuges possíveis com base nos parentes
     * consanguíneos atualmente cadastrados na tabela.
     */
    obterOpcoesConjuges: function(linhaIndex = null) {
        const opcoes = [];
        const pAtual = (linhaIndex !== null && this.parentes[linhaIndex]) ? this.parentes[linhaIndex] : null;

        const proximoLivre = (numerosUsados, inicio = 1) => {
            let n = inicio;
            while (numerosUsados.includes(n)) n++;
            return n;
        };

        // Identifica todos os parentes consanguíneos tronculares cadastrados
        // (codA não começa com Z, codB === 0, codA preenchido)
        const parceirosPossiveis = [];

        // Garante que o Probando (A1) sempre esteja disponível para ter cônjuge
        const temProbando = this.parentes.some(item => (item.codA || "").trim().toUpperCase() === "A1");
        if (!temProbando) {
            parceirosPossiveis.push({ codA: "A1", parentesco: "Probando", sexo: "F" });
        }

        this.parentes.forEach((item, idx) => {
            if (idx === linhaIndex) return;
            const a = (item.codA || "").trim().toUpperCase();
            if (!a || a.startsWith("Z")) return;
            const b = parseInt(item.codB, 10) || 0;
            const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "").trim();
            const hasDotInC = strC.includes(".");
            const cNum = hasDotInC ? 0 : (parseInt(strC, 10) || 0);

            if (b === 0 && (strC === "" || strC === "0")) {
                if (!parceirosPossiveis.some(p => p.codA === a && (parseInt(p.codB, 10) || 0) === 0 && (String(p.codC || "").trim() === "" || String(p.codC || "").trim() === "0"))) {
                    parceirosPossiveis.push(item);
                }
            } else if (b > 0 && (strC === "" || strC === "0")) {
                // Descendentes que podem ter cônjuges: Filhos (A1.1, A1.2), Sobrinhos (A2.1), Primos (B2.1, C2.1)
                if (!parceirosPossiveis.some(p => p.codA === a && (parseInt(p.codB, 10) || 0) === b && (String(p.codC || "").trim() === "" || String(p.codC || "").trim() === "0"))) {
                    parceirosPossiveis.push(item);
                }
            } else if (b > 0 && !hasDotInC && cNum > 0) {
                // Netos que podem ter cônjuges (A1.1.1, A1.1.2...)
                if (!parceirosPossiveis.some(p => p.codA === a && (parseInt(p.codB, 10) || 0) === b && String(p.codC || "").trim() === strC)) {
                    parceirosPossiveis.push(item);
                }
            } else if (b > 0 && hasDotInC) {
                // Bisnetos que podem ter cônjuges (A1.1.1.1, A1.1.1.2...)
                if (!parceirosPossiveis.some(p => p.codA === a && (parseInt(p.codB, 10) || 0) === b && String(p.codC || "").trim() === strC)) {
                    parceirosPossiveis.push(item);
                }
            }
        });

        // Ordenação: Probando (A1) primeiro, Pai (B1), Mãe (C1), Irmãos (A2, A3...), outros
        parceirosPossiveis.sort((p1, p2) => {
            const getPrioridade = (p) => {
                const cod = p.codA;
                const bVal = parseInt(p.codB, 10) || 0;
                const strC = String(p.codC || "").trim();
                const cVal = parseInt(strC, 10) || 0;
                if (cod === "A1" && bVal === 0 && (strC === "" || strC === "0")) return 1;
                if (cod === "B1" && bVal === 0) return 2;
                if (cod === "C1" && bVal === 0) return 3;
                if (cod.startsWith("A") && bVal === 0) return 4;
                if (cod === "A1" && bVal > 0 && (strC === "" || strC === "0")) return 5;
                if (cod === "A1" && bVal > 0 && !strC.includes(".") && cVal > 0) return 6;
                if (cod === "A1" && bVal > 0 && strC.includes(".")) return 7;
                if (cod.startsWith("B") && bVal === 0) return 8;
                if (cod.startsWith("C") && bVal === 0) return 9;
                return 10;
            };
            const prio1 = getPrioridade(p1);
            const prio2 = getPrioridade(p2);
            if (prio1 !== prio2) return prio1 - prio2;
            return (p1.codA + '.' + (p1.codB || 0) + '.' + (p1.codC || 0)).localeCompare(p2.codA + '.' + (p2.codB || 0) + '.' + (p2.codC || 0), undefined, { numeric: true });
        });

        parceirosPossiveis.forEach(parceiro => {
            const codParceiroTronco = parceiro.codA;
            const bParceiro = parseInt(parceiro.codB, 10) || 0;
            const strCParceiro = String(parceiro.codC !== null && parceiro.codC !== undefined ? parceiro.codC : "").trim();
            const cParceiro = strCParceiro;
            let codParceiroCompleto = codParceiroTronco;
            if (cParceiro !== "" && cParceiro !== "0") {
                codParceiroCompleto = `${codParceiroTronco}.${bParceiro}.${cParceiro}`;
            } else if (bParceiro > 0) {
                codParceiroCompleto = `${codParceiroTronco}.${bParceiro}`;
            }

            const indicesUsados = [];
            this.parentes.forEach((item, idx) => {
                if (idx === linhaIndex) return;
                const v = validarCodigoCodA(item.codA);
                const itemB = parseInt(item.codB, 10) || (v.codB || 0);
                const itemC = String(item.codC !== null && item.codC !== undefined ? item.codC : (v.codC || "0")).trim();
                const targetC = cParceiro !== "" ? cParceiro : "0";
                if (v.valido && v.isConjuge && v.parceiro.split('.')[0] === codParceiroTronco && itemB === bParceiro && itemC === targetC) {
                    indicesUsados.push(v.indiceConjuge);
                }
            });

            let idxSugerido = proximoLivre(indicesUsados, 1);
            if (pAtual && pAtual.codA) {
                const vAtual = validarCodigoCodA(pAtual.codA);
                const pAtualB = parseInt(pAtual.codB, 10) || (vAtual.codB || 0);
                const pAtualC = String(pAtual.codC !== null && pAtual.codC !== undefined ? pAtual.codC : (vAtual.codC || "0")).trim();
                const targetC = cParceiro !== "" ? cParceiro : "0";
                if (vAtual.valido && vAtual.isConjuge && vAtual.parceiro.split('.')[0] === codParceiroTronco && pAtualB === bParceiro && pAtualC === targetC) {
                    idxSugerido = vAtual.indiceConjuge;
                }
            }

            let sexoSugerido = "M";
            if (parceiro.sexo === "M") sexoSugerido = "F";
            else if (parceiro.sexo === "F") sexoSugerido = "M";

            let label = "";
            const prefixOrdinal = idxSugerido > 1 ? `${idxSugerido}º ` : "";
            const prefixOrdinalFem = idxSugerido > 1 ? `${idxSugerido}ª ` : "";

            if (codParceiroTronco === "A1" && bParceiro === 0 && (cParceiro === "" || cParceiro === "0")) {
                label = `${prefixOrdinal}Cônjuge do Probando`;
            } else if (codParceiroTronco === "A1" && bParceiro > 0 && (cParceiro === "" || cParceiro === "0")) {
                label = `${prefixOrdinal}Cônjuge do Filho ${bParceiro}`;
            } else if (codParceiroTronco === "A1" && bParceiro > 0 && cParceiro !== "" && cParceiro !== "0") {
                if (cParceiro.includes(".")) {
                    label = sexoSugerido === "F" ? `${prefixOrdinalFem}Cônjuge do Bisneto ${bParceiro}.${cParceiro}` : `${prefixOrdinal}Cônjuge da Bisneta ${bParceiro}.${cParceiro}`;
                } else {
                    label = sexoSugerido === "F" ? `${prefixOrdinalFem}Cônjuge do Neto ${bParceiro}.${cParceiro}` : `${prefixOrdinal}Cônjuge da Neta ${bParceiro}.${cParceiro}`;
                }
            } else if (codParceiroTronco === "B1" && bParceiro === 0) {
                label = sexoSugerido === "F" ? `${prefixOrdinalFem}Madrasta (Cônjuge do Pai)` : `${prefixOrdinal}Cônjuge do Pai`;
            } else if (codParceiroTronco === "C1" && bParceiro === 0) {
                label = sexoSugerido === "M" ? `${prefixOrdinal}Padrasto (Cônjuge da Mãe)` : `${prefixOrdinalFem}Cônjuge da Mãe`;
            } else if (codParceiroTronco === "D1" && bParceiro === 0) {
                label = `${prefixOrdinal}Cônjuge do Avô Paterno`;
            } else if (codParceiroTronco === "E1" && bParceiro === 0) {
                label = `${prefixOrdinal}Cônjuge da Avó Paterna`;
            } else if (codParceiroTronco === "F1" && bParceiro === 0) {
                label = `${prefixOrdinal}Cônjuge do Avô Materno`;
            } else if (codParceiroTronco === "G1" && bParceiro === 0) {
                label = `${prefixOrdinal}Cônjuge da Avó Materna`;
            } else {
                const rotuloParceiro = parceiro.parentesco || codParceiroCompleto;
                const prep = (rotuloParceiro.startsWith("Tio") || rotuloParceiro.startsWith("Irmão") || rotuloParceiro.startsWith("Primo") || rotuloParceiro.startsWith("Filho") || rotuloParceiro.startsWith("Sobrinho") || rotuloParceiro.startsWith("Neto")) ? "do " :
                             (rotuloParceiro.startsWith("Tia") || rotuloParceiro.startsWith("Irmã") || rotuloParceiro.startsWith("Prima") || rotuloParceiro.startsWith("Filha") || rotuloParceiro.startsWith("Sobrinha") || rotuloParceiro.startsWith("Neta")) ? "da " : "de ";
                label = `${prefixOrdinal}Cônjuge ${prep}${rotuloParceiro} (${codParceiroCompleto})`;
            }

            opcoes.push({
                label: label,
                categoria: "conjuge",
                sexo: sexoSugerido,
                grau: "N",
                codA: `Z${idxSugerido}.${codParceiroTronco}`,
                codB: bParceiro,
                codC: cParceiro,
                isDynamicSpouse: true,
                parceiro: codParceiroCompleto,
                indiceConjuge: idxSugerido
            });
        });

        return opcoes;
    },

    /**
     * Auto-correção de buracos de sequência na fratria:
     * Exemplo: Ao digitar A5.0.0 quando só existem A1 e A2, corrige automaticamente para A3.0.0
     */
    corrigirSequenciaCodigo: function(linhaIndex) {
        const p = this.parentes[linhaIndex];
        if (!p || !p.codA) return;
        if (this.config && this.config.travarProbando && this._isProbando(p)) return;

        const val = validarCodigoCodA(p.codA);
        if (!val.valido) return;

        const ramo = val.ramo;
        const numDigitado = val.numero;
        const isConjuge = val.isConjuge;
        const b = p.codB !== "" && p.codB !== null ? parseInt(p.codB, 10) : 0;
        const c = p.codC !== "" && p.codC !== null ? parseInt(p.codC, 10) : 0;

        // 1. Fratria de codA (onde b === 0 e c === 0)
        if (b === 0 && c === 0 && !isConjuge) {
            const numerosExistentes = [];
            this.parentes.forEach((item, idx) => {
                if (idx === linhaIndex) return;
                const v = validarCodigoCodA(item.codA);
                const ib = parseInt(item.codB, 10) || 0;
                const ic = parseInt(item.codC, 10) || 0;
                if (v.valido && v.ramo === ramo && !v.isConjuge && ib === 0 && ic === 0) {
                    numerosExistentes.push(v.numero);
                }
            });

            // Encontra o menor número disponível consecutivo
            let proximoVago = 1;
            while (numerosExistentes.includes(proximoVago)) {
                proximoVago++;
            }

            if (numDigitado > proximoVago) {
                // Auto-corrige o código para manter a sequência sem buracos
                p.codA = `${ramo}${proximoVago}`;
            }
        }

        // 2. Descendência codB (filhos de um mesmo codA, onde c === 0 e b > 0)
        if (b > 0 && c === 0) {
            const bsExistentes = [];
            this.parentes.forEach((item, idx) => {
                if (idx === linhaIndex) return;
                if ((item.codA || "").trim().toUpperCase() === p.codA.trim().toUpperCase()) {
                    const ic = parseInt(item.codC, 10) || 0;
                    const ib = parseInt(item.codB, 10) || 0;
                    if (ic === 0 && ib > 0) {
                        bsExistentes.push(ib);
                    }
                }
            });

            let proximoBVago = 1;
            while (bsExistentes.includes(proximoBVago)) {
                proximoBVago++;
            }

            if (b > proximoBVago) {
                p.codB = proximoBVago;
            }
        }

        // 3. Sequenciamento de cônjuges múltiplos (Z1.A1, Z2.A1, Z1.A2, etc.)
        if (isConjuge && val.parceiro) {
            const tronco = val.parceiro.split('.')[0];
            const indicesExistentes = [];
            const strC = String(p.codC !== null && p.codC !== undefined ? p.codC : "0").trim();
            this.parentes.forEach((item, idx) => {
                if (idx === linhaIndex) return;
                const v = validarCodigoCodA(item.codA);
                const itemB = parseInt(item.codB, 10) || (v.codB || 0);
                const itemC = String(item.codC !== null && item.codC !== undefined ? item.codC : "0").trim();
                if (v.valido && v.isConjuge && v.parceiro.split('.')[0] === tronco && itemB === b && itemC === strC) {
                    indicesExistentes.push(v.indiceConjuge);
                }
            });

            if (!val.temIndiceExplicito) {
                // Usuário digitou formato implícito (ex: ZA2 ou Z.A2): auto-numera para o menor índice livre consecutivo
                let proximoZ = 1;
                while (indicesExistentes.includes(proximoZ)) {
                    proximoZ++;
                }
                p.codA = `Z${proximoZ}.${tronco}`;
            } else {
                // Usuário digitou um índice explícito (ex: Z3.A2): se houver buraco, auto-corrige
                let menorBuraco = 1;
                while (indicesExistentes.includes(menorBuraco)) {
                    menorBuraco++;
                }
                if (val.indiceConjuge > menorBuraco) {
                    p.codA = `Z${menorBuraco}.${tronco}`;
                } else {
                    p.codA = `Z${val.indiceConjuge}.${tronco}`;
                }
            }
        }
    },

    renderizarTabela: function() {
        const tbody = document.getElementById("tbody-parentes");
        if (!tbody) return;

        tbody.innerHTML = "";

        this.parentes.forEach((p, index) => {
            const tr = document.createElement("tr");
            const isProbando = p.codA === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0;
            if (isProbando) {
                tr.classList.add("is-probando-row");
                tr.setAttribute("data-probando", "true");
            }

            // 0. Alça de Arrasto (Drag Handle) na extrema esquerda
            const tdDrag = document.createElement("td");
            tdDrag.className = "col-drag";
            if (isProbando) {
                tdDrag.classList.add("is-probando-drag");
                tdDrag.innerHTML = `
                    <span class="drag-handle-disabled" title="Probando (A1) é fixo no topo">
                        <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
                            <circle cx="3" cy="2" r="1.3"/>
                            <circle cx="9" cy="2" r="1.3"/>
                            <circle cx="3" cy="6" r="1.3"/>
                            <circle cx="9" cy="6" r="1.3"/>
                            <circle cx="3" cy="10" r="1.3"/>
                            <circle cx="9" cy="10" r="1.3"/>
                            <circle cx="3" cy="14" r="1.3"/>
                            <circle cx="9" cy="14" r="1.3"/>
                        </svg>
                    </span>
                `;
            } else {
                const grip = document.createElement("span");
                grip.className = "drag-handle";
                grip.title = "Arrastar para reordenar familiar";
                grip.innerHTML = `
                    <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor">
                        <circle cx="3" cy="2" r="1.3"/>
                        <circle cx="9" cy="2" r="1.3"/>
                        <circle cx="3" cy="6" r="1.3"/>
                        <circle cx="9" cy="6" r="1.3"/>
                        <circle cx="3" cy="10" r="1.3"/>
                        <circle cx="9" cy="10" r="1.3"/>
                        <circle cx="3" cy="14" r="1.3"/>
                        <circle cx="9" cy="14" r="1.3"/>
                    </svg>
                `;

                grip.addEventListener("mousedown", () => {
                    tr.draggable = true;
                });
                grip.addEventListener("mouseup", () => {
                    tr.draggable = false;
                });

                tdDrag.appendChild(grip);

                tr.addEventListener("dragstart", (e) => {
                    this._draggedIndex = index;
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(index));
                    tr.classList.add("is-dragging");
                });

                tr.addEventListener("dragend", () => {
                    tr.draggable = false;
                    tr.classList.remove("is-dragging");
                    document.querySelectorAll(".table-parentes tr").forEach(r => {
                        r.classList.remove("drag-over-top", "drag-over-bottom");
                    });
                });
            }

            tr.addEventListener("dragover", (e) => {
                if (this._draggedIndex === null || this._draggedIndex === undefined) return;
                if (this._draggedIndex === index) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";

                const rect = tr.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                const isTop = e.clientY < midY;

                // Não permite soltar ACIMA do Probando (linha 0)
                if (index === 0 && isTop) {
                    tr.classList.remove("drag-over-top");
                    tr.classList.add("drag-over-bottom");
                    return;
                }

                if (isTop) {
                    tr.classList.add("drag-over-top");
                    tr.classList.remove("drag-over-bottom");
                } else {
                    tr.classList.add("drag-over-bottom");
                    tr.classList.remove("drag-over-top");
                }
            });

            tr.addEventListener("dragleave", (e) => {
                if (!tr.contains(e.relatedTarget)) {
                    tr.classList.remove("drag-over-top", "drag-over-bottom");
                }
            });

            tr.addEventListener("drop", (e) => {
                e.preventDefault();
                tr.classList.remove("drag-over-top", "drag-over-bottom");
                const fromIdx = this._draggedIndex;
                this._draggedIndex = null;
                if (fromIdx === null || fromIdx === undefined || fromIdx === index) return;

                const rect = tr.getBoundingClientRect();
                const midY = rect.top + rect.height / 2;
                const isTop = e.clientY < midY;

                let toIdx = isTop ? index : index + 1;
                if (toIdx <= 0) toIdx = 1;
                if (fromIdx < toIdx) toIdx--;

                if (fromIdx === toIdx) return;
                this.reordenarParente(fromIdx, toIdx);
            });

            let inParentesco;
            let wrapParentesco;
            let inCodB;
            let inCodC;
            let selSexo;

            // 1. codA (Input Text com Validação e Auto-Correção)
            const tdCodA = document.createElement("td");
            tdCodA.className = "col-coda";
            const inCodA = document.createElement("input");
            inCodA.type = "text";
            inCodA.maxLength = 7;
            inCodA.className = "table-input-code";
            inCodA.value = p.codA || "";
            inCodA.placeholder = "ex: A1";

            inCodA.addEventListener("focus", function() { this.select(); });
            inCodA.addEventListener("click", function() { this.select(); });

            const testA = validarCodigoCodA(p.codA);
            if (p.codA && testA.valido) {
                inCodA.classList.add("is-valid");
            } else if (p.codA) {
                inCodA.classList.add("is-invalid");
                inCodA.title = testA.mensagem;
            }

            inCodA.addEventListener("input", (e) => {
                const upper = e.target.value.toUpperCase().trim();
                e.target.value = upper;
                p.codA = upper;

                const res = validarCodigoCodA(upper);
                if (res.valido) {
                    inCodA.classList.remove("is-invalid");
                    inCodA.classList.add("is-valid");
                    inCodA.title = `Código Válido: ${res.codigoCanico}`;
                } else if (upper.startsWith("Z")) {
                    inCodA.classList.remove("is-invalid");
                    inCodA.classList.add("is-valid");
                    inCodA.title = "Código de Cônjuge: selecione o parceiro em Parentesco ou complete o código (ex: Z1.A1, Z1.A2)";
                } else if (upper !== "") {
                    inCodA.classList.remove("is-valid");
                    inCodA.classList.add("is-invalid");
                    inCodA.title = res.mensagem;
                }
                this.verificarDuplicidades();

                // Se o usuário digitou Z no codA, transforma a lista de parentescos em lista de cônjuges e abre o dropdown
                if (upper === "Z") {
                    if (wrapParentesco && inParentesco) {
                        ParentescoCombobox.abrir(wrapParentesco, inParentesco, index, (idx, label, fechar = true, itemObj = null) => {
                            this.aplicarDeducaoPorParentesco(idx, label, inCodA, inCodB, inCodC, selSexo, itemObj);
                        }, "");
                    }
                } else if (upper.startsWith("Z") && ParentescoCombobox.menuEl && ParentescoCombobox.menuEl.classList.contains("is-active") && ParentescoCombobox.activeRowIndex === index) {
                    ParentescoCombobox.filtrar(upper);
                }
            });

            inCodA.addEventListener("blur", () => {
                // Auto-correção visual imediata do formato (ex: ZA2 -> Z1.A2, Z1.A1.1 -> Z1.A1 + codB 1, A1.1.1.1 -> A1 + codB 1 + codC 1.1)
                const vPre = validarCodigoCodA(p.codA);
                if (vPre.valido) {
                    p.codA = vPre.codigoCanico;
                    if (vPre.codB !== null && vPre.codB !== undefined && vPre.codB > 0) {
                        p.codB = vPre.codB;
                        if (inCodB) inCodB.value = String(vPre.codB);
                    }
                    if (vPre.codC !== null && vPre.codC !== undefined) {
                        p.codC = vPre.codC;
                        if (inCodC) inCodC.value = String(vPre.codC);
                    } else if (p.codC === "" || p.codC === null || p.codC === undefined) {
                        p.codC = 0;
                        if (inCodC) inCodC.value = "0";
                    }
                }

                // Auto-correção de buracos e sequenciamento (ex: A5 -> A3, Z4.A1 -> Z2.A1)
                this.corrigirSequenciaCodigo(index);
                inCodA.value = p.codA;

                const res = validarCodigoCodA(p.codA);
                if (res.valido) {
                    inCodA.classList.remove("is-invalid");
                    inCodA.classList.add("is-valid");

                    // Sugestão de sexo APENAS se estiver vazio
                    if (!p.sexo || p.sexo === "") {
                        if (res.isConjuge) {
                            const bBusca = parseInt(p.codB, 10) || 0;
                            const tronco = res.parceiro.split('.')[0];
                            const parceiroParente = this.parentes.find(item => item.codA === tronco && (parseInt(item.codB, 10) || 0) === bBusca);
                            if (parceiroParente && parceiroParente.sexo) {
                                p.sexo = parceiroParente.sexo === "F" ? "M" : "F";
                                selSexo.value = p.sexo;
                            }
                        } else if ((parseInt(p.codB, 10) || 0) === 0 && res.numero === 1) {
                            // Apenas para ascendentes diretos (B1=Pai, C1=Mãe, D1=Avô, E1=Avó, etc.)
                            if (["C", "E", "G", "I", "K", "M", "O"].includes(res.ramo)) {
                                p.sexo = "F";
                                selSexo.value = "F";
                            } else if (["B", "D", "F", "H", "J", "L", "N"].includes(res.ramo)) {
                                p.sexo = "M";
                                selSexo.value = "M";
                            }
                        }
                    }

                    // Se for cônjuge, persiste parceiro e mantém codC se já existir
                    if (res.isConjuge) {
                        if (p.codB === "" || p.codB === null || p.codB === undefined) {
                            p.codB = (res.codB !== null && res.codB !== undefined) ? res.codB : 0;
                            if (inCodB) inCodB.value = String(p.codB);
                        }
                        if (p.codC === "" || p.codC === null || p.codC === undefined) {
                            p.codC = (res.codC !== null && res.codC !== undefined) ? res.codC : 0;
                            if (inCodC) inCodC.value = String(p.codC);
                        }
                        p.isConjuge = true;
                        const bNum = parseInt(p.codB, 10) || (res.codB || 0);
                        const cStr = String(p.codC !== null && p.codC !== undefined ? p.codC : "0").trim();
                        const tronco = res.parceiro.split('.')[0];
                        p.parceiro = (cStr !== "" && cStr !== "0") ? `${tronco}.${bNum}.${cStr}` : (bNum > 0 ? `${tronco}.${bNum}` : tronco);
                    } else {
                        if (p.codB === "" || p.codB === null || p.codB === undefined) {
                            p.codB = 0;
                            if (inCodB) inCodB.value = "0";
                        }
                        if (p.codC === "" || p.codC === null || p.codC === undefined) {
                            p.codC = 0;
                            if (inCodC) inCodC.value = "0";
                        }
                    }

                    // Dedução e sugestão de parentesco com base no código e no sexo atual
                    const parentescoSugerido = deduzirParentescoPorCodigo(p.codA, p.codB, p.codC, p.sexo);
                    p.parentesco = parentescoSugerido;
                    if (inParentesco) inParentesco.value = parentescoSugerido || "";
                }

                this.verificarDuplicidades();
                this.sincronizarHeredograma();
            });
            tdCodA.appendChild(inCodA);

            // 2. codB (Input Text apenas para Números >= 0)
            const tdCodB = document.createElement("td");
            tdCodB.className = "col-codb";
            inCodB = document.createElement("input");
            inCodB.type = "text";
            inCodB.maxLength = 3;
            inCodB.className = "table-input-code";
            inCodB.style.width = "36px";
            inCodB.style.textAlign = "center";
            inCodB.value = (p.codB !== null && p.codB !== undefined && p.codB !== "") ? p.codB : "";
            inCodB.placeholder = "0";

            inCodB.addEventListener("focus", function() { this.select(); });
            inCodB.addEventListener("click", function() { this.select(); });

            inCodB.addEventListener("input", (e) => {
                // Permite apenas dígitos
                const numOnly = e.target.value.replace(/\D/g, "");
                e.target.value = numOnly;
                p.codB = numOnly === "" ? "" : parseInt(numOnly, 10);
                this.verificarDuplicidades();
            });

            inCodB.addEventListener("blur", () => {
                if (p.codA && p.codB === "") {
                    p.codB = 0;
                    inCodB.value = "0";
                }
                this.corrigirSequenciaCodigo(index);
                inCodB.value = p.codB !== "" ? p.codB : "";
                this.aplicarDeducaoPorCodigo(index, inCodA, inParentesco, selSexo);
                this.verificarDuplicidades();
                this.sincronizarHeredograma();
            });
            tdCodB.appendChild(inCodB);

            // 3. codC (Input Text para Números >= 0 ou Formato 2-em-1 para bisnetos, ex: 1.1)
            const tdCodC = document.createElement("td");
            tdCodC.className = "col-codc";
            inCodC = document.createElement("input");
            inCodC.type = "text";
            inCodC.maxLength = 5;
            inCodC.className = "table-input-code";
            inCodC.style.width = "38px";
            inCodC.style.textAlign = "center";
            inCodC.value = (p.codC !== null && p.codC !== undefined && p.codC !== "") ? p.codC : "";
            inCodC.placeholder = "0";

            inCodC.addEventListener("focus", function() { this.select(); });
            inCodC.addEventListener("click", function() { this.select(); });

            inCodC.addEventListener("input", (e) => {
                // Permite apenas dígitos e ponto (formato 2-em-1 para bisnetos, ex: 1.1)
                let val = e.target.value.replace(/[^0-9.]/g, "");
                const parts = val.split(".");
                if (parts.length > 2) {
                    val = parts[0] + "." + parts.slice(1).join("");
                }
                e.target.value = val;
                p.codC = val === "" ? "" : val;
                this.verificarDuplicidades();
            });

            inCodC.addEventListener("blur", () => {
                if (p.codA && (p.codC === "" || p.codC === null || p.codC === undefined)) {
                    p.codC = 0;
                    inCodC.value = "0";
                }
                if (typeof p.codC === "string" && p.codC.endsWith(".")) {
                    p.codC = p.codC.slice(0, -1);
                    inCodC.value = p.codC;
                }
                this.aplicarDeducaoPorCodigo(index, inCodA, inParentesco, selSexo);
                this.verificarDuplicidades();
                this.sincronizarHeredograma();
            });
            tdCodC.appendChild(inCodC);

            // 4. Sexo (Select posicionado ANTES do Parentesco)
            const tdSexo = document.createElement("td");
            tdSexo.className = "col-sexo";
            selSexo = document.createElement("select");
            selSexo.className = "table-select";
            selSexo.style.minWidth = "102px";
            selSexo.innerHTML = `
                <option value="" ${!p.sexo ? "selected" : ""} disabled>Selecione</option>
                <option value="F" ${p.sexo === "F" ? "selected" : ""}>F (Feminino)</option>
                <option value="M" ${p.sexo === "M" ? "selected" : ""}>M (Masculino)</option>
                <option value="I" ${p.sexo === "I" ? "selected" : ""}>I (Indet.)</option>
            `;
            selSexo.addEventListener("change", (e) => {
                const novoSexo = e.target.value;
                p.sexo = novoSexo;

                // Reatividade mútua de gênero:
                // O código (codA, codB, codC) NUNCA é alterado ao trocar de sexo!
                // O parentesco é recalculado exclusivamente na sua forma gramatical adequada.
                if (p.codA && p.codA.trim() !== "") {
                    const parentescoAtualizado = deduzirParentescoPorCodigo(p.codA, p.codB, p.codC, novoSexo);
                    if (parentescoAtualizado) {
                        p.parentesco = parentescoAtualizado;
                        if (inParentesco) inParentesco.value = parentescoAtualizado;
                    }
                } else if (p.parentesco) {
                    const parentescoFlexionado = flexionarGeneroParentesco(p.parentesco, novoSexo);
                    if (parentescoFlexionado !== p.parentesco) {
                        p.parentesco = parentescoFlexionado;
                        if (inParentesco) inParentesco.value = parentescoFlexionado;
                    }
                }

                if (Array.isArray(p.diags) && typeof resolverDiagnosticoRedcap === "function") {
                    p.diags = p.diags.map(d => resolverDiagnosticoRedcap(d, novoSexo));
                }

                this.sincronizarHeredograma();
            });
            tdSexo.appendChild(selSexo);

            // 5. Parentesco (Combobox Inteligente e Reativo com Busca e Dropdown)
            const tdParentesco = document.createElement("td");
            tdParentesco.className = "col-parentesco";
            wrapParentesco = document.createElement("div");
            wrapParentesco.className = "parentesco-combobox-wrapper";

            inParentesco = document.createElement("input");
            inParentesco.type = "text";
            inParentesco.className = "table-select parentesco-combobox-input";
            inParentesco.value = p.parentesco || "";
            inParentesco.placeholder = "Selecione ou digite...";
            inParentesco.autocomplete = "off";
            inParentesco.spellcheck = false;

            const btnArrowParentesco = document.createElement("button");
            btnArrowParentesco.type = "button";
            btnArrowParentesco.className = "parentesco-combobox-arrow";
            btnArrowParentesco.tabIndex = -1;
            btnArrowParentesco.title = "Abrir lista de parentescos";
            btnArrowParentesco.innerHTML = `
                <svg width="10" height="6" viewBox="0 0 10 6">
                    <path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/>
                </svg>
            `;

            wrapParentesco.appendChild(inParentesco);
            wrapParentesco.appendChild(btnArrowParentesco);
            tdParentesco.appendChild(wrapParentesco);

            ParentescoCombobox.attach(wrapParentesco, inParentesco, btnArrowParentesco, index, (idx, label, fechar = true, itemObj = null) => {
                this.aplicarDeducaoPorParentesco(idx, label, inCodA, inCodB, inCodC, selSexo, itemObj);
            });

            // 6. Idade Atual (Number Input)
            const tdIdade = document.createElement("td");
            tdIdade.className = "col-idade";
            tdIdade.style.textAlign = "center";
            const inIdade = document.createElement("input");
            inIdade.type = "number";
            inIdade.min = "0";
            inIdade.max = "120";
            inIdade.className = "table-input-number";
            inIdade.style.width = "42px";
            inIdade.style.padding = "5px 2px";
            inIdade.style.textAlign = "center";
            inIdade.value = p.idade !== null && p.idade !== undefined ? p.idade : "";
            inIdade.placeholder = "Idade";
            inIdade.addEventListener("input", (e) => {
                const val = e.target.value === "" ? null : parseInt(e.target.value, 10);
                p.idade = val;

                if (val !== null && !isNaN(val) && val >= 0 && val <= 120) {
                    const anoCalculado = this.calcularAnoNascPorIdade(val);
                    p.anoNasc = anoCalculado;
                    inAno.value = anoCalculado;
                } else if (val === null) {
                    p.idade = null;
                }
                this.sincronizarHeredograma();
            });
            tdIdade.appendChild(inIdade);

            // 7. Ano de Nascimento (Number Input)
            const tdAno = document.createElement("td");
            tdAno.className = "col-ano";
            tdAno.style.textAlign = "center";
            const inAno = document.createElement("input");
            inAno.type = "number";
            inAno.min = "1850";
            inAno.max = "2030";
            inAno.className = "table-input-number";
            inAno.style.width = "52px";
            inAno.style.padding = "5px 2px";
            inAno.style.textAlign = "center";
            inAno.value = p.anoNasc !== null && p.anoNasc !== undefined ? p.anoNasc : "";
            inAno.placeholder = "Ano";
            inAno.addEventListener("input", (e) => {
                const val = e.target.value === "" ? null : parseInt(e.target.value, 10);
                p.anoNasc = val;

                if (val !== null && !isNaN(val) && String(val).length === 4 && val >= 1850) {
                    const idadeCalculada = this.calcularIdadePorAnoNasc(val);
                    p.idade = idadeCalculada;
                    inIdade.value = idadeCalculada;
                } else if (val === null) {
                    p.anoNasc = null;
                }
                this.sincronizarHeredograma();
            });
            tdAno.appendChild(inAno);

            // 8. Estado Vital (Select: Vivo / Falecido)
            const tdVital = document.createElement("td");
            tdVital.className = "col-vital";
            const selVital = document.createElement("select");
            selVital.className = "table-select";
            selVital.style.minWidth = "82px";
            selVital.style.padding = "5px 2px";
            selVital.innerHTML = `
                <option value="Vivo" ${p.estadoVital === "Vivo" ? "selected" : ""}>Vivo</option>
                <option value="Falecido" ${p.estadoVital === "Falecido" ? "selected" : ""}>Falecido</option>
            `;
            selVital.addEventListener("change", (e) => {
                p.estadoVital = e.target.value;
                const isFalecido = p.estadoVital === "Falecido";
                inMorte.disabled = !isFalecido;
                inMorte.tabIndex = isFalecido ? 0 : -1;
                inMorte.style.visibility = isFalecido ? "visible" : "hidden";
                if (!isFalecido) {
                    p.idadeMorte = null;
                    inMorte.value = "";
                } else {
                    setTimeout(() => inMorte.focus(), 50);
                }
                this.sincronizarHeredograma();
            });
            tdVital.appendChild(selVital);

            // 9. Idade de Falecimento (Number Input - Visível apenas para Falecido)
            const tdMorte = document.createElement("td");
            tdMorte.className = "col-falecimento";
            tdMorte.style.textAlign = "center";
            const inMorte = document.createElement("input");
            inMorte.type = "number";
            inMorte.min = "0";
            inMorte.max = "120";
            inMorte.className = "table-input-number";
            inMorte.style.width = "44px";
            inMorte.style.padding = "5px 2px";
            inMorte.style.textAlign = "center";
            inMorte.value = p.idadeMorte !== null && p.idadeMorte !== undefined ? p.idadeMorte : "";
            inMorte.placeholder = "Idade";
            inMorte.title = "Idade de Falecimento (se falecido)";
            
            const isFalecidoInicial = p.estadoVital === "Falecido";
            inMorte.disabled = !isFalecidoInicial;
            inMorte.tabIndex = isFalecidoInicial ? 0 : -1;
            inMorte.style.visibility = isFalecidoInicial ? "visible" : "hidden";

            inMorte.addEventListener("input", (e) => {
                p.idadeMorte = e.target.value === "" ? null : parseInt(e.target.value, 10);
                this.sincronizarHeredograma();
            });
            tdMorte.appendChild(inMorte);

            // 10. Exames e Diagnósticos com idade (Dinâmico e responsivo)
            const tdDiags = document.createElement("td");
            tdDiags.className = "col-diags";
            const btnDiags = document.createElement("button");
            btnDiags.type = "button";

            const diags = p.diags || [];
            const exGen = p.exameGenetico || { status: "nao_realizado", gene: "", variante: "" };
            const temExameReal = Boolean(exGen && exGen.status && exGen.status !== "nao_realizado" && exGen.status !== "sem_teste");
            const temTumorReal = diags.some(d => !d.isStatus && d.tumor !== "Sem histórico" && d.tumor !== "Histórico desconhecido" && String(d.codigo || d.code || "").toUpperCase() !== "SEM_HIST" && String(d.codigo || d.code || "").toUpperCase() !== "HIST_DESC");
            const isSemHist = !temTumorReal && diags.some(d => d.tumor === "Sem histórico" || d.code === "SEM_HIST" || d.codigo === "SEM_HIST");
            const isHistDesc = !temTumorReal && diags.some(d => d.tumor === "Histórico desconhecido" || d.code === "HIST_DESC" || d.codigo === "HIST_DESC");

            let classeEstado = "";
            if (temTumorReal) {
                classeEstado = "has-diags is-cancer";
            } else if (isSemHist) {
                classeEstado = "is-sem-hist";
            } else if (isHistDesc) {
                classeEstado = "is-hist-desc";
            }
            if (temExameReal) {
                classeEstado += ` has-exame-gen is-gen-${exGen.status}`;
            }

            btnDiags.className = `btn-diags-trigger ${classeEstado}`.trim();

            let badgeGenHtml = "";
            let tituloGen = "";
            if (temExameReal) {
                const geneStr = exGen.gene ? exGen.gene.trim() : "";
                const varStr = exGen.variante ? ` (${exGen.variante.trim()})` : "";
                if (exGen.status === "positivo") {
                    badgeGenHtml = `<span class="pill-exame-gen pill-gen-positivo" title="Variante Patogênica (+)">+ ${escapeHTML(geneStr || "Mut.")}</span>`;
                    tituloGen = `Exame Genético: Positivo (+ ${geneStr}${varStr})`;
                } else if (exGen.status === "negativo") {
                    badgeGenHtml = `<span class="pill-exame-gen pill-gen-negativo" title="Não Carreador (-)">- ${escapeHTML(geneStr || "Normal")}</span>`;
                    tituloGen = `Exame Genético: Negativo (- ${geneStr}${varStr})`;
                } else if (exGen.status === "vus") {
                    badgeGenHtml = `<span class="pill-exame-gen pill-gen-vus" title="Variante de Significado Incerto (VUS)">VUS ${escapeHTML(geneStr)}</span>`;
                    tituloGen = `Exame Genético: VUS (${geneStr}${varStr})`;
                }
            }

            if (diags.length > 0 || temExameReal) {
                const resumo = diags.map(d => {
                    let nome = d.tumor || "";
                    const txtOutro = (d.outroTexto || d.outro || "").trim();
                    if ((d.tumor === "Outro" || d.tumor === "Outro câncer") && txtOutro) {
                        nome = txtOutro;
                    }
                    return `${nome}${d.idade ? ' (' + d.idade + 'a)' : ''}`;
                }).join(', ');

                const tituloTooltip = diags.map(d => {
                    let nome = d.tumor || "";
                    const txtOutro = (d.outroTexto || d.outro || "").trim();
                    if ((d.tumor === "Outro" || d.tumor === "Outro câncer") && txtOutro) {
                        nome = `Outro (${txtOutro})`;
                    }
                    return `${nome}${d.idade ? ' (' + d.idade + 'a)' : ''}`;
                }).join(', ');

                const tooltipCompleto = [tituloGen, tituloTooltip ? `Diagnósticos: ${tituloTooltip}` : ""].filter(Boolean).join(" | ");

                const bulletHtml = diags.length > 0 ? `<span class="diag-bullet"></span>` : "";
                const textHtml = diags.length > 0 ? `<span class="diag-text">${escapeHTML(resumo)}</span>` : `<span class="diag-text" style="opacity:0.75;">+ Adicionar Diagnósticos</span>`;

                btnDiags.innerHTML = `${badgeGenHtml}${bulletHtml}${textHtml}`;
                btnDiags.title = tooltipCompleto || "Clique para editar exames e diagnósticos";
            } else {
                btnDiags.innerHTML = `<span class="diag-text" style="opacity:0.75;">+ Exames e Diagnósticos</span>`;
                btnDiags.title = "Clique para adicionar exames e diagnósticos";
            }
            btnDiags.addEventListener("click", () => this.abrirModalDiagnosticos(index));
            tdDiags.appendChild(btnDiags);

            // 11. Ações (Duplicar e Excluir Linha)
            const tdAcoes = document.createElement("td");
            tdAcoes.className = "col-acoes";
            const actionsWrap = document.createElement("div");
            actionsWrap.className = "actions-wrapper";

            const btnDup = document.createElement("button");
            btnDup.type = "button";

            const btnDel = document.createElement("button");
            btnDel.type = "button";

            if (isProbando) {
                btnDup.className = "btn-duplicate-row is-probando-duplicate";
                btnDup.disabled = true;
                btnDup.title = "O Probando (A1) é o caso índice e não pode ser duplicado";
                btnDup.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" opacity="0.3"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" opacity="0.3"></path>
                    </svg>
                `;

                btnDel.className = "btn-delete-row is-probando-delete";
                btnDel.disabled = true;
                btnDel.title = "O Probando (A1) é o caso índice e não pode ser excluído";
                tdAcoes.title = btnDel.title;
                btnDel.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                `;
            } else {
                btnDup.className = "btn-duplicate-row";
                btnDup.title = "Duplicar parente";
                btnDup.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                `;
                btnDup.addEventListener("click", () => this.duplicarParente(index));

                btnDel.className = "btn-delete-row";
                btnDel.title = "Remover parente";
                btnDel.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                `;
                btnDel.addEventListener("click", () => this.removerParente(index));
            }
            actionsWrap.appendChild(btnDup);
            actionsWrap.appendChild(btnDel);
            tdAcoes.appendChild(actionsWrap);

            // Monta a Linha com Alça de Arrasto na extrema esquerda
            tr.appendChild(tdDrag);
            tr.appendChild(tdCodA);
            tr.appendChild(tdCodB);
            tr.appendChild(tdCodC);
            tr.appendChild(tdSexo);
            tr.appendChild(tdParentesco);
            tr.appendChild(tdIdade);
            tr.appendChild(tdAno);
            tr.appendChild(tdVital);
            tr.appendChild(tdMorte);
            tr.appendChild(tdDiags);
            tr.appendChild(tdAcoes);

            tbody.appendChild(tr);
        });

        this.verificarDuplicidades();
    },

    aplicarDeducaoPorParentesco: function(index, parentescoLabel, inCodA, inCodB, inCodC, selSexo, itemObj = null) {
        const p = this.parentes[index];
        if (!p) return;
        if (this.config && this.config.travarProbando && this._isProbando(p)) return;

        p.parentesco = parentescoLabel;

        // 0. Verifica se é uma opção de cônjuge dinâmica
        let matchSpouse = (itemObj && itemObj.isDynamicSpouse) ? itemObj : null;
        if (!matchSpouse) {
            const opcoesConjuges = this.obterOpcoesConjuges(index);
            matchSpouse = opcoesConjuges.find(o => o.label === parentescoLabel);
        }

        if (matchSpouse) {
            p.codA = matchSpouse.codA;
            p.codB = (matchSpouse.codB !== undefined && matchSpouse.codB !== null) ? matchSpouse.codB : (parseInt(p.codB, 10) || 0);
            p.codC = (matchSpouse.codC !== undefined && matchSpouse.codC !== null) ? matchSpouse.codC : (parseInt(p.codC, 10) || 0);
            const bNum = parseInt(p.codB, 10) || 0;
            const cNum = parseInt(p.codC, 10) || 0;
            const tronco = matchSpouse.parceiro ? matchSpouse.parceiro.split('.')[0] : 'A1';
            p.parceiro = cNum > 0 ? `${tronco}.${bNum}.${cNum}` : (bNum > 0 ? `${tronco}.${bNum}` : tronco);
            p.isConjuge = true;
            if (matchSpouse.sexo && matchSpouse.sexo !== "I") {
                p.sexo = matchSpouse.sexo;
                if (selSexo) selSexo.value = matchSpouse.sexo;
            }
            if (inCodA) {
                inCodA.value = p.codA;
                inCodA.classList.remove("is-invalid");
                inCodA.classList.add("is-valid");
                inCodA.title = `Código Válido: ${p.codA}`;
            }
            if (inCodB) inCodB.value = String(p.codB);
            if (inCodC) inCodC.value = String(p.codC);
            this.verificarDuplicidades();
            this.sincronizarHeredograma();
            return;
        }

        // 1. Identifica o par de gênero e categoria canônica
        const parGenero = PARES_GENERO_PARENTESCO.find(item => item.m === parentescoLabel || item.f === parentescoLabel);
        const matchDict = DICIONARIO_PARENTESCOS.find(d => d.label === parentescoLabel);
        const novoSexo = matchDict ? matchDict.sexo : (parGenero ? (parGenero.f === parentescoLabel ? "F" : "M") : null);

        // Atualiza o sexo correspondente ao termo selecionado
        if (novoSexo) {
            p.sexo = novoSexo;
            if (selSexo) selSexo.value = novoSexo;
        }

        // 2. Se a linha já tem código (codA) preenchido:
        if (p.codA && p.codA.trim() !== "") {
            // Verifica se a mudança é apenas uma flexão de gênero do mesmo parente (ex: Sobrinho A2.1 -> Sobrinha A2.1)
            const parentescoEsperado = deduzirParentescoPorCodigo(p.codA, p.codB, p.codC, p.sexo);
            if (parentescoEsperado === parentescoLabel) {
                // A posição atual já corresponde ao parentesco com o novo sexo.
                // PRESERVA codA, codB, codC INTACTOS!
                this.verificarDuplicidades();
                this.sincronizarHeredograma();
                return;
            }

            // Verifica se pertence à mesma categoria estrutural:
            // Se já tem um parente configurado como sobrinho (ex: A3.1.0) e o usuário escolhe "Sobrinha",
            // ou tem A1.2.0 (filho) e escolhe "Filha", PRESERVA o código!
            const cat = matchDict ? matchDict.categoria : (parGenero ? parGenero.categoria : null);
            const valA = validarCodigoCodA(p.codA);
            const b = parseInt(p.codB, 10) || 0;
            const c = parseInt(p.codC, 10) || 0;

            let ehCompativel = false;
            if (cat === "sobrinho" && valA.valido && valA.ramo === "A" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "sobrinho_neto" && valA.valido && valA.ramo === "A" && valA.numero >= 2 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "irmao" && valA.valido && valA.ramo === "A" && valA.numero >= 2 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "filho" && valA.valido && valA.ramo === "A" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "neto" && valA.valido && valA.ramo === "A" && valA.numero === 1 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "tio_pat" && valA.valido && valA.ramo === "B" && valA.numero >= 2 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "primo_pat" && valA.valido && valA.ramo === "B" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "tio_mat" && valA.valido && valA.ramo === "C" && valA.numero >= 2 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "primo_mat" && valA.valido && valA.ramo === "C" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "meio_pat" && valA.valido && valA.ramo === "B" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "meio_mat" && valA.valido && valA.ramo === "C" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "tio_avo_pat" && valA.valido && (valA.ramo === "D" || valA.ramo === "E") && valA.numero >= 2 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "tio_avo_mat" && valA.valido && (valA.ramo === "F" || valA.ramo === "G") && valA.numero >= 2 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "primo_mae_mat" && valA.valido && (valA.ramo === "F" || valA.ramo === "G") && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "bisneto" && valA.valido && valA.ramo === "A" && valA.numero === 1 && b === 0 && c > 0) {
                ehCompativel = true;
            } else if ((cat === "meio_tio_avo_pat" || cat === "meio_tio_pat") && valA.valido && valA.ramo === "D" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "meio_tio_avoa_pat" && valA.valido && valA.ramo === "E" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if ((cat === "meio_tio_avo_mat" || cat === "meio_tio_mat") && valA.valido && valA.ramo === "F" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "meio_tio_avoa_mat" && valA.valido && valA.ramo === "G" && valA.numero === 1 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if ((cat === "meio_sobrinho" || cat === "meio_sobrinho_pat") && valA.valido && valA.ramo === "B" && valA.numero === 1 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "meio_sobrinho_mat" && valA.valido && valA.ramo === "C" && valA.numero === 1 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_neto" && valA.valido && valA.isConjuge && valA.ramo === "A" && valA.numero === 1 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_sobrinho" && valA.valido && valA.isConjuge && valA.ramo === "A" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_sobrinho_neto" && valA.valido && valA.isConjuge && valA.ramo === "A" && valA.numero >= 2 && b > 0 && c > 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_primo_pat" && valA.valido && valA.isConjuge && valA.ramo === "B" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_primo_mat" && valA.valido && valA.isConjuge && valA.ramo === "C" && valA.numero >= 2 && b > 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_avo_pat" && valA.valido && valA.isConjuge && valA.ramo === "D" && valA.numero === 1 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_avoa_pat" && valA.valido && valA.isConjuge && valA.ramo === "E" && valA.numero === 1 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_avo_mat" && valA.valido && valA.isConjuge && valA.ramo === "F" && valA.numero === 1 && b === 0 && c === 0) {
                ehCompativel = true;
            } else if (cat === "conjuge_avoa_mat" && valA.valido && valA.isConjuge && valA.ramo === "G" && valA.numero === 1 && b === 0 && c === 0) {
                ehCompativel = true;
            }

            if (ehCompativel) {
                this.verificarDuplicidades();
                this.sincronizarHeredograma();
                return;
            }
        }

        // 3. Se o código estava vazio ou é incompatível com a nova categoria selecionada:
        // Sugere o próximo código disponível para a categoria
        this.atribuirCodigoParaParentesco(index, parentescoLabel, matchDict, inCodA, inCodB, inCodC);

        this.verificarDuplicidades();
        this.sincronizarHeredograma();
    },

    atribuirCodigoParaParentesco: function(index, parentescoLabel, matchDict, inCodA, inCodB, inCodC) {
        const p = this.parentes[index];
        const cat = matchDict ? matchDict.categoria : "";

        // Auxiliar: encontra o menor número inteiro >= inicio ainda não utilizado
        const proximoLivre = (numerosUsados, inicio = 1) => {
            let n = inicio;
            while (numerosUsados.includes(n)) n++;
            return n;
        };

        if (cat === "irmao") {
            // Fratria A: A2, A3, A4... (Irmão ou Irmã usam a mesma fratria sequencial!)
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA && !item.codA.startsWith("Z") && (parseInt(item.codB, 10) || 0) === 0 && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.ramo === "A") ? v.numero : null;
                })
                .filter(n => n !== null);
            const prox = proximoLivre(usados, 2);
            p.codA = `A${prox}`;
            p.codB = 0;
            p.codC = 0;
        } else if (cat === "filho") {
            // Filhos do Probando: A1.1, A1.2... (Filho ou Filha usam a mesma sequência!)
            p.codA = "A1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "A1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "neto") {
            // Netos do Probando: A1.1.1, A1.1.2...
            p.codA = "A1";
            p.codB = 1;
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "A1" && (parseInt(item.codB, 10) || 0) === 1)
                .map(item => parseInt(item.codC, 10) || 0)
                .filter(n => n > 0);
            p.codC = proximoLivre(usados, 1);
        } else if (cat === "sobrinho") {
            // Sobrinhos (filhos de irmão/irmã A2, A3...):
            // Tanto Sobrinho quanto Sobrinha vinculam-se ao primeiro irmão disponível (padrão A2)
            const irmao = this.parentes.find(item => {
                const v = validarCodigoCodA(item.codA);
                return v.valido && v.ramo === "A" && v.numero >= 2 && !v.isConjuge && (parseInt(item.codB, 10) || 0) === 0;
            });
            const codAIrmao = irmao ? irmao.codA : "A2";
            p.codA = codAIrmao;

            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === codAIrmao && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "sobrinho_neto") {
            const irmao = this.parentes.find(item => {
                const v = validarCodigoCodA(item.codA);
                return v.valido && v.ramo === "A" && v.numero >= 2 && !v.isConjuge && (parseInt(item.codB, 10) || 0) === 0;
            });
            const codAIrmao = irmao ? irmao.codA : "A2";
            const sobrinho = this.parentes.find(item => {
                return item.codA === codAIrmao && (parseInt(item.codB, 10) || 0) >= 1 && (String(item.codC || "").trim() === "" || String(item.codC || "").trim() === "0");
            });
            const bSob = sobrinho ? parseInt(sobrinho.codB, 10) : 1;

            p.codA = codAIrmao;
            p.codB = bSob;
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === codAIrmao && (parseInt(item.codB, 10) || 0) === bSob)
                .map(item => parseInt(item.codC, 10) || 0)
                .filter(n => n > 0);
            p.codC = proximoLivre(usados, 1);
        } else if (cat === "tio_pat") {
            // Tios/Tias Paternos: B2, B3...
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA && (parseInt(item.codB, 10) || 0) === 0)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.ramo === "B" && !v.isConjuge) ? v.numero : null;
                })
                .filter(n => n !== null);
            const prox = proximoLivre(usados, 2);
            p.codA = `B${prox}`;
            p.codB = 0;
            p.codC = 0;
        } else if (cat === "primo_pat") {
            p.codA = "B2";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "B2" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "tio_mat") {
            // Tios/Tias Maternos: C2, C3...
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA && (parseInt(item.codB, 10) || 0) === 0)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.ramo === "C" && !v.isConjuge) ? v.numero : null;
                })
                .filter(n => n !== null);
            const prox = proximoLivre(usados, 2);
            p.codA = `C${prox}`;
            p.codB = 0;
            p.codC = 0;
        } else if (cat === "primo_mat") {
            p.codA = "C2";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "C2" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_pat") {
            p.codA = "B1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "B1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_mat") {
            p.codA = "C1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "C1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "tio_avo_pat") {
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA && (parseInt(item.codB, 10) || 0) === 0)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.ramo === "D" && !v.isConjuge) ? v.numero : null;
                })
                .filter(n => n !== null);
            const prox = proximoLivre(usados, 2);
            p.codA = `D${prox}`;
            p.codB = 0;
            p.codC = 0;
        } else if (cat === "tio_avo_mat") {
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA && (parseInt(item.codB, 10) || 0) === 0)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.ramo === "F" && !v.isConjuge) ? v.numero : null;
                })
                .filter(n => n !== null);
            const prox = proximoLivre(usados, 2);
            p.codA = `F${prox}`;
            p.codB = 0;
            p.codC = 0;
        } else if (cat === "primo_mae_mat") {
            p.codA = "F2";
            p.codB = 1;
            p.codC = 0;
        } else if (cat === "bisneto") {
            p.codA = "A1";
            // Procura os netos consanguíneos existentes (A1 com codB >= 1 e codC sem ponto)
            const netosExistentes = this.parentes.filter(item => {
                if (item.codA !== "A1") return false;
                const bVal = parseInt(item.codB, 10) || 0;
                const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "");
                return bVal >= 1 && !strC.includes(".") && parseInt(strC, 10) >= 1 && !item.isConjuge;
            });

            let bAlvo = 1;
            let cNetoAlvo = 1;
            if (netosExistentes.length > 0) {
                bAlvo = parseInt(netosExistentes[0].codB, 10) || 1;
                cNetoAlvo = parseInt(netosExistentes[0].codC, 10) || 1;
            } else {
                const filhosExistentes = this.parentes.filter(item => {
                    if (item.codA !== "A1") return false;
                    const bVal = parseInt(item.codB, 10) || 0;
                    const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "");
                    return bVal >= 1 && (strC === "" || strC === "0") && !item.isConjuge;
                });
                if (filhosExistentes.length > 0) {
                    bAlvo = parseInt(filhosExistentes[0].codB, 10) || 1;
                }
            }

            p.codB = bAlvo;

            // Busca os bisnetos existentes para esse neto (codB === bAlvo e codC no formato "cNetoAlvo.dBisneto")
            const usadosBisneto = [];
            this.parentes.forEach((item, idx) => {
                if (idx === index) return;
                if (item.codA === "A1" && (parseInt(item.codB, 10) || 0) === bAlvo) {
                    const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "").trim();
                    const parts = strC.split(".");
                    if (parts.length === 2 && parseInt(parts[0], 10) === cNetoAlvo) {
                        const d = parseInt(parts[1], 10) || 0;
                        if (d > 0) usadosBisneto.push(d);
                    }
                }
            });

            const proxBisneto = proximoLivre(usadosBisneto, 1);
            p.codC = `${cNetoAlvo}.${proxBisneto}`;
        } else if (cat === "conjuge_bisneto") {
            p.codA = "Z1.A1";
            p.codB = 1;
            p.codC = "1.1";
            p.isConjuge = true;
            p.parceiro = "A1.1.1.1";
        } else if (cat === "meio_tio_avo_pat" || cat === "meio_tio_pat") {
            p.codA = "D1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "D1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_tio_avoa_pat") {
            p.codA = "E1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "E1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_tio_avo_mat" || cat === "meio_tio_mat") {
            p.codA = "F1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "F1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_tio_avoa_mat") {
            p.codA = "G1";
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "G1" && (parseInt(item.codC, 10) || 0) === 0)
                .map(item => parseInt(item.codB, 10) || 0)
                .filter(n => n > 0);
            p.codB = proximoLivre(usados, 1);
            p.codC = 0;
        } else if (cat === "meio_sobrinho" || cat === "meio_sobrinho_pat") {
            p.codA = "B1";
            p.codB = 1;
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "B1" && (parseInt(item.codB, 10) || 0) === 1)
                .map(item => parseInt(item.codC, 10) || 0)
                .filter(n => n > 0);
            p.codC = proximoLivre(usados, 1);
        } else if (cat === "meio_sobrinho_mat") {
            p.codA = "C1";
            p.codB = 1;
            const usados = this.parentes
                .filter((item, idx) => idx !== index && item.codA === "C1" && (parseInt(item.codB, 10) || 0) === 1)
                .map(item => parseInt(item.codC, 10) || 0)
                .filter(n => n > 0);
            p.codC = proximoLivre(usados, 1);
        } else if (cat === "conjuge") {
            // Encontra próximos índices livres para Z[n].A1
            const indicesUsados = this.parentes
                .filter((item, idx) => idx !== index && item.codA)
                .map(item => {
                    const v = validarCodigoCodA(item.codA);
                    return (v.valido && v.isConjuge && v.parceiro === "A1") ? v.indiceConjuge : null;
                })
                .filter(n => n !== null);
            const proxZ = proximoLivre(indicesUsados, 1);
            p.codA = `Z${proxZ}.A1`;
            p.codB = 0;
            p.codC = 0;
            const probando = this.parentes.find(item => item.codA === "A1" && (parseInt(item.codB, 10) || 0) === 0);
            if (probando && probando.sexo) {
                p.sexo = probando.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_neto") {
            const netoNode = this.parentes.find(item => item.codA === "A1" && (parseInt(item.codB, 10) || 0) >= 1 && (parseInt(item.codC, 10) || 0) >= 1);
            p.codA = "Z1.A1";
            p.codB = netoNode ? parseInt(netoNode.codB, 10) : 1;
            p.codC = netoNode ? parseInt(netoNode.codC, 10) : 1;
            p.isConjuge = true;
            p.parceiro = `A1.${p.codB}.${p.codC}`;
            if (netoNode && netoNode.sexo) {
                p.sexo = netoNode.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_sobrinho") {
            const sobNode = this.parentes.find(item => item.codA && item.codA.startsWith("A") && item.codA !== "A1" && (parseInt(item.codB, 10) || 0) >= 1 && (String(item.codC || "").trim() === "" || String(item.codC || "").trim() === "0"));
            const codTronco = sobNode ? sobNode.codA : "A2";
            p.codA = `Z1.${codTronco}`;
            p.codB = sobNode ? parseInt(sobNode.codB, 10) : 1;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = `${codTronco}.${p.codB}`;
            if (sobNode && sobNode.sexo) {
                p.sexo = sobNode.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_sobrinho_neto") {
            const snNode = this.parentes.find(item => item.codA && item.codA.startsWith("A") && item.codA !== "A1" && (parseInt(item.codB, 10) || 0) >= 1 && (parseInt(item.codC, 10) || 0) >= 1);
            const codTronco = snNode ? snNode.codA : "A2";
            const bSN = snNode ? parseInt(snNode.codB, 10) : 1;
            const cSN = snNode ? parseInt(snNode.codC, 10) : 1;
            p.codA = `Z1.${codTronco}`;
            p.codB = bSN;
            p.codC = cSN;
            p.isConjuge = true;
            p.parceiro = `${codTronco}.${bSN}.${cSN}`;
            if (snNode && snNode.sexo) {
                p.sexo = snNode.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_primo_pat") {
            const primoNode = this.parentes.find(item => item.codA && item.codA.startsWith("B") && item.codA !== "B1" && (parseInt(item.codB, 10) || 0) >= 1);
            const codTronco = primoNode ? primoNode.codA : "B2";
            p.codA = `Z1.${codTronco}`;
            p.codB = primoNode ? parseInt(primoNode.codB, 10) : 1;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = `${codTronco}.${p.codB}`;
            if (primoNode && primoNode.sexo) {
                p.sexo = primoNode.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_primo_mat") {
            const primoNode = this.parentes.find(item => item.codA && item.codA.startsWith("C") && item.codA !== "C1" && (parseInt(item.codB, 10) || 0) >= 1);
            const codTronco = primoNode ? primoNode.codA : "C2";
            p.codA = `Z1.${codTronco}`;
            p.codB = primoNode ? parseInt(primoNode.codB, 10) : 1;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = `${codTronco}.${p.codB}`;
            if (primoNode && primoNode.sexo) {
                p.sexo = primoNode.sexo === "F" ? "M" : "F";
            }
        } else if (cat === "conjuge_avo_pat") {
            p.codA = "Z1.D1";
            p.codB = 0;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = "D1";
            p.sexo = "F";
        } else if (cat === "conjuge_avoa_pat") {
            p.codA = "Z1.E1";
            p.codB = 0;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = "E1";
            p.sexo = "M";
        } else if (cat === "conjuge_avo_mat") {
            p.codA = "Z1.F1";
            p.codB = 0;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = "F1";
            p.sexo = "F";
        } else if (cat === "conjuge_avoa_mat") {
            p.codA = "Z1.G1";
            p.codB = 0;
            p.codC = 0;
            p.isConjuge = true;
            p.parceiro = "G1";
            p.sexo = "M";
        } else if (matchDict) {
            p.codA = matchDict.codA;
            p.codB = matchDict.codB;
            p.codC = matchDict.codC;
            if (matchDict.sexo) p.sexo = matchDict.sexo;
            if (matchDict.codA && matchDict.codA.startsWith("Z")) {
                p.isConjuge = true;
                const v = validarCodigoCodA(p.codA);
                const tronco = v.valido ? v.parceiro.split('.')[0] : p.codA.replace(/^Z\d*\.?/, '');
                const strC = String(p.codC !== null && p.codC !== undefined ? p.codC : "0").trim();
                p.parceiro = (strC !== "" && strC !== "0") ? `${tronco}.${p.codB}.${strC}` : (p.codB > 0 ? `${tronco}.${p.codB}` : tronco);
            }
        }

        if (inCodA) {
            inCodA.value = p.codA;
            inCodA.classList.remove("is-invalid");
            inCodA.classList.add("is-valid");
        }
        if (inCodB) inCodB.value = (p.codB !== null && p.codB !== undefined) ? p.codB : "0";
        if (inCodC) inCodC.value = (p.codC !== null && p.codC !== undefined) ? p.codC : "0";
    },

    aplicarDeducaoPorCodigo: function(index, inCodA, inParentesco, selSexo) {
        const p = this.parentes[index];
        if (!p) return;
        if (this.config && this.config.travarProbando && this._isProbando(p)) return;

        const val = validarCodigoCodA(p.codA);
        if (val.valido && val.isConjuge) {
            const bVal = (p.codB !== "" && p.codB !== null && p.codB !== undefined) ? parseInt(p.codB, 10) : (val.codB || 0);
            const strC = (p.codC !== "" && p.codC !== null && p.codC !== undefined) ? String(p.codC).trim() : (val.codC ? String(val.codC).trim() : "0");
            const cVal = strC.includes(".") ? strC : (parseInt(strC, 10) || 0);
            p.codB = bVal;
            p.codC = cVal;
            p.isConjuge = true;
            const tronco = val.parceiro.split('.')[0];
            p.parceiro = (strC !== "" && strC !== "0") ? `${tronco}.${bVal}.${strC}` : (bVal > 0 ? `${tronco}.${bVal}` : tronco);
        }

        // Sugestão de sexo APENAS se estiver vazio
        if (!p.sexo || p.sexo === "") {
            if (val.valido) {
                const b = parseInt(p.codB, 10) || 0;
                if (val.isConjuge) {
                    const tronco = val.parceiro.split('.')[0];
                    const parceiroNode = this.parentes.find(item => item.codA === tronco && (parseInt(item.codB, 10) || 0) === b);
                    if (parceiroNode && parceiroNode.sexo) {
                        p.sexo = parceiroNode.sexo === "F" ? "M" : "F";
                        if (selSexo) selSexo.value = p.sexo;
                    }
                } else if (b === 0 && val.numero === 1) {
                    if (["C", "E", "G", "I", "K", "M", "O"].includes(val.ramo)) {
                        p.sexo = "F";
                        if (selSexo) selSexo.value = "F";
                    } else if (["B", "D", "F", "H", "J", "L", "N"].includes(val.ramo)) {
                        p.sexo = "M";
                        if (selSexo) selSexo.value = "M";
                    }
                }
            }
        }

        const parentescoSugerido = deduzirParentescoPorCodigo(p.codA, p.codB, p.codC, p.sexo);
        p.parentesco = parentescoSugerido;
        if (inParentesco) inParentesco.value = parentescoSugerido || "";

        this.sincronizarHeredograma();
    },

    /**
     * Adicionar Novo Parente:
     * Todos os campos vêm vazios/null, exceto Estado Vital que vem como "Vivo"
     */
    adicionarParente: function() {
        const novo = {
            codA: "",
            codB: "",
            codC: "",
            parentesco: "",
            sexo: "",
            idade: null,
            anoNasc: null,
            estadoVital: "Vivo",
            idadeMorte: null,
            diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }],
            exameGenetico: { status: "nao_realizado", gene: "", variante: "" }
        };

        this.parentes.push(novo);
        this.renderizarTabela();
        this.sincronizarHeredograma();

        const wrapper = document.querySelector(".table-wrapper");
        if (wrapper) wrapper.scrollTop = wrapper.scrollHeight;
    },

    /**
     * Duplica um parente clonando seus dados e diagnósticos,
     * calculando o próximo código genealógico livre na mesma categoria.
     */
    duplicarParente: function(index) {
        const p = this.parentes[index];
        if (!p) return;
        const isProbando = (p.codA || "").toUpperCase().trim() === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0;
        if (isProbando) return;

        // Clone profundo de todos os dados clínicos e diagnósticos
        const novo = {
            codA: p.codA || "",
            codB: (p.codB !== null && p.codB !== undefined && p.codB !== "") ? p.codB : 0,
            codC: (p.codC !== null && p.codC !== undefined && p.codC !== "") ? p.codC : 0,
            sexo: p.sexo || "F",
            parentesco: p.parentesco || "",
            idade: (p.idade !== null && p.idade !== undefined) ? p.idade : null,
            anoNasc: (p.anoNasc !== null && p.anoNasc !== undefined) ? p.anoNasc : null,
            estadoVital: p.estadoVital || "Vivo",
            idadeMorte: (p.idadeMorte !== null && p.idadeMorte !== undefined) ? p.idadeMorte : null,
            diagnosticos: Array.isArray(p.diagnosticos) ? JSON.parse(JSON.stringify(p.diagnosticos)) : (
                Array.isArray(p.diags) ? JSON.parse(JSON.stringify(p.diags)) : []
            ),
            diags: Array.isArray(p.diags) ? JSON.parse(JSON.stringify(p.diags)) : (
                Array.isArray(p.diagnosticos) ? JSON.parse(JSON.stringify(p.diagnosticos)) : []
            ),
            exameGenetico: p.exameGenetico ? JSON.parse(JSON.stringify(p.exameGenetico)) : { status: "nao_realizado", gene: "", variante: "" }
        };

        const val = validarCodigoCodA(p.codA);
        const b = parseInt(p.codB, 10) || 0;
        const strC = String(p.codC !== null && p.codC !== undefined ? p.codC : "0").trim();
        const cNum = parseInt(p.codC, 10) || 0;

        // 1. Cônjuge (ex: Z1.A1 -> Z2.A1, Z1.A2 -> Z2.A2)
        if (val.isConjuge && val.parceiro) {
            const tronco = val.parceiro.split('.')[0];
            const zExistentes = [];
            this.parentes.forEach(item => {
                const v = validarCodigoCodA(item.codA);
                if (v.valido && v.isConjuge && v.parceiro.split('.')[0] === tronco) {
                    zExistentes.push(v.indiceConjuge);
                }
            });
            let nextZ = 1;
            while (zExistentes.includes(nextZ)) nextZ++;
            novo.codA = `Z${nextZ}.${tronco}`;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }
        // 2. Bisneto (codC com ponto, ex: "1.1" -> "1.2")
        else if (strC.includes(".")) {
            const parts = strC.split(".");
            const prefix = parts[0];
            const subExistentes = [];
            this.parentes.forEach(item => {
                if ((item.codA || "").toUpperCase().trim() === (p.codA || "").toUpperCase().trim() &&
                    (parseInt(item.codB, 10) || 0) === b) {
                    const itemC = String(item.codC || "").trim();
                    if (itemC.startsWith(prefix + ".")) {
                        const sub = parseInt(itemC.split(".")[1], 10);
                        if (!isNaN(sub)) subExistentes.push(sub);
                    }
                }
            });
            let nextSub = 1;
            while (subExistentes.includes(nextSub)) nextSub++;
            novo.codC = `${prefix}.${nextSub}`;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }
        // 3. Neto (codC > 0, ex: codB=1, codC=1 -> codC=2)
        else if (cNum > 0) {
            const cExistentes = [];
            this.parentes.forEach(item => {
                if ((item.codA || "").toUpperCase().trim() === (p.codA || "").toUpperCase().trim() &&
                    (parseInt(item.codB, 10) || 0) === b) {
                    const ic = parseInt(item.codC, 10) || 0;
                    if (ic > 0 && !String(item.codC).includes(".")) {
                        cExistentes.push(ic);
                    }
                }
            });
            let nextC = 1;
            while (cExistentes.includes(nextC)) nextC++;
            novo.codC = nextC;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }
        // 4. Filho(a) do Probando (codA == "A1", codB > 0, codC == 0)
        else if ((p.codA || "").toUpperCase().trim() === "A1" && b > 0) {
            const bExistentes = [];
            this.parentes.forEach(item => {
                if ((item.codA || "").toUpperCase().trim() === "A1") {
                    const ib = parseInt(item.codB, 10) || 0;
                    const ic = parseInt(item.codC, 10) || 0;
                    if (ib > 0 && ic === 0) {
                        bExistentes.push(ib);
                    }
                }
            });
            let nextB = 1;
            while (bExistentes.includes(nextB)) nextB++;
            novo.codB = nextB;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }
        // 5. Fratria / Tios / Irmãos / Primos (codB == 0, codC == 0, ex: A2 -> A3, C2 -> C3, B2 -> B3)
        else if (b === 0 && cNum === 0 && val.valido && !val.isConjuge) {
            const ramo = val.ramo;
            const numExistentes = [];
            this.parentes.forEach(item => {
                const v = validarCodigoCodA(item.codA);
                const ib = parseInt(item.codB, 10) || 0;
                const ic = parseInt(item.codC, 10) || 0;
                if (v.valido && v.ramo === ramo && !v.isConjuge && ib === 0 && ic === 0) {
                    numExistentes.push(v.numero);
                }
            });
            let nextNum = 1;
            while (numExistentes.includes(nextNum)) nextNum++;
            novo.codA = `${ramo}${nextNum}`;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }
        // Fallback genérico: se codB > 0
        else if (b > 0) {
            const bExistentes = [];
            this.parentes.forEach(item => {
                if ((item.codA || "").toUpperCase().trim() === (p.codA || "").toUpperCase().trim()) {
                    const ib = parseInt(item.codB, 10) || 0;
                    if (ib > 0) bExistentes.push(ib);
                }
            });
            let nextB = 1;
            while (bExistentes.includes(nextB)) nextB++;
            novo.codB = nextB;
            novo.parentesco = deduzirParentescoPorCodigo(novo.codA, novo.codB, novo.codC, novo.sexo) || p.parentesco;
        }

        // Insere imediatamente abaixo silenciosamente
        this.parentes.splice(index + 1, 0, novo);
        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    /**
     * Reordena um parente na tabela de forma puramente posicional (sem recalcular códigos)
     */
    reordenarParente: function(fromIdx, toIdx) {
        if (fromIdx <= 0 || toIdx <= 0) return; // Probando (índice 0) é fixo
        if (fromIdx >= this.parentes.length || toIdx >= this.parentes.length) return;
        if (fromIdx === toIdx) return;

        const [movido] = this.parentes.splice(fromIdx, 1);
        this.parentes.splice(toIdx, 0, movido);
        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    /**
     * Remover Parente com Compactação Sequencial Automática:
     * Exemplo: Ao remover A2, A3 vira A2, A4 vira A3, etc.
     */
    removerParente: function(index) {
        const p = this.parentes[index];
        if (p.codA === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0) {
            alert("O Probando (A1) é o nó de referência obrigatório do heredograma e não pode ser excluído.");
            return;
        }

        const codARemovido = p.codA || "";
        const bRemovido = (p.codB !== "" && p.codB !== null) ? parseInt(p.codB, 10) : 0;
        const cRemovido = (p.codC !== "" && p.codC !== null) ? parseInt(p.codC, 10) : 0;
        const valRemovido = validarCodigoCodA(codARemovido);

        // Remove da lista
        this.parentes.splice(index, 1);

        // 1. Compactação de fratria de codA (onde b === 0 e c === 0)
        if (valRemovido.valido && !valRemovido.isConjuge && bRemovido === 0 && cRemovido === 0) {
            const ramo = valRemovido.ramo;
            const numRemovido = valRemovido.numero;

            this.parentes.forEach(item => {
                const valItem = validarCodigoCodA(item.codA);
                const ib = parseInt(item.codB, 10) || 0;
                const ic = parseInt(item.codC, 10) || 0;

                if (valItem.valido && valItem.ramo === ramo && !valItem.isConjuge && ib === 0 && ic === 0) {
                    if (valItem.numero > numRemovido) {
                        const novoNum = valItem.numero - 1;
                        item.codA = `${ramo}${novoNum}`;
                        item.parentesco = deduzirParentescoPorCodigo(item.codA, item.codB, item.codC, item.sexo);
                    }
                }
            });
        }

        // 2. Compactação de descendência de codB (onde c === 0 e b > bRemovido)
        if (bRemovido > 0 && cRemovido === 0) {
            this.parentes.forEach(item => {
                const ic = parseInt(item.codC, 10) || 0;
                const ib = parseInt(item.codB, 10) || 0;
                if ((item.codA || "").trim().toUpperCase() === codARemovido.trim().toUpperCase() && ic === 0 && ib > bRemovido) {
                    item.codB = ib - 1;
                    item.parentesco = deduzirParentescoPorCodigo(item.codA, item.codB, item.codC, item.sexo);
                }
            });
        }

        // 3. Compactação de cônjuges do mesmo parceiro (onde isConjuge e parceiro === valRemovido.parceiro)
        if (valRemovido.valido && valRemovido.isConjuge && valRemovido.indiceConjuge) {
            const parceiroRemovido = valRemovido.parceiro;
            const idxRemovido = valRemovido.indiceConjuge;
            this.parentes.forEach(item => {
                const valItem = validarCodigoCodA(item.codA);
                if (valItem.valido && valItem.isConjuge && valItem.parceiro === parceiroRemovido) {
                    if (valItem.indiceConjuge > idxRemovido) {
                        const novoIdx = valItem.indiceConjuge - 1;
                        item.codA = `Z${novoIdx}.${parceiroRemovido}`;
                        item.parentesco = deduzirParentescoPorCodigo(item.codA, item.codB, item.codC, item.sexo);
                    }
                }
            });
        }

        // 4. Compactação de descendência de codC (onde c > cRemovido para o mesmo codA e codB em netos simples)
        if (cRemovido > 0 && !String(p.codC).includes(".")) {
            this.parentes.forEach(item => {
                if (String(item.codC).includes(".")) return;
                const ic = parseInt(item.codC, 10) || 0;
                const ib = parseInt(item.codB, 10) || 0;
                if ((item.codA || "").trim().toUpperCase() === codARemovido.trim().toUpperCase() && ib === bRemovido && ic > cRemovido) {
                    item.codC = ic - 1;
                    item.parentesco = deduzirParentescoPorCodigo(item.codA, item.codB, item.codC, item.sexo);
                }
            });
        }

        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    abrirModalDiagnosticos: function(index) {
        this.parenteEditandoIndex = index;
        const p = this.parentes[index];
        const modal = document.getElementById("modal-diagnosticos");
        const modalTitle = document.getElementById("modal-diagnosticos-title");
        const diagsDesc = document.getElementById("modal-diags-desc-text");

        if (modalTitle) {
            const rotulo = p.parentesco || p.codA || "Familiar";
            const sexoRotulo = p.sexo === "M" ? "Masculino" : (p.sexo === "F" ? "Feminino" : "Indet.");
            modalTitle.textContent = `Exames e Diagnósticos • ${rotulo} (${sexoRotulo})`;
        }
        if (diagsDesc) {
            const sexoRotulo = p.sexo === "M" ? "masculino" : "feminino";
            diagsDesc.textContent = `Catálogo oficial do REDCap para familiares do sexo ${sexoRotulo}:`;
        }

        // 1. Inicializar Campos do Exame Genético
        const selStatus = document.getElementById("modal-gen-status");
        const inGene = document.getElementById("modal-gen-gene");
        const inVariante = document.getElementById("modal-gen-variante");
        const exGen = p.exameGenetico || { status: "nao_realizado", gene: "", variante: "" };

        if (selStatus) {
            selStatus.value = (exGen.status && exGen.status !== "sem_teste") ? exGen.status : "nao_realizado";
        }
        if (inGene) {
            inGene.value = exGen.gene || "";
        }
        if (inVariante) {
            inVariante.value = exGen.variante || "";
        }
        this.atualizarReatividadeExameGenetico();

        // 2. Inicializar Lista de Tumores
        const listContainer = document.getElementById("modal-tumores-list");
        if (listContainer) {
            listContainer.innerHTML = "";
            const diags = p.diags || [];
            if (diags.length === 0) {
                this.adicionarLinhaTumorModal("Sem histórico", "", "");
            } else {
                diags.forEach(d => {
                    const isOutroGenerico = /^(?:outro|outros|outro c[aâ]ncer)$/i.test((d.tumor || "").trim());
                    const outroExib = isOutroGenerico ? (d.outroTexto || d.outro || "") : (d.outroTexto || "");
                    this.adicionarLinhaTumorModal(d.tumor, d.idade, outroExib);
                });
            }
        }

        if (modal) modal.classList.add("active");
    },

    fecharModalDiagnosticos: function() {
        const modal = document.getElementById("modal-diagnosticos");
        if (modal) modal.classList.remove("active");
        if (typeof DiagnosticoCombobox !== "undefined" && DiagnosticoCombobox.fechar) {
            DiagnosticoCombobox.fechar();
        }
        this.parenteEditandoIndex = null;
    },

    adicionarLinhaTumorModal: function(tumorPadrao = "", idadePadrao = "", outroTextoPadrao = "") {
        const container = document.getElementById("modal-tumores-list");
        if (!container) return;

        const p = this.parenteEditandoIndex !== null ? this.parentes[this.parenteEditandoIndex] : null;
        const sexo = p ? p.sexo : "F";

        const row = document.createElement("div");
        row.className = "tumor-entry-row";

        // 1. Combobox Wrapper para Diagnóstico (Filtro e Autocomplete com Busca)
        const wrapDiag = document.createElement("div");
        wrapDiag.className = "diag-combobox-wrapper parentesco-combobox-wrapper";
        wrapDiag.style.position = "relative";
        wrapDiag.style.display = "flex";
        wrapDiag.style.alignItems = "center";
        wrapDiag.style.flex = "1";
        wrapDiag.style.minWidth = "170px";

        const inDiag = document.createElement("input");
        inDiag.type = "text";
        inDiag.className = "table-input diag-combobox-input parentesco-combobox-input";
        inDiag.placeholder = "Selecione ou digite o diagnóstico...";
        inDiag.autocomplete = "off";
        inDiag.spellcheck = false;

        let valorInicial = tumorPadrao || "";
        const normPadrao = valorInicial ? normalizarNomeTumor(valorInicial) : "";
        inDiag.value = normPadrao;

        const btnArrowDiag = document.createElement("button");
        btnArrowDiag.type = "button";
        btnArrowDiag.className = "combobox-arrow-btn parentesco-combobox-arrow";
        btnArrowDiag.tabIndex = -1;
        btnArrowDiag.title = "Abrir lista de diagnósticos";
        btnArrowDiag.innerHTML = `
            <svg width="10" height="6" viewBox="0 0 10 6">
                <path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/>
            </svg>
        `;

        wrapDiag.appendChild(inDiag);
        wrapDiag.appendChild(btnArrowDiag);

        // 2. Campo Livre para "Outro" (Habilita quando "Outro" for selecionado)
        const inOutro = document.createElement("input");
        inOutro.type = "text";
        inOutro.className = "table-input diag-outro-custom-input";
        inOutro.placeholder = "Especifique o diagnóstico...";
        inOutro.value = outroTextoPadrao || "";
        inOutro.style.flex = "1";
        inOutro.style.minWidth = "150px";
        inOutro.style.display = (normPadrao === "Outro") ? "block" : "none";

        // 3. Campo de Idade ao Diagnóstico
        const inIdade = document.createElement("input");
        inIdade.type = "number";
        inIdade.className = "table-input diag-idade-input";
        inIdade.placeholder = "Idade";
        inIdade.title = "Idade ao diagnóstico em anos";
        inIdade.style.width = "72px";
        inIdade.style.textAlign = "center";
        inIdade.min = "0";
        inIdade.max = "120";
        inIdade.value = (idadePadrao !== null && idadePadrao !== undefined) ? idadePadrao : "";

        // 4. Botão de Remoção de Linha
        const btnRem = document.createElement("button");
        btnRem.type = "button";
        btnRem.className = "btn-remove-tumor";
        btnRem.title = "Remover diagnóstico";
        btnRem.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
        btnRem.addEventListener("click", () => {
            row.remove();
        });

        // Reatividade dinâmica: atualiza visibilidade de 'Outro' e habilitação de Idade
        const atualizarReatividade = (itemObj) => {
            const val = inDiag.value.trim();
            const isStatus = (itemObj && itemObj.isStatus) || val === "Sem histórico" || val === "Histórico desconhecido";
            const isOutro = (itemObj && (itemObj.isOutro || itemObj.label === "Outro")) || val.toLowerCase() === "outro";

            if (isStatus) {
                inIdade.value = "";
                inIdade.disabled = true;
                inIdade.placeholder = "—";
                inIdade.style.opacity = "0.4";
                inOutro.style.display = "none";
                inOutro.value = "";
            } else if (isOutro) {
                inIdade.disabled = false;
                inIdade.placeholder = "Idade Dx";
                inIdade.style.opacity = "1";
                inOutro.style.display = "block";
                setTimeout(() => inOutro.focus(), 50);
            } else {
                inIdade.disabled = false;
                inIdade.placeholder = "Idade Dx";
                inIdade.style.opacity = "1";
                inOutro.style.display = "none";
            }
        };

        // Attach Combobox
        DiagnosticoCombobox.attach(wrapDiag, inDiag, btnArrowDiag, row, () => sexo, (item) => {
            atualizarReatividade(item);
        });

        inDiag.addEventListener("input", () => {
            const match = DiagnosticoCombobox.obterItemPorTexto(inDiag.value, sexo);
            atualizarReatividade(match);
        });

        if (normPadrao) {
            const itemInicial = DiagnosticoCombobox.obterItemPorTexto(normPadrao, sexo);
            atualizarReatividade(itemInicial);
        } else {
            // Nova linha vazia: deixa idade habilitada para preenchimento
            inIdade.disabled = false;
            inIdade.placeholder = "Idade Dx";
            inIdade.style.opacity = "1";
            inOutro.style.display = "none";
        }

        row.appendChild(wrapDiag);
        row.appendChild(inOutro);
        row.appendChild(inIdade);
        row.appendChild(btnRem);
        container.appendChild(row);
    },

    salvarDiagnosticosModal: function() {
        if (this.parenteEditandoIndex === null) return;
        const p = this.parentes[this.parenteEditandoIndex];

        // 1. Salvar Exame Genético
        const selStatus = document.getElementById("modal-gen-status");
        const inGene = document.getElementById("modal-gen-gene");
        const inVariante = document.getElementById("modal-gen-variante");

        const statusGen = selStatus ? selStatus.value : "nao_realizado";
        const geneVal = inGene ? inGene.value.trim().toUpperCase() : "";
        const varianteVal = inVariante ? inVariante.value.trim() : "";

        if (statusGen !== "nao_realizado") {
            p.exameGenetico = {
                status: statusGen,
                gene: geneVal,
                variante: varianteVal
            };
        } else {
            p.exameGenetico = {
                status: "nao_realizado",
                gene: "",
                variante: ""
            };
        }

        // 2. Salvar Diagnósticos Oncológicos
        const container = document.getElementById("modal-tumores-list");
        const rows = container.querySelectorAll(".tumor-entry-row");
        const sexo = p ? p.sexo : "F";

        const novosDiags = [];
        rows.forEach(r => {
            const inDiag = r.querySelector(".diag-combobox-input");
            const inOutro = r.querySelector(".diag-outro-custom-input");
            const inIdade = r.querySelector(".diag-idade-input");
            if (!inDiag) return;

            const val = inDiag.value.trim();
            if (!val) return;

            const itemOficial = DiagnosticoCombobox.obterItemPorTexto(val, sexo);
            let tumorNome = itemOficial ? itemOficial.label : normalizarNomeTumor(val);
            let code = itemOficial ? itemOficial.code : "";
            let isStatus = itemOficial ? !!itemOficial.isStatus : (tumorNome === "Sem histórico" || tumorNome === "Histórico desconhecido");

            let outroTexto = "";
            if ((tumorNome === "Outro" || tumorNome === "Outro câncer") && inOutro) {
                outroTexto = inOutro.value.trim();
            }

            const rawDiag = {
                tumor: tumorNome,
                codigo: code,
                code: code,
                isStatus: isStatus,
                outro: outroTexto,
                outroTexto: outroTexto,
                idade: (!isStatus && inIdade && inIdade.value) ? parseInt(inIdade.value, 10) : null
            };

            novosDiags.push(typeof resolverDiagnosticoRedcap === "function" ? resolverDiagnosticoRedcap(rawDiag, sexo) : rawDiag);
        });

        // Se o usuário adicionou diagnósticos oncológicos reais, remove marcação isolada de status ("Sem histórico")
        const temTumorReal = novosDiags.some(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC" && d.tumor !== "Sem histórico" && d.tumor !== "Histórico desconhecido");
        const diagsFinais = temTumorReal ? novosDiags.filter(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC") : novosDiags;

        if (diagsFinais.length > 0) {
            p.diags = diagsFinais;
            if (temTumorReal) {
                p.history_code = "2";
            } else if (diagsFinais.some(d => d.codigo === "HIST_DESC" || d.code === "HIST_DESC")) {
                p.history_code = "0";
            } else {
                p.history_code = "1";
            }
        } else {
            p.diags = [{ tumor: "Sem histórico", codigo: "SEM_HIST", code: "SEM_HIST", isStatus: true, idade: null, outro: "", outroTexto: "" }];
            p.history_code = "1";
        }
        this.fecharModalDiagnosticos();
        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    atualizarReatividadeExameGenetico: function() {
        const selStatus = document.getElementById("modal-gen-status");
        const inGene = document.getElementById("modal-gen-gene");
        const inVariante = document.getElementById("modal-gen-variante");
        const boxDetalhes = document.getElementById("modal-gen-detalhes");
        const previewBox = document.getElementById("modal-gen-preview-box");
        const previewText = document.getElementById("modal-gen-preview-text");
        if (!selStatus) return;

        const status = selStatus.value;
        const isAtivo = (status && status !== "nao_realizado" && status !== "sem_teste");

        if (boxDetalhes) {
            boxDetalhes.style.opacity = isAtivo ? "1" : "0.35";
            boxDetalhes.style.pointerEvents = isAtivo ? "auto" : "none";
        }
        if (inGene) inGene.disabled = !isAtivo;
        if (inVariante) inVariante.disabled = !isAtivo;

        if (!isAtivo) {
            if (previewBox) previewBox.style.display = "none";
            return;
        }

        if (previewBox) previewBox.style.display = "flex";

        let sinal = "+";
        let cor = "#7c3aed";
        let bg = "rgba(124, 58, 237, 0.08)";
        let border = "rgba(124, 58, 237, 0.3)";

        if (status === "negativo") {
            sinal = "-";
            cor = "#475569";
            bg = "rgba(100, 116, 139, 0.08)";
            border = "rgba(100, 116, 139, 0.3)";
        } else if (status === "vus") {
            sinal = "VUS";
            cor = "#d97706";
            bg = "rgba(217, 119, 6, 0.08)";
            border = "rgba(217, 119, 6, 0.3)";
        }

        const gene = inGene && inGene.value.trim() ? inGene.value.trim().toUpperCase() : "";
        const variante = inVariante && inVariante.value.trim() ? inVariante.value.trim() : "";
        const textoNotacao = gene ? `${sinal} ${gene}${variante ? ' (' + variante + ')' : ''}` : sinal;

        if (previewText) {
            previewText.textContent = textoNotacao;
            previewText.style.color = cor;
        }
        if (previewBox) {
            previewBox.style.background = bg;
            previewBox.style.borderColor = border;
        }
    },

    selecionarChipGene: function(geneNome) {
        const selStatus = document.getElementById("modal-gen-status");
        const inGene = document.getElementById("modal-gen-gene");
        if (selStatus && selStatus.value === "nao_realizado") {
            selStatus.value = "positivo";
        }
        if (inGene) {
            inGene.value = geneNome;
            inGene.focus();
        }
        this.atualizarReatividadeExameGenetico();
    },

    gerarPayloadJSON: function() {
        // Garante calibração total de códigos REDCap (codigo, code, outro, history_code) antes da exportação
        const parentesCalibrados = (typeof normalizarParentesRedcap === "function")
            ? normalizarParentesRedcap(this.parentes)
            : this.parentes;

        return {
            versao: "1.3",
            criadoEm: new Date().toISOString(),
            dataAtendimento: document.getElementById("input-data-atendimento") ? document.getElementById("input-data-atendimento").value : new Date().toISOString().slice(0, 10),
            fonte: "AGC Analytics — Gerador de Heredogramas com IA (FMRP-USP)",
            parentes: parentesCalibrados
        };
    },

    exportarJSON: function() {
        const payload = this.gerarPayloadJSON();
        const jsonStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "historia_familiar_tabela.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    enviarParaFormulario: function() {
        if (!Array.isArray(this.parentes) || this.parentes.length === 0) {
            alert("Adicione ao menos um membro na tabela antes de enviar ao Formulário Clínico.");
            return;
        }
        const payload = this.gerarPayloadJSON();
        if (!window.AgcShell || !window.AgcShell.savePedigreeHandoff(payload, "Gerador com IA")) {
            alert("Não foi possível preparar o envio direto (armazenamento local bloqueado). Utilize o botão 'Exportar JSON'.");
            return;
        }
        const targetUrl = window.AgcShell.getFormularioUrl("gerador_ia");
        window.location.href = targetUrl;
    },

    importarJSON: function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const dados = JSON.parse(e.target.result);
                if (dados && Array.isArray(dados.parentes)) {
                    this.parentes = (typeof normalizarParentesRedcap === "function")
                        ? normalizarParentesRedcap(dados.parentes)
                        : dados.parentes;
                    if (dados.dataAtendimento) {
                        const inputData = document.getElementById("input-data-atendimento");
                        if (inputData) {
                            let dtVal = String(dados.dataAtendimento).trim();
                            const mBr = dtVal.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
                            if (mBr) dtVal = `${mBr[3]}-${mBr[2]}-${mBr[1]}`;
                            inputData.value = dtVal;
                        }
                    }
                    this.renderizarTabela();
                    this.sincronizarHeredograma();
                    alert("Tabela de história familiar importada com sucesso!");
                } else {
                    alert("Formato de arquivo JSON inválido. O arquivo deve conter uma lista de parentes.");
                }
            } catch (err) {
                alert("Erro ao processar arquivo JSON: " + err.message);
            }
            event.target.value = "";
        };
        reader.readAsText(file);
    }
};

window.TabelaParentes = TabelaParentes;
window.ParentescoCombobox = ParentescoCombobox;
window.DiagnosticoCombobox = DiagnosticoCombobox;
window.escapeHTML = escapeHTML;
window.normalizarTextoParentesco = normalizarTextoParentesco;

