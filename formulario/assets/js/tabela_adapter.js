/**
 * AGC Analytics — Adaptador do Formulário Clínico para TabelaParentes
 * Depende de: ../shared/js/redcap_contracts.js, ../shared/js/catalogo_clinico.js e ../shared/js/tabela_core.js
 *
 * Herda de shared/js/tabela_core.js:
 *  - ParentescoCombobox, escapeHTML, normalizarTextoParentesco
 *  - Toda a engine genealógica (duplicarParente, removerParente, corrigirSequenciaCodigo,
 *    reordenarParente, verificarDuplicidades, obterOpcoesConjuges, aplicarDeducaoPorCodigo,
 *    aplicarDeducaoPorParentesco, atribuirCodigoParaParentesco e cálculos de idade/ano).
 *
 * Sobrescreve apenas a UI/ciclo de vida específicos do Formulário (Probando sincronizado com
 * Abas 1 e 3, tabela sem coluna de Exame Genético, modal REDCap e importador JSON blindado).
 */

(function(window) {
    'use strict';

    if (!window.TabelaParentes) {
        console.error('[tabela_adapter] shared/js/tabela_core.js deve ser carregado antes de tabela_adapter.js');
        return;
    }

    window.TabelaParentes.config = {
        modo: 'formulario',
        travarProbando: true,
        habilitarExameGenetico: false
    };

    Object.assign(window.TabelaParentes, {
    init: function() {
        try {
            ParentescoCombobox.init();
        } catch (e) {
            console.warn("ParentescoCombobox.init error:", e);
        }

        // Registra eventos globais imediatamente
        this.registrarEventosGlobais();

        // Se a lista de parentes estiver vazia, inicializa com o Probando A1 padrão
        if (!Array.isArray(this.parentes) || this.parentes.length === 0) {
            this.inicializarProbandoPadrao();
        }

        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    obterDadosProbandoDoFormulario: function() {
        // 1. Sexo (Aba 1)
        const sexEl = document.querySelector('input[name="sex"]:checked');
        let sexo = "F";
        if (sexEl) {
            sexo = (sexEl.value === "2") ? "M" : "F";
        }

        // 2. Idade (Aba 1)
        const idadeInput = document.getElementById("field-idade");
        let idade = null;
        if (idadeInput && idadeInput.value !== "") {
            const parsed = parseInt(idadeInput.value, 10);
            if (!isNaN(parsed)) idade = parsed;
        }

        // 3. Data e Ano de Nascimento (Aba 1)
        const dobInput = document.getElementById("field-dob");
        let anoNasc = null;
        if (dobInput && dobInput.value) {
            const valDob = dobInput.value.trim();
            const mBr = valDob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
            if (mBr) {
                anoNasc = parseInt(mBr[3], 10);
            } else {
                const parts = valDob.split("-");
                if (parts.length === 3 && parts[0].length === 4) {
                    anoNasc = parseInt(parts[0], 10);
                }
            }
        }
        if (anoNasc === null && idade !== null) {
            anoNasc = this.calcularAnoNascPorIdade(idade);
        }

        // 4. Diagnósticos Oncológicos do Probando (Aba 3: História Pessoal)
        const diags = [];
        const nPrimEl = document.getElementById("field-n-primarios");
        const qtdPrimarios = nPrimEl && nPrimEl.value ? (parseInt(nPrimEl.value, 10) || 1) : 1;

        for (let i = 1; i <= qtdPrimarios; i++) {
            const primEl = document.getElementById(`field-primario-${i}`);
            const idadeDxEl = document.getElementById(`field-idade-dx-${i}`);
            const detalhesEl = document.getElementById(`field-detalhes-dx-${i}`);
            if (primEl && primEl.value) {
                let rotuloTumor = primEl.value;
                if (window.REDCAP_DICTIONARY && Array.isArray(window.REDCAP_DICTIONARY.tumores)) {
                    const match = window.REDCAP_DICTIONARY.tumores.find(t => String(t.value) === String(primEl.value));
                    if (match) rotuloTumor = match.label;
                } else if (primEl.options && primEl.selectedIndex >= 0) {
                    const txt = primEl.options[primEl.selectedIndex].text;
                    if (txt) rotuloTumor = txt.replace(/^\d+,\s*/, '').trim();
                }

                const idadeDx = (idadeDxEl && idadeDxEl.value !== "") ? parseInt(idadeDxEl.value, 10) : null;
                const diagObj = {
                    tumor: rotuloTumor,
                    idade: !isNaN(idadeDx) ? idadeDx : null
                };
                if (detalhesEl && detalhesEl.value.trim() && (rotuloTumor === "Outros" || rotuloTumor === "Outro" || String(rotuloTumor).toLowerCase().startsWith("outro"))) {
                    diagObj.outro = detalhesEl.value.trim();
                }
                diags.push(diagObj);
            }
        }

        return {
            codA: "A1",
            codB: 0,
            codC: 0,
            parentesco: "Probando (Paciente)",
            sexo: sexo,
            idade: idade,
            anoNasc: anoNasc,
            estadoVital: "Vivo",
            idadeMorte: null,
            diags: diags
        };
    },

    inicializarProbandoPadrao: function() {
        const dadosProbando = this.obterDadosProbandoDoFormulario();
        this.parentes = [dadosProbando];
    },

    sincronizarDadosProbando: function() {
        if (!Array.isArray(this.parentes)) {
            this.parentes = [];
        }

        const dadosProbando = this.obterDadosProbandoDoFormulario();
        const probandoIndex = this.parentes.findIndex(p => (p.codA || "").toUpperCase().trim() === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0);

        if (probandoIndex === -1) {
            this.parentes.unshift(dadosProbando);
        } else {
            this.parentes[probandoIndex] = dadosProbando;
        }

        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    registrarEventosGlobais: function() {
        const inputDataAtendimento = document.getElementById("input-data-atendimento");
        if (inputDataAtendimento) {
            const hoje = new Date();
            const a = hoje.getFullYear();
            const m = String(hoje.getMonth() + 1).padStart(2, "0");
            const d = String(hoje.getDate()).padStart(2, "0");
            inputDataAtendimento.value = `${d}/${m}/${a}`;
            inputDataAtendimento.addEventListener("change", () => {
                this.recalcularTodasIdadesPorData();
            });
            inputDataAtendimento.addEventListener("input", () => {
                if (inputDataAtendimento.value.length === 10) {
                    this.recalcularTodasIdadesPorData();
                }
            });
        }

        // Botão Adicionar Parente com listener direto garantido
        const btnAdd = document.getElementById("btn-add-parente");
        if (btnAdd) {
            btnAdd.onclick = (e) => {
                e.preventDefault();
                this.adicionarParente();
            };
        }

        // Botão Limpar Tabela: Reinicia apenas com o Probando A1
        const btnClear = document.getElementById("btn-clear-table");
        if (btnClear) {
            btnClear.onclick = (e) => {
                e.preventDefault();
                if (confirm("Deseja limpar toda a tabela de parentes e reiniciar apenas com o probando?")) {
                    this.inicializarProbandoPadrao();
                    this.renderizarTabela();
                    this.sincronizarHeredograma();
                }
            };
        }

        const btnExportJson = document.getElementById("btn-export-json");
        if (btnExportJson) {
            btnExportJson.onclick = (e) => {
                e.preventDefault();
                this.exportarJSON();
            };
        }

        const fileInputImport = document.getElementById("input-import-json");
        if (fileInputImport) {
            fileInputImport.addEventListener("change", (e) => this.importarJSON(e));
        }

        const btnAddTumor = document.getElementById("btn-modal-add-tumor");
        if (btnAddTumor) {
            btnAddTumor.onclick = (e) => {
                e.preventDefault();
                const container = document.getElementById("modal-tumores-list");
                if (container) {
                    const rows = container.querySelectorAll(".tumor-entry-row");
                    if (rows.length === 1) {
                        const sel = rows[0].querySelector("select");
                        if (sel && this.isStatusDiagnostico(sel.value)) {
                            rows[0].remove();
                        }
                    }
                }
                this.adicionarLinhaTumorModal();
            };
        }

        const btnSaveDiags = document.getElementById("btn-modal-save-diags");
        if (btnSaveDiags) {
            btnSaveDiags.onclick = (e) => {
                e.preventDefault();
                this.salvarDiagnosticosModal();
            };
        }
    },

    atualizarContadores: function() {
        const countBadge = document.getElementById("count-total-parentes");
        const total = Array.isArray(this.parentes) ? this.parentes.length : 0;
        if (countBadge) {
            countBadge.textContent = total === 1 ? "1 membro" : `${total} membros`;
        }
        const countTab = document.getElementById("count-tab-parentes");
        if (countTab) {
            countTab.textContent = total;
        }
        this.verificarDuplicidades();
    },

    obterDataReferencia: function() {
        const input = document.getElementById("input-data-atendimento");
        if (input && input.value) {
            const val = input.value.trim();
            // Formato brasileiro DD/MM/AAAA
            const mBr = val.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
            if (mBr) {
                const d = parseInt(mBr[1], 10);
                const m = parseInt(mBr[2], 10) - 1;
                const a = parseInt(mBr[3], 10);
                const dt = new Date(a, m, d);
                if (!isNaN(dt.getTime())) return dt;
            }
            // Formato ISO AAAA-MM-DD
            const mIso = val.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
            if (mIso) {
                const a = parseInt(mIso[1], 10);
                const m = parseInt(mIso[2], 10) - 1;
                const d = parseInt(mIso[3], 10);
                const dt = new Date(a, m, d);
                if (!isNaN(dt.getTime())) return dt;
            }
        }
        return new Date();
    },

    sincronizarHeredograma: function() {
        this.atualizarContadores();

        if (!window.HeredogramaEngine || typeof window.HeredogramaEngine.renderizar !== "function") {
            return;
        }

        // Envia apenas parentes com codA válido para o motor SVG de heredogramas
        const parentesValidos = (Array.isArray(this.parentes) ? this.parentes : []).reduce((acc, orig) => {
            if (!orig || !orig.codA || typeof validarCodigoCodA !== "function") return acc;
            const vA = validarCodigoCodA(orig.codA);
            if (!vA.valido) return acc;

            const p = Object.assign({}, orig);
            if (vA.isConjuge) {
                p.isConjuge = true;
                const bVal = (p.codB !== "" && p.codB !== null && p.codB !== undefined) ? parseInt(p.codB, 10) : (vA.codB || 0);
                p.codB = isNaN(bVal) ? 0 : bVal;
                const tronco = vA.parceiro.split('.')[0];
                p.parceiro = p.codB > 0 ? `${tronco}.${p.codB}` : vA.parceiro;
                if (p.codC === "" || p.codC === null || p.codC === undefined) p.codC = 0;
            } else {
                if (p.codB === "" || p.codB === null || p.codB === undefined) p.codB = 0;
                if (p.codC === "" || p.codC === null || p.codC === undefined) p.codC = 0;
            }
            acc.push(p);
            return acc;
        }, []);

        try {
            window.HeredogramaEngine.renderizar(parentesValidos);
            const svgPed = document.getElementById("pedigree-svg-root");
            if (svgPed && document.documentElement.getAttribute("data-theme") === "dark") {
                svgPed.classList.add("dark-mode-svg");
            }
        } catch (err) {
            console.error("Erro ao renderizar heredograma:", err);
        }
    },

    adicionarArvoreNuclear: function() {
        if (!Array.isArray(this.parentes)) {
            this.parentes = [];
        }

        const nuclearPadrao = [
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", estadoVital: "Vivo" },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", estadoVital: "Vivo" },
            { codA: "D1", codB: 0, codC: 0, parentesco: "Avô Paterno", sexo: "M", estadoVital: "Vivo" },
            { codA: "E1", codB: 0, codC: 0, parentesco: "Avó Paterna", sexo: "F", estadoVital: "Vivo" },
            { codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M", estadoVital: "Vivo" },
            { codA: "G1", codB: 0, codC: 0, parentesco: "Avó Materna", sexo: "F", estadoVital: "Vivo" }
        ];

        let adicionados = 0;
        nuclearPadrao.forEach(n => {
            const existe = this.parentes.some(p => {
                const codMatch = (p.codA || "").trim().toUpperCase() === n.codA;
                const parentescoMatch = (p.parentesco || "").trim().toLowerCase() === n.parentesco.toLowerCase();
                return codMatch || parentescoMatch;
            });

            if (!existe) {
                this.parentes.push({
                    codA: n.codA,
                    codB: n.codB,
                    codC: n.codC,
                    parentesco: n.parentesco,
                    sexo: n.sexo,
                    idade: null,
                    anoNasc: null,
                    estadoVital: n.estadoVital,
                    idadeMorte: null,
                    history_code: "1",
                    diags: [{
                        codigo: "SEM_HIST",
                        tumor: "Sem histórico",
                        idade: null,
                        outro: ""
                    }]
                });
                adicionados++;
            }
        });

        if (adicionados > 0) {
            this.renderizarTabela();
            this.sincronizarHeredograma();
            if (window.FormularioClinico && typeof FormularioClinico.mostrarToast === 'function') {
                FormularioClinico.mostrarToast(`✓ ${adicionados} familiar(es) da árvore nuclear adicionados!`);
            }
        } else {
            if (window.FormularioClinico && typeof FormularioClinico.mostrarToast === 'function') {
                FormularioClinico.mostrarToast('Todos os 6 familiares da árvore nuclear já constam na tabela.', 'info', 'agc-icon-info');
            }
        }
    },

    adicionarParente: function() {
        if (!Array.isArray(this.parentes)) {
            this.parentes = [];
        }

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
            history_code: "1",
            diags: [{
                codigo: "SEM_HIST",
                tumor: "Sem histórico",
                idade: null,
                outro: ""
            }]
        };

        this.parentes.push(novo);
        this.renderizarTabela();
        this.sincronizarHeredograma();

        const wrapper = document.querySelector(".table-wrapper");
        if (wrapper) wrapper.scrollTop = wrapper.scrollHeight;

        // Foca automaticamente no campo codA do novo parente adicionado para digitação imediata
        setTimeout(() => {
            const tbody = document.getElementById("tbody-parentes");
            if (tbody) {
                const rows = tbody.querySelectorAll("tr");
                if (rows.length > 0) {
                    const lastRow = rows[rows.length - 1];
                    const firstInput = lastRow.querySelector("input.table-input-code");
                    if (firstInput) firstInput.focus();
                }
            }
        }, 50);
    },

    limparTabela: function() {
        if (confirm("Deseja limpar toda a tabela de parentes e reiniciar apenas com o probando?")) {
            this.inicializarProbandoPadrao();
            this.renderizarTabela();
            this.sincronizarHeredograma();
        }
    },

    renderizarTabela: function() {
        const tbody = document.getElementById("tbody-parentes");
        if (!tbody) return;

        tbody.innerHTML = "";

        // Garante que o Probando (A1.0.0) sempre exista e esteja sincronizado com o formulário
        if (!Array.isArray(this.parentes) || this.parentes.length === 0) {
            this.parentes = [this.obterDadosProbandoDoFormulario()];
        } else {
            let probandoIndex = this.parentes.findIndex(p => (p.codA || "").toUpperCase().trim() === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0);
            if (probandoIndex === -1) {
                this.parentes.unshift(this.obterDadosProbandoDoFormulario());
            } else {
                Object.assign(this.parentes[probandoIndex], this.obterDadosProbandoDoFormulario());
            }
        }

        this.parentes.forEach((p, index) => {
            const tr = document.createElement("tr");
            const isProbando = (p.codA || "").toUpperCase().trim() === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0;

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

            if (isProbando) {
                inCodA.value = "A1";
                inCodA.readOnly = true;
                inCodA.classList.add("is-probando-field", "is-valid");
                inCodA.title = "Probando (Caso Índice) - Código fixo A1 (somente visualização)";
                inCodA.setAttribute("aria-readonly", "true");
                tdCodA.title = inCodA.title;
            } else {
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
                    // Auto-correção visual imediata do formato (ex: ZA2 -> Z1.A2, Z.A2 -> Z1.A2, Z2A1 -> Z2.A1)
                    const vPre = validarCodigoCodA(p.codA);
                    if (vPre.valido) {
                        p.codA = vPre.codigoCanico;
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
                                const parceiroParente = this.parentes.find(item => item.codA === res.parceiro && (parseInt(item.codB, 10) || 0) === (parseInt(p.codB, 10) || 0));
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

                        // Dedução e sugestão de parentesco com base no código e no sexo atual
                        const parentescoSugerido = deduzirParentescoPorCodigo(p.codA, p.codB, p.codC, p.sexo);
                        p.parentesco = parentescoSugerido;
                        if (inParentesco) inParentesco.value = parentescoSugerido || "";
                    }

                    this.verificarDuplicidades();
                    this.sincronizarHeredograma();
                });
            }
            tdCodA.appendChild(inCodA);

            // 2. codB (Input Text apenas para Números >= 0)
            const tdCodB = document.createElement("td");
            tdCodB.className = "col-codb";
            inCodB = document.createElement("input");
            inCodB.type = "text";
            inCodB.maxLength = 3;
            inCodB.className = "table-input-code";
            inCodB.style.width = "36px";
            inCodB.value = (p.codB !== null && p.codB !== undefined && p.codB !== "") ? p.codB : "";
            inCodB.placeholder = "0";

            inCodB.addEventListener("focus", function() { this.select(); });
            inCodB.addEventListener("click", function() { this.select(); });

            if (isProbando) {
                inCodB.value = "0";
                inCodB.readOnly = true;
                inCodB.classList.add("is-probando-field");
                inCodB.title = "Probando - Fixo 0 (somente visualização)";
                inCodB.setAttribute("aria-readonly", "true");
                tdCodB.title = inCodB.title;
            } else {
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
            }
            tdCodB.appendChild(inCodB);

            // 3. codC (Input Text apenas para Números >= 0)
            const tdCodC = document.createElement("td");
            tdCodC.className = "col-codc";
            inCodC = document.createElement("input");
            inCodC.type = "text";
            inCodC.maxLength = 5;
            inCodC.className = "table-input-code";
            inCodC.style.width = "38px";
            inCodC.value = (p.codC !== null && p.codC !== undefined && p.codC !== "") ? p.codC : "";
            inCodC.placeholder = "0";

            inCodC.addEventListener("focus", function() { this.select(); });
            inCodC.addEventListener("click", function() { this.select(); });

            if (isProbando) {
                inCodC.value = "0";
                inCodC.readOnly = true;
                inCodC.classList.add("is-probando-field");
                inCodC.title = "Probando - Fixo 0 (somente visualização)";
                inCodC.setAttribute("aria-readonly", "true");
                tdCodC.title = inCodC.title;
            } else {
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
            }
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

            if (isProbando) {
                selSexo.disabled = true;
                selSexo.classList.add("is-probando-field");
                selSexo.title = "Sexo puxado da Aba 1 (Identificação) - Somente visualização";
                tdSexo.title = selSexo.title;
            } else {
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

                    if (Array.isArray(p.diags) && p.diags.length > 0 && typeof this.normalizarDiagnosticoImportado === "function") {
                        p.diags = p.diags.map(d => this.normalizarDiagnosticoImportado(d, novoSexo));
                    }

                    this.sincronizarHeredograma();
                });
            }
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

            if (isProbando) {
                inParentesco.value = "Probando (Paciente)";
                inParentesco.readOnly = true;
                inParentesco.classList.add("is-probando-field");
                inParentesco.title = "Probando (Caso Índice) - Somente visualização";
                inParentesco.setAttribute("aria-readonly", "true");
                btnArrowParentesco.style.display = "none";
                tdParentesco.title = inParentesco.title;
            } else {
                ParentescoCombobox.attach(wrapParentesco, inParentesco, btnArrowParentesco, index, (idx, label, fechar = true, itemObj = null) => {
                    this.aplicarDeducaoPorParentesco(idx, label, inCodA, inCodB, inCodC, selSexo, itemObj);
                });
            }

            // 6. Idade Atual (Number Input)
            const tdIdade = document.createElement("td");
            tdIdade.className = "col-idade";
            tdIdade.style.textAlign = "center";
            const inIdade = document.createElement("input");
            inIdade.type = "number";
            inIdade.min = "0";
            inIdade.max = "120";
            inIdade.className = "table-input-number";
            inIdade.style.width = "46px";
            inIdade.style.padding = "5px 2px";
            inIdade.style.textAlign = "center";
            inIdade.value = (p.idade !== null && p.idade !== undefined) ? p.idade : "";
            inIdade.placeholder = "Idade";

            if (isProbando) {
                inIdade.readOnly = true;
                inIdade.classList.add("is-probando-field");
                inIdade.title = "Idade puxada da Aba 1 (Identificação) - Somente visualização";
                inIdade.setAttribute("aria-readonly", "true");
                tdIdade.title = inIdade.title;
            } else {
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
            }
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
            inAno.value = (p.anoNasc !== null && p.anoNasc !== undefined) ? p.anoNasc : "";
            inAno.placeholder = "Ano";

            if (isProbando) {
                inAno.readOnly = true;
                inAno.classList.add("is-probando-field");
                inAno.title = "Ano de Nascimento puxado da Aba 1 (Identificação) - Somente visualização";
                inAno.setAttribute("aria-readonly", "true");
                tdAno.title = inAno.title;
            } else {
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
            }
            tdAno.appendChild(inAno);

            // 8. Estado Vital (Select: Vivo / Falecido)
            const tdVital = document.createElement("td");
            tdVital.className = "col-vital";
            const selVital = document.createElement("select");
            selVital.className = "table-select";
            selVital.style.minWidth = "82px";
            selVital.style.padding = "5px 2px";

            if (isProbando) {
                selVital.innerHTML = `<option value="Vivo" selected>Vivo</option>`;
                selVital.disabled = true;
                selVital.classList.add("is-probando-field");
                selVital.title = "Probando em atendimento clínico (Vivo) - Somente visualização";
                tdVital.title = selVital.title;
            } else {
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
            }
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
            inMorte.style.width = "46px";
            inMorte.style.padding = "5px 2px";
            inMorte.style.textAlign = "center";
            inMorte.value = (p.idadeMorte !== null && p.idadeMorte !== undefined) ? p.idadeMorte : "";
            inMorte.placeholder = "Idade";
            inMorte.title = "Idade de Falecimento (se falecido)";

            const isFalecidoInicial = !isProbando && p.estadoVital === "Falecido";
            inMorte.disabled = !isFalecidoInicial;
            inMorte.tabIndex = isFalecidoInicial ? 0 : -1;
            inMorte.style.visibility = isFalecidoInicial ? "visible" : "hidden";

            if (isProbando) {
                inMorte.value = "";
                inMorte.readOnly = true;
                inMorte.disabled = true;
                inMorte.classList.add("is-probando-field");
                inMorte.title = "Não aplicável ao Probando - Somente visualização";
                inMorte.setAttribute("aria-readonly", "true");
                tdMorte.title = inMorte.title;
            } else {
                inMorte.addEventListener("input", (e) => {
                    p.idadeMorte = e.target.value === "" ? null : parseInt(e.target.value, 10);
                    this.sincronizarHeredograma();
                });
            }
            tdMorte.appendChild(inMorte);

            // 10. Diagnósticos com idade
            const tdDiags = document.createElement("td");
            tdDiags.className = "col-diags";
            const btnDiags = document.createElement("button");
            btnDiags.type = "button";

            if (isProbando) {
                btnDiags.className = `btn-diags-trigger is-probando-diags ${(p.diags && p.diags.length > 0) ? 'has-diags' : ''}`;
                btnDiags.title = "Diagnósticos do Probando gerenciados na Aba 3 (História Pessoal). Clique para editar.";
                tdDiags.title = btnDiags.title;

                if (p.diags && p.diags.length > 0) {
                    const resumo = p.diags.map(d => {
                        const tumorLabel = (this.isDiagnosticoOutro(d.tumor) && d.outro)
                            ? `Outros: ${d.outro}`
                            : d.tumor;
                        const idadeStr = (d.idade !== null && d.idade !== undefined && d.idade !== "") ? ` (${d.idade}a)` : "";
                        return `${escapeHTML(tumorLabel)}${idadeStr}`;
                    }).join(', ');
                    const icExt = window.AgcIcons ? ' ' + window.AgcIcons.svg('external-link', 11) : '';
                    btnDiags.innerHTML = `<span class="diag-bullet"></span><span class="diag-text">${resumo}</span> <span class="badge-link-aba3">Editar na Aba 3${icExt}</span>`;
                } else {
                    const icExt = window.AgcIcons ? ' ' + window.AgcIcons.svg('external-link', 11) : '';
                    btnDiags.innerHTML = `<span class="diag-text" style="color:var(--text-muted); font-size:12px;">Sem neoplasias relatadas</span> <span class="badge-link-aba3" style="font-size:11px; margin-left:4px; opacity:0.85;">+ Aba 3${icExt}</span>`;
                }

                btnDiags.addEventListener("click", () => {
                    if (window.FormularioClinico && typeof window.FormularioClinico.trocarAba === "function") {
                        window.FormularioClinico.trocarAba("tab-historia-pessoal");
                        const container = document.getElementById("container-tumores-probando") || document.getElementById("field-primario-1");
                        if (container) {
                            container.scrollIntoView({ behavior: "smooth", block: "center" });
                        }
                    }
                });
            } else {
                const diags = Array.isArray(p.diags) ? p.diags : [];
                const cancerDiags = diags.filter(d => {
                    const cod = d.codigo || d.code || "";
                    return !this.isHistoricoDesconhecido(d.tumor) && !this.isHistoricoDesconhecido(cod) && !this.isSemHistorico(d.tumor) && !this.isSemHistorico(cod);
                });
                const isDesc = diags.some(d => this.isHistoricoDesconhecido(d.tumor) || this.isHistoricoDesconhecido(d.codigo || d.code)) || (cancerDiags.length === 0 && String(p.history_code) === '0');
                const isSem = diags.some(d => this.isSemHistorico(d.tumor) || this.isSemHistorico(d.codigo || d.code)) || (cancerDiags.length === 0 && String(p.history_code) === '1');

                if (cancerDiags.length > 0) {
                    const resumo = cancerDiags.map(d => {
                        const txtOutro = (d.outro || d.outroTexto || "").trim();
                        const tumorLabel = (this.isDiagnosticoOutro(d.tumor) && txtOutro)
                            ? `Outros: ${txtOutro}`
                            : d.tumor;
                        const idadeStr = (d.idade !== null && d.idade !== undefined && d.idade !== "") ? ` (${d.idade}a)` : "";
                        return `${tumorLabel}${idadeStr}`;
                    }).join(', ');
                    btnDiags.className = "btn-diags-trigger has-diags";
                    btnDiags.innerHTML = `<span class="diag-bullet"></span><span class="diag-text">${escapeHTML(resumo)}</span>`;
                } else if (isDesc) {
                    btnDiags.className = "btn-diags-trigger is-diag-unknown";
                    btnDiags.innerHTML = `<span class="diag-bullet"></span><span class="diag-text">Histórico desconhecido</span>`;
                } else if (isSem) {
                    btnDiags.className = "btn-diags-trigger is-diag-none";
                    btnDiags.innerHTML = `<span class="diag-bullet"></span><span class="diag-text">Sem histórico</span>`;
                } else {
                    btnDiags.className = "btn-diags-trigger";
                    btnDiags.innerHTML = `<span style="opacity:0.6;">+ Adicionar</span>`;
                }
                btnDiags.addEventListener("click", () => this.abrirModalDiagnosticos(index));
            }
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

    isStatusDiagnostico: function(val) {
        return this.isHistoricoDesconhecido(val) || this.isSemHistorico(val);
    },

    isHistoricoDesconhecido: function(val) {
        if (!val) return false;
        const s = String(val).trim().toLowerCase();
        return s === "hist_desc" || s === "0_desc" || s === "histórico desconhecido" || s === "historico desconhecido" || s === "don't know" || s === "dont know" || s === "desconhecido";
    },

    isSemHistorico: function(val) {
        if (!val) return false;
        const s = String(val).trim().toLowerCase();
        return s === "sem_hist" || s === "1_none" || s === "sem histórico" || s === "sem historico" || s === "none listed" || s === "sem neoplasias relatadas";
    },

    isDiagnosticoOutro: function(val) {
        if (!val) return false;
        const raw = String(val).trim();
        if (raw === "10" || raw === "39") return true;
        const s = raw.replace(/^\d+,\s*/, "").toLowerCase().trim();
        return s === "outros" || s === "outro" || s === "outro câncer" || s === "outro cancer" ||
               s.startsWith("outro ") || s.startsWith("outros ") ||
               s.startsWith("outro:") || s.startsWith("outros:") ||
               s.startsWith("outro (") || s.startsWith("outros (");
    },

    abrirModalDiagnosticos: function(index) {
        const p = this.parentes[index];
        if (p && (p.codA || "").toUpperCase().trim() === "A1" && (parseInt(p.codB, 10) || 0) === 0 && (parseInt(p.codC, 10) || 0) === 0) {
            if (window.FormularioClinico && typeof window.FormularioClinico.trocarAba === "function") {
                window.FormularioClinico.trocarAba("tab-historia-pessoal");
                const container = document.getElementById("container-tumores-probando") || document.getElementById("field-primario-1");
                if (container) {
                    container.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            }
            return;
        }

        this.parenteEditandoIndex = index;
        const modal = document.getElementById("modal-diagnosticos");
        const modalTitle = document.getElementById("modal-diagnosticos-title") || document.getElementById("modal-diagnosticos-titulo");
        const modalDesc = document.getElementById("modal-diagnosticos-desc");

        const sexoParente = (p.sexo || "").toUpperCase().trim();
        const sexoRotulo = sexoParente === "F" ? "Feminino" : (sexoParente === "M" ? "Masculino" : "Sexo Indeterminado");

        if (modalTitle) {
            const rotulo = p.parentesco || p.codA || "Familiar";
            modalTitle.textContent = `Diagnósticos Oncológicos • ${rotulo} (${sexoRotulo})`;
        }

        if (modalDesc) {
            if (sexoParente === "F") {
                modalDesc.textContent = "Catálogo oficial do REDCap para familiares do sexo feminino:";
            } else if (sexoParente === "M") {
                modalDesc.textContent = "Catálogo oficial do REDCap para familiares do sexo masculino:";
            } else {
                modalDesc.textContent = "Catálogo oficial do REDCap para familiares (defina o sexo na tabela para filtrar especificamente):";
            }
        }

        const listContainer = document.getElementById("modal-tumores-list");
        if (listContainer) {
            listContainer.innerHTML = "";
            const diags = p.diags || [];
            if (diags.length === 0) {
                if (String(p.history_code) === '0') {
                    this.adicionarLinhaTumorModal("Histórico desconhecido", "", "", "HIST_DESC");
                } else if (String(p.history_code) === '1') {
                    this.adicionarLinhaTumorModal("Sem histórico", "", "", "SEM_HIST");
                } else {
                    this.adicionarLinhaTumorModal("Sem histórico", "", "", "SEM_HIST");
                }
            } else {
                diags.forEach(d => this.adicionarLinhaTumorModal(d.tumor, d.idade, d.outro || d.outroTexto || "", d.codigo || d.code || ""));
            }
        }

        if (modal) modal.classList.add("active");
    },

    adicionarLinhaTumorModal: function(tumorPadrao = "Câncer de Mama", idadePadrao = "", outroPadrao = "", codigoPadrao = "") {
        const container = document.getElementById("modal-tumores-list");
        if (!container) return;

        const parenteAtual = (this.parenteEditandoIndex !== null && this.parentes[this.parenteEditandoIndex])
            ? this.parentes[this.parenteEditandoIndex]
            : null;
        const sexoParente = parenteAtual ? parenteAtual.sexo : "";
        const listaOpcoes = this.obterListaTumoresParente(sexoParente);

        let tumorSel = tumorPadrao;
        let textoOutro = outroPadrao || "";
        if (!textoOutro && typeof tumorPadrao === "string") {
            const m1 = tumorPadrao.match(/^outros?:\s*(.+)$/i);
            const m2 = tumorPadrao.match(/^outros?\s*\((.+)\)$/i);
            const m3 = tumorPadrao.match(/^outro câncer:\s*(.+)$/i);
            const m4 = tumorPadrao.match(/^outro cancer:\s*(.+)$/i);
            if (m1) {
                tumorSel = "Outro câncer";
                textoOutro = m1[1].trim();
            } else if (m2) {
                tumorSel = "Outro câncer";
                textoOutro = m2[1].trim();
            } else if (m3) {
                tumorSel = "Outro câncer";
                textoOutro = m3[1].trim();
            } else if (m4) {
                tumorSel = "Outro câncer";
                textoOutro = m4[1].trim();
            }
        }

        const row = document.createElement("div");
        row.className = "tumor-entry-row";

        const mainInputs = document.createElement("div");
        mainInputs.className = "tumor-entry-main-inputs";

        const sel = document.createElement("select");
        sel.className = "table-select";

        let encontrouMatch = false;
        const normalizarStr = s => (s || "").replace(/^\d+,\s*/, "").trim().toLowerCase();

        listaOpcoes.forEach(item => {
            const opt = document.createElement("option");
            opt.value = item.label;
            opt.dataset.code = item.code;
            opt.textContent = item.isStatus ? item.label : `${item.code}, ${item.label}`;

            const matchPorCodigo = codigoPadrao && String(codigoPadrao) === String(item.code);
            const matchPorTexto = normalizarStr(item.label) === normalizarStr(tumorSel);
            const matchPorOutro = this.isDiagnosticoOutro(item.label) && this.isDiagnosticoOutro(tumorSel);
            const matchPorEn = item.en && normalizarStr(item.en) === normalizarStr(tumorSel);
            const matchPorStatus = (this.isHistoricoDesconhecido(item.code) && (this.isHistoricoDesconhecido(tumorSel) || this.isHistoricoDesconhecido(codigoPadrao))) ||
                                   (this.isSemHistorico(item.code) && (this.isSemHistorico(tumorSel) || this.isSemHistorico(codigoPadrao)));

            if (!encontrouMatch && (matchPorCodigo || matchPorTexto || matchPorOutro || matchPorEn || matchPorStatus)) {
                opt.selected = true;
                encontrouMatch = true;
            }
            sel.appendChild(opt);
        });

        // Caso tumorSel não estivesse na lista (ex: diagnóstico antigo ou customizado)
        if (!encontrouMatch && tumorSel && !this.isDiagnosticoOutro(tumorSel) && !this.isStatusDiagnostico(tumorSel)) {
            const optCustom = document.createElement("option");
            optCustom.value = tumorSel;
            optCustom.textContent = tumorSel;
            optCustom.selected = true;
            sel.appendChild(optCustom);
        }

        const inIdade = document.createElement("input");
        inIdade.type = "number";
        inIdade.className = "table-input-number";
        inIdade.placeholder = "Idade ao Dx";
        inIdade.style.width = "105px";
        inIdade.style.textAlign = "center";
        inIdade.min = "0";
        inIdade.max = "120";
        inIdade.value = (idadePadrao !== null && idadePadrao !== undefined && !this.isStatusDiagnostico(tumorSel)) ? idadePadrao : "";

        const btnRem = document.createElement("button");
        btnRem.type = "button";
        btnRem.className = "btn btn-danger btn-sm";
        btnRem.title = "Remover este diagnóstico";
        btnRem.textContent = "✕";
        btnRem.addEventListener("click", () => row.remove());

        mainInputs.appendChild(sel);
        if (window.SearchableSelect && typeof window.SearchableSelect.enhance === "function") {
            window.SearchableSelect.enhance(sel);
        }
        mainInputs.appendChild(inIdade);
        mainInputs.appendChild(btnRem);

        // Container e Campo de especificação "Outros"
        const outroWrap = document.createElement("div");
        outroWrap.className = "tumor-entry-outro-wrap";

        const inOutro = document.createElement("input");
        inOutro.type = "text";
        inOutro.className = "table-input-outro";
        inOutro.placeholder = "Qual diagnóstico? Especifique o tumor/lesão do familiar...";
        inOutro.value = textoOutro;

        outroWrap.appendChild(inOutro);

        const atualizarVisibilidadeCampos = (animarFoco = false) => {
            const isStatus = this.isStatusDiagnostico(sel.value);
            const isOutro = this.isDiagnosticoOutro(sel.value);

            if (isStatus) {
                inIdade.style.display = "none";
                inIdade.value = "";
                outroWrap.style.display = "none";
            } else {
                inIdade.style.display = "";
                if (isOutro) {
                    outroWrap.style.display = "block";
                    if (animarFoco) {
                        setTimeout(() => inOutro.focus(), 60);
                    }
                } else {
                    outroWrap.style.display = "none";
                }
            }
        };

        sel.addEventListener("change", () => atualizarVisibilidadeCampos(true));

        row.appendChild(mainInputs);
        row.appendChild(outroWrap);
        container.appendChild(row);

        atualizarVisibilidadeCampos(false);
    },

    fecharModalDiagnosticos: function() {
        const modal = document.getElementById("modal-diagnosticos");
        if (modal) modal.classList.remove("active");
        this.parenteEditandoIndex = null;
    },

    /**
     * Catálogo oficial REDCap de apresentações oncológicas para familiares do sexo feminino
     */
    LISTA_TUMORES_REDCAP_FEMININO: [
        { code: "HIST_DESC", label: "Histórico desconhecido", en: "Don't know", isStatus: true, historyCode: "0" },
        { code: "SEM_HIST",  label: "Sem histórico",           en: "None listed", isStatus: true, historyCode: "1" },
        { code: "0", label: "Câncer de Endométrio", en: "Endometrial cancer" },
        { code: "1", label: "Câncer de Pulmão", en: "Lung cancer" },
        { code: "2", label: "Melanoma", en: "Melanoma" },
        { code: "4", label: "Câncer de Rim", en: "Kidney cancer" },
        { code: "5", label: "Câncer de Mama", en: "Breast cancer" },
        { code: "6", label: "Câncer de Ovário", en: "Ovarian cancer" },
        { code: "7", label: "Câncer de Cólon", en: "Colon cancer" },
        { code: "8", label: "Câncer de Pâncreas", en: "Pancreatic cancer" },
        { code: "9", label: "Linfoma ou Leucemia", en: "Lymphoma or leukemia" },
        { code: "10", label: "Outro câncer", en: "Other cancer" },
        { code: "11", label: "Diagnóstico de Síndrome de Cowden", en: "Cowden Syndrome Diagnosis" },
        { code: "12", label: "Diagnóstico de Síndrome de Bannayan-Riley-Ruvalcaba", en: "Bannayan-Riley-Ruvalcaba Syndrome Diagnosis" },
        { code: "13", label: "Câncer Epitelial de Peritônio/Tuba Uterina Confirmado", en: "Epithelial Peritoneal/Fallopian Tube Cancer Confirmed" },
        { code: "14", label: "Osteossarcoma", en: "Osteosarcoma" },
        { code: "15", label: "Sarcoma de Partes Moles", en: "Soft Tissue Sarcoma" },
        { code: "16", label: "Tumor de SNC (Sistema Nervoso Central)", en: "CNS Tumor" },
        { code: "17", label: "Carcinoma Adrenocortical", en: "Adrenocortical Carcinoma" },
        { code: "18", label: "Câncer Gástrico", en: "Gastric Cancer" },
        { code: "19", label: "Diagnóstico de Síndrome de Polipose Juvenil", en: "Juvenile Polyposis Syndrome Diagnosis" },
        { code: "20", label: "Diagnóstico de Síndrome de Peutz-Jeghers", en: "Peutz-Jeghers Syndrome Diagnosis" },
        { code: "21", label: "Diagnóstico de Síndrome de von Hippel-Lindau (VHL)", en: "VHL Syndrome Diagnosis" },
        { code: "22", label: "Câncer de Intestino Delgado", en: "Small Bowel Cancer" },
        { code: "23", label: "Carcinoma Urotelial", en: "Urothelial Carcinoma" },
        { code: "24", label: "Carcinoma / Adenoma Sebáceo", en: "Sebaceous Carcinoma/Adenoma" },
        { code: "25", label: "Câncer de Vias Biliares", en: "Biliary Tract Cancer" },
        { code: "26", label: "Queratoacantoma", en: "Keratocanthoma" }
    ],

    /**
     * Catálogo oficial REDCap de apresentações oncológicas para familiares do sexo masculino
     */
    LISTA_TUMORES_REDCAP_MASCULINO: [
        { code: "HIST_DESC", label: "Histórico desconhecido", en: "Don't know", isStatus: true, historyCode: "0" },
        { code: "SEM_HIST",  label: "Sem histórico",           en: "None listed", isStatus: true, historyCode: "1" },
        { code: "1", label: "Câncer de Pulmão", en: "Lung cancer" },
        { code: "2", label: "Melanoma", en: "Melanoma" },
        { code: "4", label: "Câncer de Rim", en: "Kidney cancer" },
        { code: "5", label: "Câncer de Mama", en: "Breast cancer" },
        { code: "6", label: "Câncer de Próstata", en: "Prostate cancer" },
        { code: "7", label: "Câncer de Cólon", en: "Colon cancer" },
        { code: "8", label: "Câncer de Pâncreas", en: "Pancreatic cancer" },
        { code: "9", label: "Linfoma ou Leucemia", en: "Lymphoma or leukemia" },
        { code: "10", label: "Outro câncer", en: "Other cancer" },
        { code: "11", label: "Diagnóstico de Síndrome de Cowden", en: "Cowden Syndrome Diagnosis" },
        { code: "12", label: "Diagnóstico de Síndrome de Bannayan-Riley-Ruvalcaba", en: "Bannayan-Riley-Ruvalcaba Syndrome Diagnosis" },
        { code: "13", label: "Câncer Epitelial de Peritônio/Tuba Uterina Confirmado", en: "Epithelial Peritoneal/Fallopian Tube Cancer Confirmed" },
        { code: "14", label: "Osteossarcoma", en: "Osteosarcoma" },
        { code: "15", label: "Sarcoma de Partes Moles", en: "Soft Tissue Sarcoma" },
        { code: "16", label: "Tumor de SNC (Sistema Nervoso Central)", en: "CNS Tumor" },
        { code: "17", label: "Carcinoma Adrenocortical", en: "Adrenocortical Carcinoma" },
        { code: "18", label: "Câncer Gástrico", en: "Gastric Cancer" },
        { code: "19", label: "Diagnóstico de Síndrome de Polipose Juvenil", en: "Juvenile Polyposis Syndrome Diagnosis" },
        { code: "20", label: "Diagnóstico de Síndrome de Peutz-Jeghers", en: "Peutz-Jeghers Syndrome Diagnosis" },
        { code: "21", label: "Diagnóstico de Síndrome de von Hippel-Lindau (VHL)", en: "VHL Syndrome Diagnosis" },
        { code: "22", label: "Câncer de Intestino Delgado", en: "Small Bowel Cancer" },
        { code: "23", label: "Carcinoma Urotelial", en: "Urothelial Carcinoma" },
        { code: "24", label: "Carcinoma / Adenoma Sebáceo", en: "Sebaceous Carcinoma/Adenoma" },
        { code: "25", label: "Câncer de Vias Biliares", en: "Biliary Tract Cancer" },
        { code: "26", label: "Queratoacantoma", en: "Keratocanthoma" }
    ],

    salvarDiagnosticosModal: function() {
        if (this.parenteEditandoIndex === null) return;
        const p = this.parentes[this.parenteEditandoIndex];
        const container = document.getElementById("modal-tumores-list");
        const rows = container.querySelectorAll(".tumor-entry-row");

        const cancerDiags = [];
        let statusDiag = null;

        rows.forEach(r => {
            const sel = r.querySelector("select");
            const inIdade = r.querySelector(".table-input-number, input[type='number']");
            const inOutro = r.querySelector(".table-input-outro");
            if (sel && sel.value) {
                const optSel = sel.selectedOptions && sel.selectedOptions[0];
                const codigo = optSel ? (optSel.dataset.code || "") : "";

                if (this.isHistoricoDesconhecido(sel.value) || this.isHistoricoDesconhecido(codigo)) {
                    statusDiag = {
                        codigo: "HIST_DESC",
                        tumor: "Histórico desconhecido",
                        idade: null,
                        outro: ""
                    };
                } else if (this.isSemHistorico(sel.value) || this.isSemHistorico(codigo)) {
                    statusDiag = {
                        codigo: "SEM_HIST",
                        tumor: "Sem histórico",
                        idade: null,
                        outro: ""
                    };
                } else {
                    const diag = {
                        codigo: codigo,
                        tumor: sel.value,
                        idade: (inIdade && inIdade.value !== "") ? parseInt(inIdade.value, 10) : null
                    };
                    if (this.isDiagnosticoOutro(sel.value)) {
                        diag.outro = inOutro && inOutro.value ? inOutro.value.trim() : "";
                    }
                    cancerDiags.push(diag);
                }
            }
        });

        // Se houver diagnósticos oncológicos reais, eles têm prioridade
        if (cancerDiags.length > 0) {
            p.diags = cancerDiags;
            p.history_code = '2';
        } else if (statusDiag) {
            p.diags = [statusDiag];
            p.history_code = statusDiag.codigo === 'HIST_DESC' ? '0' : '1';
        } else {
            p.diags = [];
            p.history_code = '1';
        }

        this.fecharModalDiagnosticos();
        this.renderizarTabela();
        this.sincronizarHeredograma();
    },

    exportarJSON: function() {
        const payload = {
            versao: "1.2",
            criadoEm: new Date().toISOString(),
            dataAtendimento: document.getElementById("input-data-atendimento") ? document.getElementById("input-data-atendimento").value : new Date().toISOString().slice(0, 10),
            fonte: "AGC Analytics — Formulário de Atendimento Clínico (FMRP-USP)",
            parentes: this.parentes
        };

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

    normalizarDiagnosticoImportado: function(diag, sexo = "") {
        const s = (sexo || "").toUpperCase().trim();
        if (!diag) {
            return { codigo: "SEM_HIST", tumor: "Sem histórico", idade: null, outro: "" };
        }

        let rawTumor = String(diag.tumor || diag.nome || diag.label || "").trim();
        let rawCode = String(diag.codigo !== undefined && diag.codigo !== null ? diag.codigo : (diag.code !== undefined && diag.code !== null ? diag.code : "")).trim();
        let rawOutro = String(diag.outro || diag.outroTexto || "").trim();
        const idadeVal = (diag.idade !== null && diag.idade !== undefined && diag.idade !== "" && !isNaN(Number(diag.idade)))
            ? parseInt(diag.idade, 10)
            : null;

        if (this.isHistoricoDesconhecido(rawTumor) || this.isHistoricoDesconhecido(rawCode)) {
            return { codigo: "HIST_DESC", tumor: "Histórico desconhecido", idade: null, outro: "" };
        }
        if ((!rawTumor && !rawCode) || this.isSemHistorico(rawTumor) || this.isSemHistorico(rawCode)) {
            return { codigo: "SEM_HIST", tumor: "Sem histórico", idade: null, outro: "" };
        }

        // Extrai especificação embutida em "Outro: X" ou "Outro (X)"
        if (!rawOutro && rawTumor) {
            const mOutro = rawTumor.match(/^(?:outros?(?:\s+c[aâ]ncer)?)\s*(?::\s*|\((.+)\)$)(.*)$/i);
            if (mOutro) {
                rawOutro = (mOutro[1] || mOutro[2] || "").trim().replace(/\)$/, "").trim();
                rawTumor = "Outro câncer";
            }
        }

        const normStr = (str) => String(str || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/^\d+,\s*/, "")
            .trim();

        const normTumor = normStr(rawTumor);

        // Correção defensiva de código legado incorreto de Próstata (code "0" em homens -> "6")
        if (s === "M" && rawCode === "0" && normTumor.includes("prostat")) {
            rawCode = "6";
        }

        const listaOpcoes = this.obterListaTumoresParente(s);

        // 1. Se for explicitamente "Outro" / "Outro câncer"
        if (this.isDiagnosticoOutro(rawTumor) && (normTumor === "outro" || normTumor === "outros" || normTumor === "outro cancer")) {
            return {
                codigo: "10",
                tumor: "Outro câncer",
                idade: idadeVal,
                outro: rawOutro
            };
        }

        // 2. Match exato por texto/inglês no catálogo oficial do sexo
        let matchOficial = listaOpcoes.find(item => !item.isStatus && item.code !== "10" && (
            normStr(item.label) === normTumor ||
            (item.en && normStr(item.en) === normTumor)
        ));

        // 3. Match por código REDCap já informado (exceto 10, tratado abaixo, e respeitando sexo)
        if (!matchOficial && rawCode && /^\d+$/.test(rawCode) && rawCode !== "10") {
            const candPorCodigo = listaOpcoes.find(item => !item.isStatus && item.code === rawCode);
            if (candPorCodigo) {
                // Evita conflito se o texto contradiz o código (ex: próstata com código 0)
                if (!(s === "M" && rawCode === "0") && !(s === "F" && normTumor.includes("prostat"))) {
                    matchOficial = candPorCodigo;
                }
            }
        }

        // 4. Match por sinônimos clínicos e subtipos (compatível com saídas da IA)
        if (!matchOficial) {
            let codSinonimo = "";
            if (normTumor.includes("cowden")) codSinonimo = "11";
            else if (normTumor.includes("bannayan")) codSinonimo = "12";
            else if (normTumor.includes("polipose juvenil")) codSinonimo = "19";
            else if (normTumor.includes("peutz")) codSinonimo = "20";
            else if (normTumor.includes("hippel") || /\bvhl\b/.test(normTumor)) codSinonimo = "21";
            else if (normTumor.includes("periton") || /\btuba\b/.test(normTumor) || normTumor.includes("trompa")) codSinonimo = "13";
            else if (normTumor.includes("osteossarcoma") || normTumor === "osteo") codSinonimo = "14";
            else if (normTumor.includes("sarcoma")) codSinonimo = "15";
            else if (/\bsnc\b/.test(normTumor) || normTumor.includes("sistema nervoso") || normTumor.includes("cerebr") || normTumor.includes("glioblast") || normTumor.includes("astrocit") || normTumor.includes("meduloblast") || normTumor.includes("plexo coroide")) codSinonimo = "16";
            else if ((normTumor.includes("adrenocortical") || normTumor.includes("suprarrenal") || normTumor.includes("adrenal")) && !normTumor.includes("feocromocitoma")) codSinonimo = "17";
            else if (normTumor.includes("gastric") || normTumor.includes("estomago")) codSinonimo = "18";
            else if (normTumor.includes("intestino delgado") || normTumor.includes("int. delgado") || normTumor.includes("duodeno") || normTumor.includes("jejuno") || /\bileo\b/.test(normTumor)) codSinonimo = "22";
            else if (normTumor.includes("urotelial") || normTumor.includes("bexiga") || normTumor.includes("ureter") || normTumor.includes("pelve renal")) codSinonimo = "23";
            else if (normTumor.includes("sebaceo")) codSinonimo = "24";
            else if (normTumor.includes("vias biliares") || normTumor.includes("colangiocarcinoma") || normTumor.includes("vesicula biliar")) codSinonimo = "25";
            else if (normTumor.includes("queratoacantoma") || normTumor.includes("ceratoacantoma")) codSinonimo = "26";
            else if (normTumor.includes("mama")) codSinonimo = "5";
            else if (normTumor.includes("ovario")) codSinonimo = (s === "M") ? "10" : "6";
            else if (normTumor.includes("prostat")) codSinonimo = (s === "F") ? "10" : "6";
            else if (normTumor.includes("colon") || /\breto\b/.test(normTumor) || normTumor.includes("retossigmoide") || normTumor.includes("colorretal") || normTumor.includes("intestino") || /\bceco\b/.test(normTumor) || normTumor.includes("sigmoide")) codSinonimo = "7";
            else if (normTumor.includes("pancrea")) codSinonimo = "8";
            else if (normTumor.includes("linfoma") || normTumor.includes("leucemia")) codSinonimo = "9";
            else if (normTumor.includes("pulmao") || normTumor.includes("pulmonar")) codSinonimo = "1";
            else if (normTumor.includes("melanoma") && !normTumor.includes("nao melanoma") && !normTumor.includes("nao-melanoma") && !normTumor.includes("n-mel")) codSinonimo = "2";
            else if (/\brim\b/.test(normTumor) || normTumor.includes("renal")) codSinonimo = "4";
            else if ((normTumor.includes("endometrio") || (/\butero\b/.test(normTumor) && !normTumor.includes("colo"))) && s !== "M") codSinonimo = "0";

            if (codSinonimo && codSinonimo !== "10") {
                if (codSinonimo === "6" && s !== "M" && s !== "F") {
                    matchOficial = listaOpcoes.find(item => item.code === "6" && (normTumor.includes("prostat") ? item.label.includes("Próstata") : item.label.includes("Ovário")));
                } else {
                    matchOficial = listaOpcoes.find(item => !item.isStatus && item.code === codSinonimo);
                }
            }
        }

        if (matchOficial) {
            return {
                codigo: matchOficial.code,
                tumor: matchOficial.label,
                idade: idadeVal
            };
        }

        // 5. Fallback REDCap oficial: qualquer neoplasia fora dos 25 códigos vira "Outro câncer" (10) + especificação
        return {
            codigo: "10",
            tumor: "Outro câncer",
            idade: idadeVal,
            outro: rawOutro || rawTumor
        };
    },

    normalizarListaParentesImportados: function(listaBruta) {
        const avisosSexoI = [];
        const mapeadosParaOutro = [];
        const outrosParentes = [];

        (Array.isArray(listaBruta) ? listaBruta : []).forEach(orig => {
            if (!orig || typeof orig !== "object") return;
            const codA = String(orig.codA || "").toUpperCase().trim();
            const codB = (orig.codB !== undefined && orig.codB !== null && orig.codB !== "") ? parseInt(orig.codB, 10) : 0;
            const strC = (orig.codC !== undefined && orig.codC !== null) ? String(orig.codC).trim() : "0";
            const codC = strC.includes(".") ? strC : (parseInt(strC, 10) || 0);

            // Ignora o Probando vindo do JSON (será substituído pelos dados reais das Abas 1 e 3)
            if (codA === "A1" && codB === 0 && (codC === 0 || codC === "0")) {
                return;
            }

            let sexo = String(orig.sexo || "I").toUpperCase().trim();
            if (!["M", "F", "I"].includes(sexo)) sexo = "I";

            // Limpa sufixos numéricos redundantes nos rótulos (ex: "Tia Paterna 1" -> "Tia Paterna")
            let parentesco = String(orig.parentesco || "").trim();
            const semNumero = parentesco.replace(/\s+\d+$/, "").trim();
            if (semNumero !== parentesco && typeof DICIONARIO_PARENTESCOS !== "undefined") {
                const matchBase = DICIONARIO_PARENTESCOS.find(d => normalizarTextoParentesco(d.label) === normalizarTextoParentesco(semNumero));
                if (matchBase) parentesco = matchBase.label;
            }
            if (!parentesco && codA && typeof deduzirParentescoPorCodigo === "function") {
                parentesco = deduzirParentescoPorCodigo(codA, codB, codC, sexo) || "";
            }

            const estadoVital = (orig.estadoVital === "Falecido") ? "Falecido" : "Vivo";
            const idade = (orig.idade !== null && orig.idade !== undefined && orig.idade !== "" && !isNaN(Number(orig.idade))) ? parseInt(orig.idade, 10) : null;
            const anoNasc = (orig.anoNasc !== null && orig.anoNasc !== undefined && orig.anoNasc !== "" && !isNaN(Number(orig.anoNasc))) ? parseInt(orig.anoNasc, 10) : null;
            const idadeMorte = (estadoVital === "Falecido" && orig.idadeMorte !== null && orig.idadeMorte !== undefined && orig.idadeMorte !== "" && !isNaN(Number(orig.idadeMorte)))
                ? parseInt(orig.idadeMorte, 10)
                : null;

            // Normaliza diagnósticos com dupla blindagem REDCap
            const diagsBrutos = Array.isArray(orig.diags) ? orig.diags : [];
            const diagsNorm = diagsBrutos.map(d => {
                const norm = this.normalizarDiagnosticoImportado(d, sexo);
                if (norm.codigo === "10" && norm.outro && !this.isDiagnosticoOutro(d && d.tumor)) {
                    mapeadosParaOutro.push(`${parentesco || codA}: ${norm.outro}`);
                }
                return norm;
            });

            const cancerDiags = diagsNorm.filter(d => !this.isStatusDiagnostico(d.codigo) && !this.isStatusDiagnostico(d.tumor));
            let diagsFinais = [];
            let historyCode = "1";

            if (cancerDiags.length > 0) {
                diagsFinais = cancerDiags;
                historyCode = "2";
            } else if (diagsNorm.some(d => d.codigo === "HIST_DESC")) {
                diagsFinais = [{ codigo: "HIST_DESC", tumor: "Histórico desconhecido", idade: null, outro: "" }];
                historyCode = "0";
            } else if (diagsNorm.some(d => d.codigo === "SEM_HIST")) {
                diagsFinais = [{ codigo: "SEM_HIST", tumor: "Sem histórico", idade: null, outro: "" }];
                historyCode = "1";
            } else if (String(orig.history_code) === "0") {
                diagsFinais = [{ codigo: "HIST_DESC", tumor: "Histórico desconhecido", idade: null, outro: "" }];
                historyCode = "0";
            } else {
                diagsFinais = [{ codigo: "SEM_HIST", tumor: "Sem histórico", idade: null, outro: "" }];
                historyCode = "1";
            }

            // Sinaliza familiar consanguíneo com sexo indeterminado (REDCap exige M/F nos grupos dinâmicos)
            const isConjuge = codA.startsWith("Z");
            const isFixo = ["B1", "C1", "D1", "E1", "F1", "G1"].includes(codA) && codB === 0 && (codC === 0 || codC === "0");
            if (sexo === "I" && !isConjuge && !isFixo) {
                avisosSexoI.push(`${parentesco || codA} (${codA}.${codB}.${codC})`);
            }

            outrosParentes.push({
                codA: codA,
                codB: codB,
                codC: codC,
                parentesco: parentesco,
                sexo: sexo,
                idade: idade,
                anoNasc: anoNasc,
                estadoVital: estadoVital,
                idadeMorte: idadeMorte,
                diags: diagsFinais,
                history_code: historyCode
            });
        });

        // Mantém sempre o Probando (A1.0.0) sincronizado com as Abas 1 e 3 do Formulário
        const probandoAtual = this.obterDadosProbandoDoFormulario();
        return {
            parentes: [probandoAtual, ...outrosParentes],
            avisosSexoI: avisosSexoI,
            mapeadosParaOutro: mapeadosParaOutro
        };
    },

    aplicarDadosJSONImportados: function(dados, opts) {
        const opcoes = opts || {};
        if (!dados || !Array.isArray(dados.parentes)) {
            if (!opcoes.silencioso) alert("Formato de arquivo JSON inválido. O arquivo deve conter uma lista de parentes.");
            return { ok: false };
        }
        const resultado = this.normalizarListaParentesImportados(dados.parentes);
        this.parentes = resultado.parentes;

        if (dados.dataAtendimento) {
            const inputData = document.getElementById("input-data-atendimento");
            if (inputData) {
                inputData.value = window.AGCDateInput ? window.AGCDateInput.formatToBr(dados.dataAtendimento) : dados.dataAtendimento;
            }
        }

        this.renderizarTabela();
        this.sincronizarHeredograma();

        const countTab = document.getElementById("count-tab-parentes");
        if (countTab) countTab.textContent = this.parentes.length;

        // Reavalia regras condicionais (Branching), CDSS NCCN e grava no rascunho automático
        if (window.RedcapBranching && typeof window.RedcapBranching.evalAll === "function") {
            window.RedcapBranching.evalAll();
        }
        if (window.FormularioClinico) {
            if (typeof window.FormularioClinico.executarCdss === "function") {
                window.FormularioClinico.executarCdss();
            }
            if (typeof window.FormularioClinico.salvarRascunho === "function") {
                window.FormularioClinico.salvarRascunho(false);
            }
        }

        const totalFamiliares = Math.max(0, this.parentes.length - 1);
        let msg = `Tabela de história familiar importada e calibrada para o REDCap com sucesso! (${totalFamiliares} familiar(es) + Probando preservado das Abas 1/3)`;

        if (resultado.mapeadosParaOutro.length > 0) {
            msg += `\n\nNota: Neoplasias fora dos 25 códigos padrão do REDCap foram mapeadas automaticamente para "Outro câncer" (cód. 10) com especificação:\n- ${resultado.mapeadosParaOutro.join("\n- ")}`;
        }
        if (resultado.avisosSexoI.length > 0) {
            msg += `\n\nAtenção (REDCap): Os seguintes familiares vieram com sexo Indeterminado ("I") e precisam ter o sexo definido (M ou F) na tabela para serem exportados no CSV do REDCap:\n- ${resultado.avisosSexoI.join("\n- ")}`;
        }

        if (!opcoes.silencioso) {
            alert(msg);
        }
        return { ok: true, totalFamiliares: totalFamiliares, resultado: resultado, mensagem: msg };
    },

    verificarHandoffPendente: function() {
        if (!window.AgcShell || typeof window.AgcShell.readPedigreeHandoff !== "function") return;
        const env = window.AgcShell.readPedigreeHandoff();
        if (!env || !env.payload || !Array.isArray(env.payload.parentes)) return;
        if (document.getElementById("agc-handoff-banner")) return;

        const parentes = env.payload.parentes;
        const totalFamiliares = parentes.filter(p => !(String(p.codA || "").toUpperCase() === "A1" && Number(p.codB || 0) === 0 && Number(p.codC || 0) === 0)).length;

        const banner = document.createElement("div");
        banner.id = "agc-handoff-banner";
        banner.style.cssText = "display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; padding:12px 18px; border-radius:12px; background:linear-gradient(135deg, rgba(14,165,233,0.12), rgba(139,92,246,0.10)); border:1px solid rgba(14,165,233,0.40); color:var(--text-main); box-shadow:var(--card-shadow);";
        banner.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:260px;">
                <span style="display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:9px; background:rgba(14,165,233,0.16); color:var(--accent); flex-shrink:0;">
                    <svg class="agc-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                </span>
                <div style="font-size:13px; line-height:1.4;">
                    <strong>História Familiar recebida do ${env.source || "Gerador com IA"}</strong>
                    <div style="font-size:12px; color:var(--text-muted);">
                        ${totalFamiliares} familiar(es) calibrado(s) em JSON v${env.version || "1.3"} pronto(s) para importar. O Probando atual (Abas 1/3) será preservado.
                    </div>
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
                <button type="button" id="btn-aceitar-handoff-hf" class="btn btn-primary btn-sm">Importar na História Familiar</button>
                <button type="button" id="btn-descartar-handoff-hf" class="btn btn-secondary btn-sm">Descartar</button>
            </div>
        `;

        const container = document.querySelector(".app-container");
        const header = document.querySelector(".app-header");
        if (container && header && header.nextSibling) {
            container.insertBefore(banner, header.nextSibling);
        } else if (container) {
            container.prepend(banner);
        }

        const btnAceitar = banner.querySelector("#btn-aceitar-handoff-hf");
        const btnDescartar = banner.querySelector("#btn-descartar-handoff-hf");

        if (btnAceitar) {
            btnAceitar.addEventListener("click", () => {
                const res = this.aplicarDadosJSONImportados(env.payload, { silencioso: true });
                window.AgcShell.clearPedigreeHandoff();
                if (res.ok) {
                    const tabHf = document.querySelector('.form-tab-btn[data-tab="tab-historia-familiar"]');
                    if (tabHf) tabHf.click();
                    banner.style.background = "rgba(16, 185, 129, 0.12)";
                    banner.style.borderColor = "rgba(16, 185, 129, 0.45)";
                    banner.innerHTML = `<div style="font-size:13px; font-weight:600; color:#059669;">História Familiar aplicada com sucesso (${res.totalFamiliares} familiar(es) calibrados para o REDCap • Probando preservado).</div><button type="button" class="btn btn-secondary btn-sm" onclick="this.parentElement.remove()">Fechar</button>`;
                }
            });
        }

        if (btnDescartar) {
            btnDescartar.addEventListener("click", () => {
                window.AgcShell.clearPedigreeHandoff();
                banner.remove();
            });
        }
    },

    importarJSON: function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const dados = JSON.parse(e.target.result);
                this.aplicarDadosJSONImportados(dados, { silencioso: false });
            } catch (err) {
                alert("Erro ao processar arquivo JSON: " + err.message);
            }
            event.target.value = "";
        };
        reader.readAsText(file);
    },

    LISTA_TUMORES_REDCAP_FEMININO: window.LISTA_TUMORES_REDCAP_FEMININO || [],
    LISTA_TUMORES_REDCAP_MASCULINO: window.LISTA_TUMORES_REDCAP_MASCULINO || [],

    obterListaTumoresParente: function(sexo) {
        if (typeof obterListaTumoresPorSexo === "function") {
            return obterListaTumoresPorSexo(sexo);
        }
        return window.LISTA_TUMORES_REDCAP_FEMININO || [];
    }
    });
})(window);
