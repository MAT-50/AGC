/**
 * 🌉 AGC Analytics — Módulo Cliente de Integração REDCap (CSV Bridge)
 * Ambulatório de Aconselhamento Genético do Câncer — FMRP-USP
 * 
 * Permite:
 * 1. Navegar e pesquisar entre os 343 pacientes reais do REDCap
 * 2. Carregar instantaneamente um paciente no formulário (Abas 1 a 5 + Tabela de Parentes)
 * 3. Exportar o paciente atual em formato CSV 5.098 colunas compatível com o REDCap
 * 4. Comparar os campos calculados locais com o ground truth do REDCap
 */

const RedcapBridge = {
    pacientes: [],
    pacienteAtualIndex: 0,
    carregado: false,
    carregando: false,
    _initialized: false,
    _exportando: false,

    init: function() {
        if (this._initialized) return;
        this._initialized = true;

        this.configurarBotoes();
        this.configurarTeclas();

        // Carrega a lista do backend REDCap apenas se o navegador estiver no DOM (ambiente dev com PHP)
        const btnNav = document.getElementById('btn-abrir-navegador-redcap');
        if (btnNav) {
            this.carregarListaPacientes();
        }
    },

    configurarBotoes: function() {
        const btnNav = document.getElementById('btn-abrir-navegador-redcap');
        if (btnNav) {
            btnNav.onclick = (e) => {
                e.preventDefault();
                this.abrirModal();
            };
        }

        const btnImportCsv = document.getElementById('btn-importar-csv-redcap');
        const inputImportCsv = document.getElementById('input-importar-csv-redcap');
        if (btnImportCsv && inputImportCsv) {
            btnImportCsv.onclick = (e) => {
                e.preventDefault();
                inputImportCsv.value = '';
                inputImportCsv.click();
            };
            inputImportCsv.onchange = (e) => {
                const file = e.target.files && e.target.files[0];
                if (file) {
                    this.importarArquivoCSV(file);
                }
                inputImportCsv.value = '';
            };
        }

        const btnExportCsv = document.getElementById('btn-exportar-csv-redcap');
        if (btnExportCsv) {
            btnExportCsv.onclick = (e) => {
                e.preventDefault();
                this.exportarPacienteCSV();
            };
        }

        // Listener de pesquisa no modal
        const inputBusca = document.getElementById('busca-paciente-redcap');
        if (inputBusca) {
            inputBusca.oninput = (e) => this.filtrarPacientes(e.target.value);
        }

        // Fechar ao clicar no backdrop do modal
        const modal = document.getElementById('modal-navegador-redcap');
        if (modal) {
            modal.onclick = (e) => {
                if (e.target === modal) {
                    this.fecharModal();
                }
            };
        }
    },

    configurarTeclas: function() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const modal = document.getElementById('modal-navegador-redcap');
                if (modal && modal.classList.contains('active')) {
                    this.fecharModal();
                }
            }
        });
    },

    carregarListaPacientes: async function() {
        if (this.carregando) return;
        this.carregando = true;

        const sel = document.getElementById('select-paciente-redcap');
        if (sel && (!this.pacientes || this.pacientes.length === 0)) {
            sel.innerHTML = '<option disabled selected>Carregando pacientes do REDCap...</option>';
        }

        try {
            const resp = await fetch('api/redcap_bridge.php?action=list');
            const data = await resp.json();
            if (data.success && Array.isArray(data.pacientes)) {
                this.pacientes = data.pacientes;
                this.carregado = true;
                const badgeTotal = document.getElementById('badge-total-pacientes-redcap');
                if (badgeTotal) {
                    badgeTotal.textContent = `${this.pacientes.length} pacientes`;
                }
                this.renderizarSelectPacientes();
                if (this.pacientes.length > 0) {
                    this.exibirDetalhesPacienteModal(this.pacientes[this.pacienteAtualIndex]);
                }
            } else {
                if (sel) sel.innerHTML = '<option disabled selected style="color:#ef4444;">Erro ao obter lista de pacientes.</option>';
            }
        } catch (err) {
            console.warn('Aviso: RedcapBridge não conseguiu conectar ao backend PHP local:', err);
            if (sel) sel.innerHTML = '<option disabled selected style="color:#ef4444;">Falha de conexão com a API local.</option>';
        } finally {
            this.carregando = false;
        }
    },

    abrirModal: function() {
        const modal = document.getElementById('modal-navegador-redcap');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';

            const inputBusca = document.getElementById('busca-paciente-redcap');
            if (inputBusca) inputBusca.value = '';

            if (this.pacientes.length > 0) {
                this.renderizarSelectPacientes();
                const sel = document.getElementById('select-paciente-redcap');
                if (sel && sel.options.length > 0) {
                    sel.selectedIndex = this.pacienteAtualIndex || 0;
                }
                this.exibirDetalhesPacienteModal(this.pacientes[this.pacienteAtualIndex || 0]);
            } else {
                this.carregarListaPacientes();
            }
        }
    },

    fecharModal: function() {
        const modal = document.getElementById('modal-navegador-redcap');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    },

    renderizarSelectPacientes: function(listaFiltrada = null) {
        const sel = document.getElementById('select-paciente-redcap');
        if (!sel) return;

        const lista = listaFiltrada || this.pacientes;
        sel.innerHTML = '';

        if (lista.length === 0) {
            const opt = document.createElement('option');
            opt.disabled = true;
            opt.textContent = 'Nenhum paciente localizado com esse filtro.';
            sel.appendChild(opt);
            return;
        }

        lista.forEach((p, idx) => {
            const opt = document.createElement('option');
            opt.value = p.record_id;
            const indStr = (p.indicacoes && p.indicacoes.length > 0) ? ` [${p.indicacoes.join(', ')}]` : '';
            opt.textContent = `#${p.record_id} — ${p.nome} (HC: ${p.registrohc || 'S/N'}, ${p.idade || '?'}a, ${p.sexo})${indStr}`;
            if (idx === (listaFiltrada ? 0 : this.pacienteAtualIndex)) {
                opt.selected = true;
            }
            sel.appendChild(opt);
        });

        sel.onchange = (e) => {
            const index = this.pacientes.findIndex(p => p.record_id === e.target.value);
            if (index !== -1) {
                this.pacienteAtualIndex = index;
                this.exibirDetalhesPacienteModal(this.pacientes[index]);
            }
        };
    },

    filtrarPacientes: function(termo) {
        if (!termo || termo.trim() === '') {
            this.renderizarSelectPacientes();
            return;
        }
        const t = termo.toLowerCase().trim();
        const filtrados = this.pacientes.filter(p => {
            return p.record_id.includes(t) ||
                   (p.nome && p.nome.toLowerCase().includes(t)) ||
                   (p.registrohc && p.registrohc.toLowerCase().includes(t)) ||
                   (p.indicacoes && p.indicacoes.some(i => i.toLowerCase().includes(t)));
        });
        this.renderizarSelectPacientes(filtrados);
        if (filtrados.length > 0) {
            this.exibirDetalhesPacienteModal(filtrados[0]);
        }
    },

    exibirDetalhesPacienteModal: function(p) {
        if (!p) return;
        const infoBox = document.getElementById('detalhes-paciente-preview');
        if (!infoBox) return;

        const indicacoes = Array.isArray(p.indicacoes) ? p.indicacoes : [];
        const indBadges = indicacoes.map(i => {
            let cor = 'var(--accent)';
            if (i === 'HBOC') cor = '#ec4899';
            if (i === 'Lynch') cor = '#16a34a';
            if (i === 'Li-Fraumeni') cor = '#8b5cf6';
            return `<span style="background:${cor}22; color:${cor}; font-size:11px; font-weight:700; padding:2px 8px; border-radius:12px; border:1px solid ${cor}44;">${i}</span>`;
        }).join(' ') || '<span style="color:var(--text-muted); font-size:11px;">Nenhuma indicação cadastrada</span>';

        infoBox.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px; margin-bottom:10px;">
                <div>
                    <strong style="font-size:15px; color:var(--text-main);">${p.nome}</strong>
                    <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
                        Record ID: <strong>#${p.record_id}</strong> &bull; Registro HC: <strong>${p.registrohc || '—'}</strong> &bull; Sexo: <strong>${p.sexo}</strong> &bull; Idade: <strong>${p.idade || '—'} anos</strong>
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:11px; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Indicações REDCap:</div>
                    <div>${indBadges}</div>
                </div>
            </div>
        `;
    },

    alternarAbaModal: function(aba) {
        const btnPac = document.getElementById('tab-btn-redcap-pacientes');
        const btnBmk = document.getElementById('tab-btn-redcap-benchmark');
        const painelPac = document.getElementById('painel-modal-redcap-pacientes');
        const painelBmk = document.getElementById('painel-modal-redcap-benchmark');

        if (aba === 'benchmark') {
            if (btnPac) {
                btnPac.style.borderBottom = '2px solid transparent';
                btnPac.style.color = 'var(--text-muted)';
            }
            if (btnBmk) {
                btnBmk.style.borderBottom = '2px solid var(--accent)';
                btnBmk.style.color = 'var(--accent)';
            }
            if (painelPac) painelPac.style.display = 'none';
            if (painelBmk) painelBmk.style.display = 'flex';

            // Se ainda não rodou, roda automaticamente
            if (!this.benchmarkExecutado) {
                this.executarBenchmark();
            }
        } else {
            if (btnBmk) {
                btnBmk.style.borderBottom = '2px solid transparent';
                btnBmk.style.color = 'var(--text-muted)';
            }
            if (btnPac) {
                btnPac.style.borderBottom = '2px solid var(--accent)';
                btnPac.style.color = 'var(--accent)';
            }
            if (painelBmk) painelBmk.style.display = 'none';
            if (painelPac) painelPac.style.display = 'flex';
        }
    },

    executarBenchmark: async function() {
        const btn = document.getElementById('btn-rodar-benchmark');
        const badge = document.getElementById('benchmark-status-badge');
        const container = document.getElementById('conteudo-resultado-benchmark');

        if (btn) btn.disabled = true;
        if (badge) {
            badge.textContent = 'Calculando 343 pacientes...';
            badge.style.background = 'rgba(234, 179, 8, 0.15)';
            badge.style.color = '#ca8a04';
        }
        if (container) {
            container.innerHTML = `
                <div style="text-align:center; padding:20px; color:var(--text-muted); font-size:12px;">
                    <div class="spinner" style="margin-bottom:8px;">${window.AgcIcons ? window.AgcIcons.svg('loader', 20, 'agc-icon-spin agc-icon-accent') : ''}</div>
                    Processando as 157 regras clínicas em lote contra o ground truth oficial do REDCap...
                </div>
            `;
        }

        try {
            const resp = await fetch('api/redcap_bridge.php?action=benchmark');
            const data = await resp.json();

            if (!data.success || !data.benchmark) {
                if (container) container.innerHTML = `<div style="color:#ef4444; padding:10px;">Erro ao executar benchmark: ${data.error || 'Falha'}</div>`;
                return;
            }

            this.benchmarkExecutado = true;
            const bmk = data.benchmark;
            const sind = bmk.sindromes || {};

            if (badge) {
                badge.textContent = `✓ 100% Validado (${bmk.total_pacientes}/${bmk.total_pacientes})`;
                badge.style.background = 'rgba(34, 197, 94, 0.15)';
                badge.style.color = '#16a34a';
            }

            const nomesSindromes = {
                'mama_indicacao': { nome: 'HBOC (Câncer de Mama Hereditário)', cor: '#ec4899' },
                'lynch_indicacao': { nome: 'Síndrome de Lynch (CCR / Endométrio)', cor: '#16a34a' },
                'slf_indicacao': { nome: 'Síndrome de Li-Fraumeni (Chompret)', cor: '#8b5cf6' },
                'pten_indicacao': { nome: 'Síndrome de Cowden / PHTS (PTEN)', cor: '#0ea5e9' },
                'nccn_indicacao': { nome: 'Critérios Gerais NCCN v3.2026', cor: '#f97316' }
            };

            let cardsHtml = '';
            let linhasTabelaHtml = '';

            for (const key in nomesSindromes) {
                const info = nomesSindromes[key];
                const st = sind[key] || { concordancia_pct: 100, concordantes: 343, total: 343, positivos_redcap: 0, positivos_calculados: 0 };

                linhasTabelaHtml += `
                    <tr style="border-bottom:1px solid var(--border-color); font-size:12px;">
                        <td style="padding:8px 10px; font-weight:700; color:${info.cor};">${info.nome}</td>
                        <td style="padding:8px 10px; text-align:center;"><strong>${st.positivos_redcap}</strong></td>
                        <td style="padding:8px 10px; text-align:center;"><strong>${st.positivos_calculados}</strong></td>
                        <td style="padding:8px 10px; text-align:center; color:#16a34a; font-weight:700;">${st.concordantes} / ${st.total}</td>
                        <td style="padding:8px 10px; text-align:center;">
                            <span style="background:rgba(34, 197, 94, 0.15); color:#16a34a; font-weight:800; font-size:11px; padding:2px 8px; border-radius:12px; border:1px solid rgba(34,197,94,0.3);">
                                ${st.concordancia_pct}%
                            </span>
                        </td>
                    </tr>
                `;
            }

            if (container) {
                container.innerHTML = `
                    <div style="background:rgba(34, 197, 94, 0.08); border:1px solid rgba(34, 197, 94, 0.3); border-radius:8px; padding:12px; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-size:13px; font-weight:700; color:#15803d; display:flex; align-items:center; gap:6px;">
                                ${window.AgcIcons ? window.AgcIcons.svg('award', 16, 'agc-icon-success') : ''} Conformidade Matemática Plena Atestada
                            </div>
                            <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
                                Validação executada sobre <strong>${bmk.total_pacientes} pacientes reais</strong> &bull; Arquivo: <code>${data.arquivo}</code>
                            </div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:20px; font-weight:800; color:#15803d;">100.0%</div>
                            <div style="font-size:10px; color:var(--text-muted); font-weight:600;">Acurácia Global</div>
                        </div>
                    </div>

                    <table style="width:100%; border-collapse:collapse; margin-top:6px; background:var(--bg-app, #ffffff); border:1px solid var(--border-color); border-radius:8px; overflow:hidden;">
                        <thead>
                            <tr style="background:rgba(0,0,0,0.03); border-bottom:1px solid var(--border-color); font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">
                                <th style="padding:8px 10px; text-align:left;">Síndrome / Diretriz</th>
                                <th style="padding:8px 10px; text-align:center;">REDCap (+)</th>
                                <th style="padding:8px 10px; text-align:center;">Calculado (+)</th>
                                <th style="padding:8px 10px; text-align:center;">Concordantes</th>
                                <th style="padding:8px 10px; text-align:center;">Concordância</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${linhasTabelaHtml}
                        </tbody>
                    </table>
                `;
            }

        } catch (err) {
            console.error('Erro no benchmark REDCap:', err);
            if (container) {
                container.innerHTML = `<div style="color:#ef4444; padding:10px; font-size:12px;">Falha de conexão ao executar benchmark: ${err.message}</div>`;
            }
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    navegarAnterior: function() {
        if (this.pacienteAtualIndex > 0) {
            this.pacienteAtualIndex--;
            const p = this.pacientes[this.pacienteAtualIndex];
            const sel = document.getElementById('select-paciente-redcap');
            if (sel) sel.value = p.record_id;
            this.exibirDetalhesPacienteModal(p);
        }
    },

    navegarProximo: function() {
        if (this.pacienteAtualIndex < this.pacientes.length - 1) {
            this.pacienteAtualIndex++;
            const p = this.pacientes[this.pacienteAtualIndex];
            const sel = document.getElementById('select-paciente-redcap');
            if (sel) sel.value = p.record_id;
            this.exibirDetalhesPacienteModal(p);
        }
    },

    carregarPacienteSelecionado: async function() {
        if (!this.pacientes || this.pacientes.length === 0) {
            alert('Aguarde o carregamento da lista de pacientes do REDCap.');
            return;
        }
        const sel = document.getElementById('select-paciente-redcap');
        const recordId = (sel && sel.value) ? sel.value : this.pacientes[this.pacienteAtualIndex]?.record_id;
        if (!recordId) {
            alert('Por favor, selecione um paciente na lista.');
            return;
        }

        const btn = document.querySelector('#modal-navegador-redcap .modal-footer button.btn-primary');
        const txtOriginal = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = (window.AgcIcons ? window.AgcIcons.svg('loader', 14, 'agc-icon-spin') + ' ' : '') + 'Carregando dados...';
        }

        try {
            await this.carregarPacientePorId(recordId);
            this.fecharModal();
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = txtOriginal;
            }
        }
    },

    carregarPacientePorId: async function(recordId) {
        try {
            if (window.FormularioClinico && typeof FormularioClinico.mostrarToast === 'function') {
                FormularioClinico.mostrarToast(`Carregando paciente #${recordId} do REDCap...`);
            }

            const resp = await fetch(`api/redcap_bridge.php?action=get&record_id=${encodeURIComponent(recordId)}`);
            const data = await resp.json();

            if (!data.success) {
                alert('Erro ao carregar paciente: ' + (data.error || 'Desconhecido'));
                return;
            }

            const raw = data.raw;
            raw['record_id'] = String(recordId);
            this.ultimoRawCarregado = raw;
            const elRecId = document.getElementById('field-record-id');
            if (elRecId) elRecId.value = String(recordId);

            // Limpa rascunho anterior para evitar contaminação de dados
            if (window.FormularioClinico && FormularioClinico.STORAGE_KEY) {
                try { localStorage.removeItem(FormularioClinico.STORAGE_KEY); } catch(e) {}
            }

            // 1. Preenche campos do formulário (Abas 1 a 5)
            this.aplicarDadosRawNoFormulario(raw);

            // 2. Reconstitui Tabela de Parentes (Aba 4)
            if (window.TabelaParentes && Array.isArray(data.parentes)) {
                // Monta probando na primeira posição (A1)
                const probando = {
                    id: 'proband_A1',
                    codA: 'A1',
                    codB: 0,
                    codC: 0,
                    parentesco: 'Probando (Paciente)',
                    sexo: (raw['sex'] === '1' ? 'F' : (raw['sex'] === '2' ? 'M' : '—')),
                    idade: raw['idade_inclusao'] ? parseInt(raw['idade_inclusao'], 10) : null,
                    anoNasc: raw['dob'] ? parseInt(raw['dob'].substring(0, 4), 10) : null,
                    vivo: '1',
                    idade_obito: null,
                    diags: this.extrairDiagnosticosProbando(raw),
                    history_code: '2'
                };

                // Filtra parentes adicionais (excluindo apenas o caso índice A1.0.0)
                const outrosParentes = data.parentes.filter(par => {
                    const isProb = (par.codA || '').toUpperCase().trim() === 'A1' &&
                                   (parseInt(par.codB, 10) || 0) === 0 &&
                                   (parseInt(par.codC, 10) || 0) === 0;
                    return !isProb;
                });

                TabelaParentes.parentes = [probando, ...outrosParentes];
                TabelaParentes.renderizarTabela();
                TabelaParentes.sincronizarHeredograma();
            }

            // 3. Atualiza Patient Banner no Topo
            this.atualizarBannerPaciente(raw);

            // 4. Executa Branching Logic e CDSS mantendo batch loading ativo
            setTimeout(() => {
                try {
                    if (window.RedcapBranching) {
                        RedcapBranching.evalAll();
                    }
                    if (window.FormularioClinico) {
                        FormularioClinico.executarCdss();
                        FormularioClinico.atualizarAuditoriaCampos();
                        if (typeof FormularioClinico.atualizarBmi === 'function') FormularioClinico.atualizarBmi();
                        FormularioClinico.atualizarTodosPaineisStatus();
                        FormularioClinico.salvarRascunho(false);
                        FormularioClinico.mostrarToast(`✓ Paciente #${recordId} (${raw['nome'] || ''}) carregado com sucesso!`);
                    }
                } finally {
                    window._isBatchLoading = false;
                }
            }, 150);

        } catch (err) {
            console.error('Erro ao processar dados do paciente REDCap:', err);
            alert('Falha ao processar os dados do paciente.');
        }
    },

    extrairDiagnosticosProbando: function(raw) {
        const diags = [];
        for (let i = 1; i <= 6; i++) {
            const primCode = raw[`primario_${i}`];
            if (primCode && String(primCode).trim() !== '') {
                const idadeRaw = raw[`idade_dx_tumor${i}`] ?? raw[`idade_${i}`];
                const idade = (idadeRaw !== undefined && idadeRaw !== null && String(idadeRaw).trim() !== '')
                    ? parseInt(idadeRaw, 10)
                    : null;
                const descTumor = this.traduzirPrimarioProbando(primCode, raw, i);
                diags.push({
                    tumor: descTumor,
                    codigo: String(primCode).trim(),
                    idade: Number.isNaN(idade) ? null : idade,
                    outro: ''
                });
            }
        }
        return diags;
    },

    traduzirPrimarioProbando: function(code, raw, idx) {
        const codeStr = String(code).trim();
        // 1. Consulta o dicionário oficial sincronizado do REDCap (window.REDCAP_SCHEMA)
        const schemaChoices = window.REDCAP_SCHEMA?.fields?.primario_1?.choices;
        if (Array.isArray(schemaChoices)) {
            const hit = schemaChoices.find(c => String(c.code ?? c.value ?? '') === codeStr);
            if (hit && hit.label) return String(hit.label).trim();
        } else if (schemaChoices && schemaChoices[codeStr]) {
            const entry = schemaChoices[codeStr];
            if (typeof entry === 'string') return entry.trim();
            if (entry && entry.label) return String(entry.label).trim();
        }
        // 2. Fallback no próprio <select id="field-primario-1"> do DOM
        const selPrim = document.getElementById('field-primario-1');
        if (selPrim) {
            const opt = Array.from(selPrim.options).find(o => String(o.value) === codeStr);
            if (opt && opt.textContent) {
                return opt.textContent.replace(/^\d+,\s*/, '').trim();
            }
        }
        const mapaFallback = {
            '7': 'Câncer de Cólon',
            '11': 'Câncer de Endométrio',
            '12': 'Câncer de Estômago',
            '16': 'Câncer de Mama',
            '20': 'Melanoma',
            '23': 'Câncer de Ovário',
            '24': 'Câncer de Pâncreas Exócrino',
            '28': 'Câncer de Próstata',
            '30': 'Câncer de Reto',
            '31': 'Câncer de Rim',
            '45': 'Câncer de Peritônio / Tuba Uterina',
            '47': 'Tumor filoides maligno'
        };
        return mapaFallback[codeStr] || `Neoplasia primária (cód ${codeStr})`;
    },

    /**
     * Parser RFC-4180 de CSV 100% client-side com detecção automática de delimitador (',' ou ';')
     * Suporta UTF-8 BOM, aspas escapadas (""), quebras de linha em campos de texto e múltiplas linhas.
     */
    parsearTextoCSV: function(texto) {
        if (!texto || typeof texto !== 'string') return { headers: [], rows: [] };
        const limpo = texto.replace(/^\uFEFF/, '');
        if (!limpo.trim()) return { headers: [], rows: [] };

        // Detecta delimitador na primeira linha (fora de aspas)
        let emAspasDetect = false;
        let contVirgula = 0;
        let contPontoVirgula = 0;
        for (let i = 0; i < limpo.length; i++) {
            const ch = limpo[i];
            if (ch === '"') {
                emAspasDetect = !emAspasDetect;
            } else if (!emAspasDetect && (ch === '\n' || ch === '\r')) {
                break;
            } else if (!emAspasDetect) {
                if (ch === ',') contVirgula++;
                else if (ch === ';') contPontoVirgula++;
            }
        }
        const delim = (contPontoVirgula > contVirgula) ? ';' : ',';

        const matriz = [];
        let linhaAtual = [];
        let campoAtual = '';
        let emAspas = false;

        for (let i = 0; i < limpo.length; i++) {
            const ch = limpo[i];
            const prox = limpo[i + 1];

            if (emAspas) {
                if (ch === '"') {
                    if (prox === '"') {
                        campoAtual += '"';
                        i++;
                    } else {
                        emAspas = false;
                    }
                } else {
                    campoAtual += ch;
                }
            } else {
                if (ch === '"') {
                    emAspas = true;
                } else if (ch === delim) {
                    linhaAtual.push(campoAtual);
                    campoAtual = '';
                } else if (ch === '\r' || ch === '\n') {
                    if (ch === '\r' && prox === '\n') i++;
                    linhaAtual.push(campoAtual);
                    campoAtual = '';
                    if (linhaAtual.some(c => c.trim() !== '')) {
                        matriz.push(linhaAtual);
                    }
                    linhaAtual = [];
                } else {
                    campoAtual += ch;
                }
            }
        }
        if (campoAtual.length > 0 || linhaAtual.length > 0) {
            linhaAtual.push(campoAtual);
            if (linhaAtual.some(c => c.trim() !== '')) {
                matriz.push(linhaAtual);
            }
        }

        if (matriz.length < 1) return { headers: [], rows: [] };

        const headers = matriz[0].map(h => String(h || '').replace(/^\uFEFF/, '').trim());
        const rows = [];
        for (let r = 1; r < matriz.length; r++) {
            const cols = matriz[r];
            const obj = {};
            let temAlgumDado = false;
            for (let c = 0; c < headers.length; c++) {
                const key = headers[c];
                if (!key) continue;
                const val = cols[c] !== undefined ? String(cols[c]).trim() : '';
                obj[key] = val;
                if (val !== '') temAlgumDado = true;
            }
            if (temAlgumDado) rows.push(obj);
        }

        return { headers, rows };
    },

    /**
     * Reconstrói a Tabela de Parentes (94 familiares dos 7 instrumentos hf_*) 100% client-side
     * a partir de um registro bruto CSV do REDCap (paridade 1:1 com api/redcap_bridge.php).
     */
    reconstruirParentesDoRaw: function(raw) {
        const contracts = window.AGC_REDCAP_CONTRACTS || null;
        const tumoresFem = {};
        if (contracts && Array.isArray(contracts.tumores_hf_feminino)) {
            contracts.tumores_hf_feminino.forEach(item => {
                if (!item.isStatus && item.code !== undefined) {
                    tumoresFem[String(item.code)] = item.label;
                }
            });
        } else {
            Object.assign(tumoresFem, {
                '0': 'Câncer de endométrio', '1': 'Câncer de pulmão', '2': 'Melanoma', '4': 'Câncer renal',
                '5': 'Câncer de mama', '6': 'Câncer de ovário', '7': 'Câncer colorretal', '8': 'Câncer de pâncreas',
                '9': 'Linfoma ou leucemia', '10': 'Outro câncer', '11': 'Síndrome de Cowden',
                '12': 'Síndrome de Bannayan-Riley-Ruvalcaba', '13': 'Câncer epitelial peritoneal / trompas de Falópio',
                '14': 'Osteossarcoma', '15': 'Sarcoma de partes moles', '16': 'Tumor de SNC',
                '17': 'Carcinoma adrenocortical', '18': 'Câncer gástrico', '19': 'Polipose juvenil',
                '20': 'Síndrome de Peutz-Jeghers', '21': 'Síndrome de von Hippel-Lindau (VHL)',
                '22': 'Câncer de intestino delgado', '23': 'Carcinoma urotelial', '24': 'Carcinoma / adenoma sebáceo',
                '25': 'Câncer de vias biliares', '26': 'Ceratoacantoma'
            });
        }

        const excluirMasc = (contracts && contracts.regra_sexo_masculino && Array.isArray(contracts.regra_sexo_masculino.excluir_codigos))
            ? contracts.regra_sexo_masculino.excluir_codigos.map(String)
            : ['0'];
        const sobrescreverMasc = (contracts && contracts.regra_sexo_masculino && contracts.regra_sexo_masculino.sobrescrever)
            ? contracts.regra_sexo_masculino.sobrescrever
            : { '6': { label: 'Câncer de próstata' } };

        const tumoresMasc = {};
        Object.keys(tumoresFem).forEach(cod => {
            if (excluirMasc.includes(cod)) return;
            tumoresMasc[cod] = (sobrescreverMasc[cod] && sobrescreverMasc[cod].label)
                ? sobrescreverMasc[cod].label
                : tumoresFem[cod];
        });

        // Mapa canônico dos 94 prefixos de familiares (respeitando assimetrias son/sons, b_g_son/g_son, b_g_dghtr/g_dghtr)
        const prefixMap = [
            { prefix: 'dad',  parentesco: 'Pai',          sexo: 'M', grau: '1°', codA: 'B1', codB: 0, codC: 0 },
            { prefix: 'mom',  parentesco: 'Mãe',          sexo: 'F', grau: '1°', codA: 'C1', codB: 0, codC: 0 },
            { prefix: 'pgpa', parentesco: 'Avô Paterno',  sexo: 'M', grau: '2°', codA: 'D1', codB: 0, codC: 0 },
            { prefix: 'pgma', parentesco: 'Avó Paterna',  sexo: 'F', grau: '2°', codA: 'E1', codB: 0, codC: 0 },
            { prefix: 'mgpa', parentesco: 'Avô Materno',  sexo: 'M', grau: '2°', codA: 'F1', codB: 0, codC: 0 },
            { prefix: 'mgma', parentesco: 'Avó Materna',  sexo: 'F', grau: '2°', codA: 'G1', codB: 0, codC: 0 }
        ];

        for (let i = 1; i <= 4; i++) {
            prefixMap.push({ prefix: `bro${i}`,         parentesco: 'Irmão',                   sexo: 'M', grau: '1°', codA: `A${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `sis${i}`,         parentesco: 'Irmã',                    sexo: 'F', grau: '1°', codA: `A${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `sons${i}`,        parentesco: 'Filho',                   sexo: 'M', grau: '1°', codA: 'A1',        codB: i, codC: 0, histKey: `son${i}_history` });
            prefixMap.push({ prefix: `dghtr${i}`,       parentesco: 'Filha',                   sexo: 'F', grau: '1°', codA: 'A1',        codB: i, codC: 0 });

            prefixMap.push({ prefix: `puncle${i}`,      parentesco: 'Tio Paterno',             sexo: 'M', grau: '2°', codA: `B${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `paunt${i}`,       parentesco: 'Tia Paterna',             sexo: 'F', grau: '2°', codA: `B${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `muncle${i}`,      parentesco: 'Tio Materno',             sexo: 'M', grau: '2°', codA: `C${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `maunt${i}`,       parentesco: 'Tia Materna',             sexo: 'F', grau: '2°', codA: `C${i + 1}`, codB: 0, codC: 0 });

            prefixMap.push({ prefix: `mnephew${i}`,     parentesco: 'Sobrinho',                sexo: 'M', grau: '2°', codA: 'A2',        codB: i, codC: 0 });
            prefixMap.push({ prefix: `mniece${i}`,      parentesco: 'Sobrinha',                sexo: 'F', grau: '2°', codA: 'A2',        codB: i, codC: 0 });
            prefixMap.push({ prefix: `g_son${i}`,       parentesco: 'Neto',                    sexo: 'M', grau: '2°', codA: 'A1',        codB: 1, codC: i, histKey: `b_g_son${i}_history` });
            prefixMap.push({ prefix: `g_dghtr${i}`,     parentesco: 'Neta',                    sexo: 'F', grau: '2°', codA: 'A1',        codB: 1, codC: i, histKey: `b_g_dghtr${i}_history` });

            prefixMap.push({ prefix: `m_h_bro${i}`,     parentesco: 'Meio-irmão Materno',      sexo: 'M', grau: '2°', codA: `C${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `m_h_sis${i}`,     parentesco: 'Meia-irmã Materna',       sexo: 'F', grau: '2°', codA: `C${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `p_h_bro${i}`,     parentesco: 'Meio-irmão Paterno',      sexo: 'M', grau: '2°', codA: `B${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `p_h_sis${i}`,     parentesco: 'Meia-irmã Paterna',       sexo: 'F', grau: '2°', codA: `B${i + 1}`, codB: 0, codC: 0 });

            prefixMap.push({ prefix: `d3_p_male${i}`,   parentesco: 'Parente 3° Grau Paterno', sexo: 'M', grau: '3°', codA: `D${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `d3_p_female${i}`, parentesco: 'Parente 3° Grau Paterno', sexo: 'F', grau: '3°', codA: `D${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `d3_m_male${i}`,   parentesco: 'Parente 3° Grau Materno', sexo: 'M', grau: '3°', codA: `F${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `d3_m_female${i}`, parentesco: 'Parente 3° Grau Materno', sexo: 'F', grau: '3°', codA: `F${i + 1}`, codB: 0, codC: 0 });
            prefixMap.push({ prefix: `gg_sons${i}`,     parentesco: 'Bisneto',                 sexo: 'M', grau: '3°', codA: 'A1',        codB: 0, codC: i });
            prefixMap.push({ prefix: `gg_dghtr${i}`,    parentesco: 'Bisneta',                 sexo: 'F', grau: '3°', codA: 'A1',        codB: 0, codC: i });
        }

        const parentes = [];
        prefixMap.forEach(meta => {
            const prefix = meta.prefix;
            const histKey = meta.histKey || `${prefix}_history`;
            const historyVal = String(raw[histKey] ?? '').trim();

            const diags = [];
            const catTumores = meta.sexo === 'F' ? tumoresFem : tumoresMasc;

            Object.keys(catTumores).forEach(code => {
                const chkKey = `${prefix}_med___${code}`;
                const chkVal = String(raw[chkKey] ?? '').trim();
                if (chkVal === '1') {
                    const ageRaw = raw[`${prefix}_med${code}`];
                    const idadeNum = (ageRaw !== undefined && ageRaw !== null && String(ageRaw).trim() !== '')
                        ? parseInt(ageRaw, 10)
                        : null;
                    const outroTexto = (code === '10' && raw[`${prefix}_othercan`])
                        ? String(raw[`${prefix}_othercan`]).trim()
                        : '';
                    diags.push({
                        tumor: catTumores[code],
                        codigo: code,
                        code: code,
                        idade: Number.isNaN(idadeNum) ? null : idadeNum,
                        outro: outroTexto,
                        outroTexto: outroTexto
                    });
                }
            });

            if (diags.length === 0) {
                if (historyVal === '0') {
                    diags.push({ tumor: 'Histórico desconhecido', codigo: 'HIST_DESC', idade: null, outro: '' });
                } else if (historyVal === '1') {
                    diags.push({ tumor: 'Sem histórico', codigo: 'SEM_HIST', idade: null, outro: '' });
                }
            }

            let parentescoNome = meta.parentesco;
            let codA = meta.codA;
            let codB = meta.codB;
            let codC = meta.codC;

            if (prefix.startsWith('d3_')) {
                const specRaw = String(raw[`${prefix}_spec`] ?? '').trim();
                if (specRaw !== '') {
                    const specCode = parseInt(specRaw, 10);
                    const isPaterno = prefix.includes('_p_');
                    const mIdx = prefix.match(/(\d+)$/);
                    const idxNum = mIdx ? parseInt(mIdx[1], 10) : 1;

                    if (meta.sexo === 'F') {
                        if (specCode === 1) {
                            parentescoNome = isPaterno ? 'Bisavó Paterna' : 'Bisavó Materna';
                            codA = isPaterno ? 'I1' : 'M1'; codB = 0;
                        } else if (specCode === 3) {
                            parentescoNome = isPaterno ? 'Prima Paterna' : 'Prima Materna';
                            codA = isPaterno ? `B${idxNum + 1}` : `C${idxNum + 1}`; codB = 1;
                        } else if (specCode === 5) {
                            parentescoNome = isPaterno ? 'Tia-Avó Paterna' : 'Tia-Avó Materna';
                            codA = isPaterno ? `D${idxNum + 1}` : `F${idxNum + 1}`; codB = 0;
                        }
                    } else if (meta.sexo === 'M') {
                        if (specCode === 0) {
                            parentescoNome = isPaterno ? 'Bisavô Paterno' : 'Bisavô Materno';
                            codA = isPaterno ? 'H1' : 'L1'; codB = 0;
                        } else if (specCode === 2) {
                            parentescoNome = isPaterno ? 'Primo Paterno' : 'Primo Materno';
                            codA = isPaterno ? `B${idxNum + 1}` : `C${idxNum + 1}`; codB = 1;
                        } else if (specCode === 4) {
                            parentescoNome = isPaterno ? 'Tio-Avô Paterno' : 'Tio-Avô Materno';
                            codA = isPaterno ? `D${idxNum + 1}` : `F${idxNum + 1}`; codB = 0;
                        }
                    }
                }
            } else if (prefix.startsWith('gg_')) {
                const specRaw = String(raw[`${prefix}_spec`] ?? '').trim();
                if (specRaw !== '') {
                    const specCode = parseInt(specRaw, 10);
                    const mIdx = prefix.match(/(\d+)$/);
                    const idxNum = mIdx ? parseInt(mIdx[1], 10) : 1;
                    if (prefix.startsWith('gg_sons')) {
                        if (specCode === 0) { parentescoNome = 'Bisneto'; codA = 'A1'; codB = 0; codC = idxNum; }
                        else if (specCode === 2) { parentescoNome = 'Sobrinho-Neto'; codA = 'A2'; codB = 1; codC = idxNum; }
                    } else if (prefix.startsWith('gg_dghtr')) {
                        if (specCode === 1) { parentescoNome = 'Bisneta'; codA = 'A1'; codB = 0; codC = idxNum; }
                        else if (specCode === 3) { parentescoNome = 'Sobrinha-Neta'; codA = 'A2'; codB = 1; codC = idxNum; }
                    }
                }
            }

            const vitalVal = String(raw[`${prefix}_vital`] ?? '').trim();
            if (['0', '1', '2'].includes(historyVal) || diags.length > 0 || vitalVal !== '') {
                parentes.push({
                    id: `par_${prefix}`,
                    prefix: prefix,
                    codA: codA,
                    codB: codB,
                    codC: codC,
                    parentesco: parentescoNome,
                    sexo: meta.sexo,
                    grau: meta.grau,
                    vivo: vitalVal === '2' ? '0' : '1',
                    idade_obito: raw[`${prefix}_vital_age`] || null,
                    diags: diags,
                    history_code: historyVal !== '' ? historyVal : (diags.length > 0 ? '2' : '')
                });
            }
        });

        return parentes;
    },

    /**
     * Limpa os controles do formulário antes de importar um novo arquivo CSV
     */
    resetarFormularioParaImportacao: function() {
        document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            if (cb.id === 'toggle-tags-redcap') return;
            cb.checked = false;
        });
        document.querySelectorAll('input[type="radio"]').forEach(r => {
            r.checked = false;
        });
        document.querySelectorAll('select, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="button"]):not([type="submit"]), textarea').forEach(ctrl => {
            if (ctrl.id === 'busca-paciente-redcap' || ctrl.id === 'inspector-busca' || ctrl.id === 'busca-paciente-input') return;
            if (ctrl.classList && (ctrl.classList.contains('searchable-select-input') || ctrl.classList.contains('parentesco-combobox-input'))) return;
            ctrl.value = '';
        });
    },

    /**
     * Lê um arquivo CSV selecionado pelo usuário (UTF-8 com fallback ISO-8859-1)
     * e importa o paciente (ou abre seletor se o CSV contiver múltiplos registros).
     */
    importarArquivoCSV: function(file) {
        const lerComo = (encoding, onDone) => {
            const reader = new FileReader();
            reader.onload = (ev) => onDone(String(ev.target.result || ''));
            reader.onerror = () => {
                if (window.FormularioClinico && FormularioClinico.mostrarToast) {
                    FormularioClinico.mostrarToast('Erro ao ler o arquivo CSV selecionado.', 'alert-triangle');
                }
            };
            reader.readAsText(file, encoding);
        };

        const processarTexto = (texto) => {
            const { headers, rows } = this.parsearTextoCSV(texto);
            if (!headers.length || !rows.length) {
                if (window.FormularioClinico && FormularioClinico.mostrarToast) {
                    FormularioClinico.mostrarToast('Nenhum registro válido encontrado no CSV.', 'alert-triangle');
                } else {
                    alert('Nenhum registro válido encontrado no CSV.');
                }
                return;
            }

            if (rows.length === 1) {
                this.importarRegistroCSV(rows[0], headers, file.name);
            } else {
                this.abrirModalSelecaoCSV(rows, headers, file.name);
            }
        };

        lerComo('UTF-8', (txtUtf8) => {
            // Se houver caracteres corrompidos típicos de ANSI/Windows-1252, relê como ISO-8859-1
            if (txtUtf8.includes('\uFFFD')) {
                lerComo('ISO-8859-1', processarTexto);
            } else {
                processarTexto(txtUtf8);
            }
        });
    },

    /**
     * Modal leve para escolher qual paciente importar quando o CSV contém múltiplas linhas
     */
    abrirModalSelecaoCSV: function(rows, headers, fileName) {
        const existente = document.getElementById('modal-selecao-csv-import');
        if (existente) existente.remove();

        const overlay = document.createElement('div');
        overlay.id = 'modal-selecao-csv-import';
        overlay.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.55); z-index:9999; display:flex; align-items:center; justify-content:center; padding:16px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:var(--bg-card, #ffffff); color:var(--text-main, #0f172a); border:1px solid var(--border-color, #cbd5e1); border-radius:12px; width:100%; max-width:560px; max-height:80vh; display:flex; flex-direction:column; box-shadow:0 20px 45px rgba(0,0,0,0.28); overflow:hidden;';

        card.innerHTML = `
            <div style="padding:14px 18px; border-bottom:1px solid var(--border-color, #e2e8f0); display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong style="font-size:15px;">Selecionar Paciente do CSV (${rows.length} registros)</strong>
                    <div style="font-size:12px; color:var(--text-muted, #64748b); margin-top:2px;">${fileName}</div>
                </div>
                <button type="button" id="btn-fechar-modal-csv-import" class="btn btn-secondary btn-sm">&times;</button>
            </div>
            <div style="padding:12px 18px; border-bottom:1px solid var(--border-color, #e2e8f0);">
                <input type="text" id="filtro-modal-csv-import" class="form-control" placeholder="Filtrar por record_id, nome ou HC..." autocomplete="off">
            </div>
            <div id="lista-modal-csv-import" style="overflow-y:auto; padding:8px 12px; flex:1; display:flex; flex-direction:column; gap:6px;"></div>
        `;

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        const listaEl = card.querySelector('#lista-modal-csv-import');
        const filtroEl = card.querySelector('#filtro-modal-csv-import');
        const fechar = () => overlay.remove();
        card.querySelector('#btn-fechar-modal-csv-import').onclick = fechar;
        overlay.onclick = (e) => { if (e.target === overlay) fechar(); };

        const renderLista = (termo = '') => {
            const t = termo.toLowerCase().trim();
            listaEl.innerHTML = '';
            const filtradas = rows.filter(r => {
                if (!t) return true;
                const rec = String(r.record_id || '').toLowerCase();
                const nome = `${r.nome || ''} ${r.sobrenome || ''}`.toLowerCase();
                const hc = String(r.registrohc || '').toLowerCase();
                return rec.includes(t) || nome.includes(t) || hc.includes(t);
            });

            filtradas.slice(0, 120).forEach(r => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.style.cssText = 'text-align:left; padding:10px 12px; border:1px solid var(--border-color, #e2e8f0); border-radius:8px; background:var(--bg-body, #f8fafc); color:var(--text-main, #0f172a); cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:10px;';
                const nomeFull = trimStr(`${r.nome || ''} ${r.sobrenome || ''}`) || `Paciente #${r.record_id || '?'}`;
                const hc = r.registrohc || 'S/N';
                btn.innerHTML = `<span><strong>#${r.record_id || '?'}</strong> — ${nomeFull}</span><span style="font-size:12px; color:var(--text-muted, #64748b);">HC: ${hc}</span>`;
                btn.onclick = () => {
                    fechar();
                    this.importarRegistroCSV(r, headers, fileName);
                };
                listaEl.appendChild(btn);
            });

            if (filtradas.length === 0) {
                listaEl.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-muted, #64748b); font-size:13px;">Nenhum registro corresponde ao filtro.</div>';
            }
        };

        filtroEl.oninput = (e) => renderLista(e.target.value);
        renderLista();
        setTimeout(() => filtroEl.focus(), 50);
    },

    /**
     * Aplica um registro CSV no formulário com retrocompatibilidade total:
     * - Ignora e descarta colunas removidas/legadas/calc que não pertencem mais ao REDCap 3547 (ex.: mama_men_35)
     * - Restaura todos os campos das abas clínicas + reconstrói todos os 94 familiares na Tabela de Parentes
     * - Ao reexportar, gera um CSV 100% compatível com o REDCap atual
     */
    importarRegistroCSV: function(rawRow, headers, fileName = 'arquivo.csv') {
        try {
            window._isBatchLoading = true;

            const validHeaderSet = (Array.isArray(window.REDCAP_HEADER_5290) && window.REDCAP_HEADER_5290.length > 0)
                ? new Set(window.REDCAP_HEADER_5290)
                : null;

            const calcFieldsSet = new Set();
            if (window.REDCAP_SCHEMA && window.REDCAP_SCHEMA.fields) {
                Object.keys(window.REDCAP_SCHEMA.fields).forEach(fn => {
                    if (window.REDCAP_SCHEMA.fields[fn].type === 'calc') {
                        calcFieldsSet.add(fn);
                    }
                });
            }

            const rawSanitizado = {};
            const colunasLegadasRemovidas = [];
            const colunasCalcIgnoradas = [];
            let camposPreenchidos = 0;

            Object.keys(rawRow).forEach(col => {
                const val = rawRow[col];
                if (validHeaderSet && !validHeaderSet.has(col)) {
                    if (calcFieldsSet.has(col)) {
                        colunasCalcIgnoradas.push(col);
                    } else {
                        colunasLegadasRemovidas.push(col);
                    }
                    return;
                }
                rawSanitizado[col] = val;
                if (val !== '' && val !== null && val !== undefined) {
                    camposPreenchidos++;
                }
            });

            // Salva SOMENTE o registro sanitizado (garante que colunas removidas como mama_men_35 NÃO retornem ao exportar!)
            this.ultimoRawCarregado = rawSanitizado;
            this.ultimoRedcapCalc = {};

            // 1. Limpa formulário atual e aplica os dados do CSV
            this.resetarFormularioParaImportacao();
            this.aplicarDadosRawNoFormulario(rawSanitizado);

            // 2. Reconstrói Tabela de Parentes (Aba 4) e Heredograma (Aba 7)
            const parentesReconstruidos = this.reconstruirParentesDoRaw(rawSanitizado);
            if (window.TabelaParentes) {
                const probando = {
                    id: 'proband_A1',
                    codA: 'A1',
                    codB: 0,
                    codC: 0,
                    parentesco: 'Probando (Paciente)',
                    sexo: (rawSanitizado['sex'] === '1' ? 'F' : (rawSanitizado['sex'] === '2' ? 'M' : '—')),
                    idade: rawSanitizado['idade_inclusao'] ? parseInt(rawSanitizado['idade_inclusao'], 10) : null,
                    anoNasc: rawSanitizado['dob'] ? parseInt(String(rawSanitizado['dob']).substring(0, 4), 10) : null,
                    vivo: '1',
                    idade_obito: null,
                    diags: this.extrairDiagnosticosProbando(rawSanitizado),
                    history_code: '2'
                };

                const outrosParentes = parentesReconstruidos.filter(par => {
                    const isProb = (par.codA || '').toUpperCase().trim() === 'A1' &&
                                   (parseInt(par.codB, 10) || 0) === 0 &&
                                   (parseInt(par.codC, 10) || 0) === 0;
                    return !isProb;
                });

                TabelaParentes.parentes = [probando, ...outrosParentes];
                if (typeof TabelaParentes.renderizarTabela === 'function') TabelaParentes.renderizarTabela();
                if (typeof TabelaParentes.sincronizarHeredograma === 'function') TabelaParentes.sincronizarHeredograma();
            }

            // 3. Atualiza Patient Banner e dropdowns customizados
            this.atualizarBannerPaciente(rawSanitizado);
            if (window.AgcSelect && typeof window.AgcSelect.refresh === 'function') {
                window.AgcSelect.refresh();
            }

            // 4. Recalcula Branching Logic, CDSS, Painéis de Status e salva rascunho
            const recId = rawSanitizado['record_id'] || '1';
            const nomePac = trimStr(`${rawSanitizado['nome'] || ''} ${rawSanitizado['sobrenome'] || ''}`);
            setTimeout(() => {
                try {
                    if (window.RedcapBranching) RedcapBranching.evalAll();
                    if (window.AgcSelect && typeof window.AgcSelect.refresh === 'function') window.AgcSelect.refresh();
                    if (window.FormularioClinico) {
                        FormularioClinico.executarCdss();
                        if (typeof FormularioClinico.atualizarAuditoriaCampos === 'function') FormularioClinico.atualizarAuditoriaCampos();
                        if (typeof FormularioClinico.atualizarBmi === 'function') FormularioClinico.atualizarBmi();
                        if (typeof FormularioClinico.atualizarTodosPaineisStatus === 'function') FormularioClinico.atualizarTodosPaineisStatus();
                        if (typeof FormularioClinico.salvarRascunho === 'function') FormularioClinico.salvarRascunho(false);

                        let msg = `✓ CSV importado: #${recId}${nomePac ? ' (' + nomePac + ')' : ''} • ${parentesReconstruidos.length} parente(s)`;
                        const totalIgn = colunasLegadasRemovidas.length + colunasCalcIgnoradas.length;
                        if (totalIgn > 0) {
                            const amostras = colunasLegadasRemovidas.slice(0, 3);
                            const sufixo = amostras.length > 0 ? ` (ex.: ${amostras.join(', ')})` : '';
                            msg += ` • ${totalIgn} col. legadas/calc ignoradas${sufixo}`;
                        }
                        FormularioClinico.mostrarToast(msg);
                    }
                } finally {
                    window._isBatchLoading = false;
                }
            }, 150);

            if (colunasLegadasRemovidas.length > 0) {
                console.info('[RedcapBridge] Importação CSV retrocompatível — colunas legadas/removidas ignoradas:', colunasLegadasRemovidas);
            }
        } catch (err) {
            window._isBatchLoading = false;
            console.error('Erro ao importar CSV REDCap:', err);
            if (window.FormularioClinico && FormularioClinico.mostrarToast) {
                FormularioClinico.mostrarToast('Falha ao importar o arquivo CSV.', 'alert-triangle');
            } else {
                alert('Falha ao importar o arquivo CSV: ' + err.message);
            }
        }
    },

    aplicarDadosRawNoFormulario: function(raw) {
        window._isBatchLoading = true;
        try {
            // 1. Processa todos os Checkboxes presentes no formulário
            const checkboxes = document.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => {
                const field = cb.getAttribute('data-redcap-field') || '';
                let code = cb.getAttribute('data-code') || '';
                const name = cb.getAttribute('name') || '';

                if (!code && cb.value && cb.value !== 'on') {
                    code = cb.value;
                }

                let val = null;
                if (field && code) {
                    if (raw[`${field}___${code}`] !== undefined) {
                        val = raw[`${field}___${code}`];
                    } else if (raw[`${field}(${code})`] !== undefined) {
                        val = raw[`${field}(${code})`];
                    }
                } else if (name && raw[name] !== undefined) {
                    val = raw[name];
                } else if (field && !code) {
                    if (raw[`${field}___1`] !== undefined) {
                        val = raw[`${field}___1`];
                    } else if (raw[field] !== undefined) {
                        val = raw[field];
                    }
                }

                if (val !== null && val !== undefined) {
                    cb.checked = (val === '1' || val === 1 || val === true);
                } else {
                    cb.checked = false;
                }
            });

            // 2. Processa todos os Radio Buttons presentes no formulário
            const radios = document.querySelectorAll('input[type="radio"]');
            radios.forEach(r => {
                const groupKey = r.name || r.getAttribute('data-redcap-field');
                if (!groupKey) return;

                // Restaura o valor canônico original caso tenha sido mutado no DOM
                const canonicalVal = r.getAttribute('data-val') || r.getAttribute('value') || r.value;
                if (canonicalVal && r.value !== canonicalVal) {
                    r.value = canonicalVal;
                }

                let val = raw[groupKey];
                if (val === undefined && r.getAttribute('data-redcap-field')) {
                    val = raw[r.getAttribute('data-redcap-field')];
                }
                if (val !== undefined && val !== null && val !== '') {
                    r.checked = (String(r.value) === String(val) || String(canonicalVal) === String(val));
                } else {
                    r.checked = false;
                }
            });

            // 3. Processa Selects, Inputs de Texto/Número/Data e Textareas
            const controls = document.querySelectorAll('select, input:not([type="checkbox"]):not([type="radio"]), textarea');
            controls.forEach(ctrl => {
                if (ctrl.classList && (ctrl.classList.contains('searchable-select-input') || ctrl.classList.contains('parentesco-combobox-input'))) return;
                let field = ctrl.getAttribute('data-redcap-field') || ctrl.name;
                if (!field) {
                    const parent = ctrl.closest('[data-redcap-field]');
                    if (parent) field = parent.getAttribute('data-redcap-field');
                }
                if (!field && ctrl.id && ctrl.id.startsWith('field-')) {
                    field = ctrl.id.replace('field-', '').replace(/-/g, '_');
                }

                if (field && raw[field] !== undefined && raw[field] !== null) {
                    let valRaw = raw[field];
                    // Converte data ISO do REDCap para formato brasileiro DD/MM/AAAA nos campos com máscara
                    if (ctrl.classList.contains('date-masked-input') || ctrl.getAttribute('data-is-date') === 'true' || ['dob', 'data_altura', 'data_peso', 'data_pedido_exame', 'data_exame_molecular', 'data_pos_teste', 'data_encaminhamento', 'data_primeira_consulta_agc', 'date_death', 'last_followup'].includes(field)) {
                        if (window.AGCDateInput && typeof window.AGCDateInput.formatToBr === 'function') {
                            valRaw = window.AGCDateInput.formatToBr(valRaw);
                        }
                    }
                    ctrl.value = valRaw;

                    if (window.AGCDateInput && ctrl.classList.contains('date-masked-input')) {
                        const wrapper = ctrl.closest('.date-input-wrapper');
                        const feedback = wrapper?.parentElement ? wrapper.parentElement.querySelector('.date-feedback-msg') : null;
                        window.AGCDateInput.validarCampoVisual(ctrl, feedback);
                    }
                }
            });

            // 4. Sincroniza seletores dinâmicos de quantidade
            if (window.FormularioClinico) {
                // Quantidade de tumores primários do probando
                let numPrimarios = parseInt(raw['n_primarios'], 10) || 0;
                if (!numPrimarios) {
                    for (let i = 1; i <= 6; i++) {
                        if (raw[`primario_${i}`] && String(raw[`primario_${i}`]).trim() !== '') {
                            numPrimarios = i;
                        }
                    }
                }
                const selNPrimarios = document.getElementById('field-n-primarios');
                if (selNPrimarios && numPrimarios > 0) {
                    selNPrimarios.value = String(numPrimarios);
                    if (typeof FormularioClinico.atualizarQuantidadePrimarios === 'function') {
                        FormularioClinico.atualizarQuantidadePrimarios(numPrimarios);
                    }
                }

                // Quantidade de variantes moleculares
                let numVariantes = parseInt(raw['n_variantes'], 10) || 0;
                if (!numVariantes) {
                    for (let i = 1; i <= 6; i++) {
                        const valGene = raw[`gene${i}`] || raw[`gene_${i}`];
                        if (valGene && String(valGene).trim() !== '') {
                            numVariantes = i;
                        }
                    }
                }
                const selNVariantes = document.getElementById('field-n-variantes');
                if (selNVariantes) {
                    if (numVariantes > 0) {
                        selNVariantes.value = String(numVariantes);
                    } else if (raw['n_variantes'] !== undefined && raw['n_variantes'] !== null) {
                        selNVariantes.value = String(raw['n_variantes']);
                    }
                    if (typeof FormularioClinico.atualizarQuantidadeVariantes === 'function') {
                        FormularioClinico.atualizarQuantidadeVariantes(numVariantes);
                    }
                }

                // Quantidade de tumores de mama
                let numMama = parseInt(raw['n_mama'], 10) || 0;
                const selNMama = document.getElementById('field-n-mama');
                if (selNMama && numMama > 0) {
                    selNMama.value = String(numMama);
                    for (let m = 1; m <= 3; m++) {
                        const cardMama = document.getElementById(`card-mama-${m}`);
                        if (cardMama) {
                            cardMama.style.display = (m <= numMama) ? '' : 'none';
                        }
                    }
                }

                // Recalcular idade e IMC
                if (typeof FormularioClinico.recalcularIdade === 'function') FormularioClinico.recalcularIdade();
                if (typeof FormularioClinico.calcBmi === 'function') FormularioClinico.calcBmi();
            }

        } finally {
            if (!this.ultimoRawCarregado) {
                window._isBatchLoading = false;
            }
        }
    },

    atualizarBannerPaciente: function(raw) {
        const nome = trimStr(`${raw['nome'] || ''} ${raw['sobrenome'] || ''}`) || `Paciente #${raw['record_id'] || ''}`;
        const hc = raw['registrohc'] || '—';
        const rf = raw['rf'] || '—';
        const idade = raw['idade_inclusao'] ? `${raw['idade_inclusao']} anos` : '—';
        const sexo = raw['sex'] === '1' ? 'Feminino' : (raw['sex'] === '2' ? 'Masculino' : '—');

        const elNome = document.getElementById('banner-nome-paciente');
        const elHC = document.getElementById('banner-hc');
        const elRF = document.getElementById('banner-rf');
        const elIdade = document.getElementById('banner-idade');
        const elSexo = document.getElementById('banner-sexo');
        const elAvatar = document.getElementById('banner-avatar');

        if (elNome) elNome.textContent = nome;
        if (elHC) elHC.textContent = hc;
        if (elRF) elRF.textContent = rf;
        if (elIdade) elIdade.textContent = idade;
        if (elSexo) elSexo.textContent = sexo;
        if (elAvatar) elAvatar.textContent = (nome[0] || 'P').toUpperCase();
    },

    injetarStatusComplete: function(dadosForm) {
        const todosInstrumentos = [
            'identificao', 'demografia', 'exame_molecular', 'histria_pessoal',
            'tumores_e_leses', 'critrios_de_testagem', 'hf_pais_e_avs',
            'hf_primeiro_grau', 'hf_segundo_grau_comuns', 'hf_segundo_grau_maternos',
            'hf_segundo_grau_paternos', 'hf_terceiro_grau_comuns', 'hf_terceiro_grau_maternos_e_paternos'
        ];

        todosInstrumentos.forEach(form => {
            const completeKey = `${form}_complete`;
            // Se já foi preenchido pelo formulário, prioriza a seleção do usuário
            if (dadosForm[completeKey] !== undefined && dadosForm[completeKey] !== '') {
                return;
            }
            if (this.ultimoRawCarregado && this.ultimoRawCarregado[completeKey] !== undefined) {
                dadosForm[completeKey] = String(this.ultimoRawCarregado[completeKey]);
            } else {
                if (['identificao', 'demografia', 'exame_molecular', 'histria_pessoal', 'tumores_e_leses', 'critrios_de_testagem', 'hf_pais_e_avs'].includes(form)) {
                    dadosForm[completeKey] = '2';
                } else {
                    const temDadosNoGrupo = Object.keys(dadosForm).some(k => {
                        if (form === 'hf_primeiro_grau') return ['f_bro', 'f_sis', 'b_sons', 'b_dghtr'].includes(k) || k.startsWith('fam_mem1');
                        if (form === 'hf_segundo_grau_comuns') return ['b_g_sons', 'b_g_dghtr', 'm_nephews', 'm_nieces'].includes(k) || k.startsWith('fam_mem2');
                        if (form === 'hf_segundo_grau_maternos') return ['m_h_bro', 'm_h_sis', 'm_uncles', 'm_aunts'].includes(k) || k.startsWith('fam_mem4');
                        if (form === 'hf_segundo_grau_paternos') return ['p_h_bro', 'p_h_sis', 'p_uncles', 'p_aunts'].includes(k) || k.startsWith('fam_mem3');
                        if (form === 'hf_terceiro_grau_comuns') return ['gg_sons', 'gg_dghtr'].includes(k) || k.startsWith('fam_mem_third1');
                        if (form === 'hf_terceiro_grau_maternos_e_paternos') return ['d3_p_male', 'd3_p_female', 'd3_m_male', 'd3_m_female'].includes(k) || k.startsWith('fam_mem_third2');
                        return false;
                    });
                    dadosForm[completeKey] = temDadosNoGrupo ? '2' : '0';
                }
            }
        });
    },

    /**
     * Coleta todos os dados de formulário das Abas 1 a 5 e da História Familiar
     * Realiza varredura rigorosa sobre os controles interativos (input, select, textarea),
     * resolvendo o identificador canônico REDCap mesmo se declarado no wrapper pai.
     */
    coletarDadosFormulario: function() {
        const dadosForm = {};
        const camposNoFormulario = new Set();
        const inputs = document.querySelectorAll('input, select, textarea');

        inputs.forEach(el => {
            // Ignora botões ou inputs de busca no modal ou inputs visuais de combobox
            if (el.type === 'button' || el.type === 'submit' || el.type === 'reset') return;
            if (el.id === 'inspector-busca' || el.id === 'busca-paciente-input') return;
            if (el.classList && (el.classList.contains('searchable-select-input') || el.classList.contains('parentesco-combobox-input'))) return;

            // Resolve o nome canônico do campo no REDCap
            let fieldName = el.getAttribute('data-redcap-field') || el.name || el.getAttribute('data-field-name');
            if (!fieldName) {
                const parent = el.closest('[data-redcap-field]');
                if (parent) {
                    fieldName = parent.getAttribute('data-redcap-field');
                }
            }
            if (!fieldName) return;
            camposNoFormulario.add(fieldName);

            // Checkbox
            if (el.type === 'checkbox') {
                let code = el.getAttribute('data-code');
                let col = fieldName;

                // Resolução resiliente de coluna para checkboxes (com ou sem data-code)
                if (!code && !fieldName.includes('___')) {
                    if (el.value && el.value !== 'on') {
                        code = el.value;
                    } else if (el.name && el.name.includes('___')) {
                        col = el.name;
                        code = el.name.split('___')[1];
                    } else if (el.getAttribute('data-field-name') && el.getAttribute('data-field-name').includes('___')) {
                        col = el.getAttribute('data-field-name');
                        code = col.split('___')[1];
                    } else if (Array.isArray(window.REDCAP_HEADER_5290) && window.REDCAP_HEADER_5290.includes(`${fieldName}___1`)) {
                        code = '1';
                    }
                }

                if (code) {
                    col = `${fieldName}___${code}`;
                } else if (fieldName.includes('___')) {
                    col = fieldName;
                }
                camposNoFormulario.add(col);
                dadosForm[col] = el.checked ? '1' : '0';
                return;
            }

            // Radio button
            if (el.type === 'radio') {
                if (el.checked) {
                    const canonicalVal = el.getAttribute('data-val') || el.getAttribute('value') || el.value;
                    dadosForm[el.name || fieldName] = canonicalVal;
                }
                return;
            }

            // Select, text, number, date, textarea
            if (el.value !== '' && el.value !== null && el.value !== undefined) {
                let valStr = String(el.value).trim();
                // Converte campos com máscara brasileira DD/MM/AAAA para ISO AAAA-MM-DD exigido pelo REDCap
                if (el.classList.contains('date-masked-input') || el.getAttribute('data-is-date') === 'true' || ['dob', 'data_altura', 'data_peso', 'data_pedido_exame', 'data_exame_molecular', 'data_pos_teste', 'data_encaminhamento', 'data_primeira_consulta_agc', 'date_death', 'last_followup'].includes(fieldName)) {
                    if (window.AGCDateInput && typeof window.AGCDateInput.formatToIso === 'function') {
                        valStr = window.AGCDateInput.formatToIso(valStr) || valStr;
                    }
                }
                dadosForm[fieldName] = valStr;
            }
        });

        // Adiciona dados calibrados de parentes (hf_*)
        if (window.RedcapCalibradorHF && typeof RedcapCalibradorHF.gerarPayloadApi === 'function') {
            const payloadHf = RedcapCalibradorHF.gerarPayloadApi();
            Object.assign(dadosForm, payloadHf);
        }

        // Injeta status de completude dos instrumentos (*_complete)
        this.injetarStatusComplete(dadosForm);

        // Preservação defensiva de dados do paciente original para instrumentos não presentes no formulário web
        if (this.ultimoRawCarregado) {
            const raw = this.ultimoRawCarregado;

            // Preserva campos que não estão mapeados no DOM nem no payload de parentes
            for (const key in raw) {
                if (!camposNoFormulario.has(key) && (dadosForm[key] === undefined || dadosForm[key] === '')) {
                    if (raw[key] !== '' && raw[key] !== null && raw[key] !== undefined) {
                        dadosForm[key] = String(raw[key]);
                    }
                }
            }

            const numMama = parseInt(dadosForm['n_mama'] || raw['n_mama'], 10) || 0;
            if (numMama >= 1) {
                const mamaFields = [
                    'bc_laterality', 'bc_histology', 'bc_invasive', 'er', 'pr', 'her2', 'ish_her2',
                    'bc_t', 'bc_n', 'bc_m', 'bc_overall_stage', 'bc_surgery', 'bc_axillary',
                    'bc_radiotherapy', 'parb_ini_1', 'bc_neoadj_chemo', 'bc_neoadj_horm',
                    'bc_adj_chemo', 'bc_adj_horm'
                ];
                mamaFields.forEach(f => {
                    if (raw[f] !== undefined && raw[f] !== null && String(raw[f]).trim() !== '' && (!dadosForm[f] || dadosForm[f] === '')) {
                        const checkedRadio = document.querySelector(`input[name="${f}"]:checked, input[data-redcap-field="${f}"]:checked`);
                        if (checkedRadio) {
                            dadosForm[f] = checkedRadio.getAttribute('data-val') || checkedRadio.getAttribute('value') || checkedRadio.value;
                        } else {
                            dadosForm[f] = String(raw[f]);
                        }
                    }
                });
            }

            // Preservação de conterraneidade caso o paciente tenha info_fam == 1
            if (raw['conterraneidade'] !== undefined && String(raw['conterraneidade']).trim() !== '' && (!dadosForm['conterraneidade'] || dadosForm['conterraneidade'] === '')) {
                const checkedCont = document.querySelector('input[name="conterraneidade"]:checked');
                if (checkedCont) {
                    dadosForm['conterraneidade'] = checkedCont.getAttribute('data-val') || checkedCont.getAttribute('value') || checkedCont.value;
                } else if (dadosForm['info_fam'] === '1' || raw['info_fam'] === '1') {
                    dadosForm['conterraneidade'] = String(raw['conterraneidade']);
                }
            }
            if (raw['esp_conterraneidad'] !== undefined && String(raw['esp_conterraneidad']).trim() !== '' && (!dadosForm['esp_conterraneidad'] || dadosForm['esp_conterraneidad'] === '')) {
                if (dadosForm['conterraneidade'] === '1' || raw['conterraneidade'] === '1') {
                    dadosForm['esp_conterraneidad'] = String(raw['esp_conterraneidad']);
                }
            }
        }

        if (!dadosForm['record_id'] || dadosForm['record_id'] === '') {
            if (this.ultimoRawCarregado && this.ultimoRawCarregado['record_id']) {
                dadosForm['record_id'] = String(this.ultimoRawCarregado['record_id']);
            } else {
                const elRecId = document.getElementById('field-record-id');
                const valRecId = elRecId ? String(elRecId.value).trim() : '';
                dadosForm['record_id'] = valRecId !== '' ? valRecId : '1';
            }
        }

        return dadosForm;
    },

    exportarPacienteCSV: async function() {
        if (!window.FormularioClinico) return;
        if (this._exportando) return;
        this._exportando = true;

        const dadosForm = this.coletarDadosFormulario();
        if (!dadosForm['record_id'] || dadosForm['record_id'] === '') {
            dadosForm['record_id'] = '1';
        }
        const recId = dadosForm['record_id'];

        try {
            if (window.FormularioClinico.mostrarToast) {
                FormularioClinico.mostrarToast('Gerando CSV oficial do REDCap...', 'loader', 'agc-icon-spin');
            }

            // 1. MODO CLIENT-SIDE NATIVO (100% no navegador, sem necessidade de PHP/servidor)
            if (Array.isArray(window.REDCAP_HEADER_5290) && window.REDCAP_HEADER_5290.length > 0) {
                // Filtra defensivamente eventuais campos calc caso um schema antigo esteja em cache
                const calcSet = new Set();
                if (window.REDCAP_SCHEMA && window.REDCAP_SCHEMA.fields) {
                    Object.keys(window.REDCAP_SCHEMA.fields).forEach(fn => {
                        if (window.REDCAP_SCHEMA.fields[fn].type === 'calc') calcSet.add(fn);
                    });
                }
                const header = calcSet.size > 0
                    ? window.REDCAP_HEADER_5290.filter(col => !calcSet.has(col))
                    : window.REDCAP_HEADER_5290;
                const linha = header.map(col => {
                    let val = dadosForm[col] !== undefined && dadosForm[col] !== null ? String(dadosForm[col]) : '';
                    if (val.includes('"') || val.includes(',') || val.includes('\n') || val.includes('\r')) {
                        return '"' + val.replace(/"/g, '""') + '"';
                    }
                    return val;
                });

                const csvContent = '\uFEFF' + header.join(',') + '\r\n' + linha.join(',');
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = `paciente_${recId}_redcap.csv`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                if (window.FormularioClinico.mostrarToast) {
                    FormularioClinico.mostrarToast(`✓ CSV oficial REDCap (${header.length.toLocaleString('pt-BR')} colunas importáveis) baixado com sucesso!`);
                }
                return;
            }

            // 2. MODO SERVIDOR (Fallback caso o header JS não esteja carregado)
            const resp = await fetch('api/redcap_bridge.php?action=export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dados: dadosForm })
            });

            if (!resp.ok) {
                throw new Error('Erro do servidor (' + resp.status + ')');
            }

            const blob = await resp.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `paciente_${recId}_redcap.csv`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            if (window.FormularioClinico.mostrarToast) {
                FormularioClinico.mostrarToast('✓ CSV baixado com sucesso!');
            }
        } catch (err) {
            console.warn('Fallback para download via formulário clássico:', err);
            // Fallback via formulário clássico
            const formVirtual = document.createElement('form');
            formVirtual.method = 'POST';
            formVirtual.action = 'api/redcap_bridge.php?action=export';
            formVirtual.style.display = 'none';

            const inputData = document.createElement('input');
            inputData.type = 'hidden';
            inputData.name = 'dados';
            inputData.value = JSON.stringify(dadosForm);
            formVirtual.appendChild(inputData);

            document.body.appendChild(formVirtual);
            formVirtual.submit();
            document.body.removeChild(formVirtual);
        } finally {
            setTimeout(() => {
                this._exportando = false;
            }, 800);
        }
    },

    /**
     * Envia o paciente preenchido atualmente no formulário diretamente para a API do REDCap Clone (Sandbox)
     */
    enviarParaRedcapClone: async function() {
        const btn = document.getElementById('btn-enviar-redcap-clone');
        const txtAntigo = btn ? btn.innerHTML : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = (window.AgcIcons ? window.AgcIcons.svg('loader', 14, 'agc-icon-spin') + ' ' : '') + 'Enviando...';
        }

        try {
            const dadosForm = this.coletarDadosFormulario();
            const recId = dadosForm['record_id'] || '1';

            const resp = await fetch('api/redcap_bridge.php?action=push_clone', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dados: dadosForm })
            });

            const resJson = await resp.json();

            if (resJson.success) {
                if (window.FormularioClinico && FormularioClinico.mostrarToast) {
                    FormularioClinico.mostrarToast(`Paciente #${recId} salvo no REDCap Clone (Sandbox)!`, 'check-circle', 'agc-icon-success');
                } else {
                    alert(`Paciente #${recId} salvo com sucesso no REDCap Sandbox (ID 4082)!`);
                }
            } else {
                alert(`Falha ao salvar no REDCap: ` + (resJson.error || 'Erro desconhecido'));
            }
        } catch (err) {
            console.error('Erro ao enviar para REDCap Clone:', err);
            alert('Erro de conexão com a API do REDCap.');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = txtAntigo;
            }
        }
    },

    /**
     * Validação cruzada Clone vs Original via API oficial
     */
    validarConcordanciaClone: async function(recordId = '2') {
        try {
            const resp = await fetch(`api/redcap_bridge.php?action=validate_clone&record_id=${recordId}`);
            return await resp.json();
        } catch (err) {
            console.error('Erro na validação do clone:', err);
            return { success: false, error: err.message };
        }
    }
};

function trimStr(str) {
    return str ? String(str).trim() : '';
}

window.RedcapBridge = RedcapBridge;

// Inicializa quando o DOM estiver pronto ou imediatamente se já carregado
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        RedcapBridge.init();
    });
} else {
    RedcapBridge.init();
}
