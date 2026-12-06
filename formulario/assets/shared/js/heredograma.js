/**
 * Motor de Renderização de Heredogramas Clínicos em SVG (Engine Relacional de Famílias Nucleares em Grid)
 * FMRP-USP - Ambulatório de Aconselhamento Genético do Câncer (AGC)
 * 
 * Arquitetura:
 * 1. Estrutura de Grid Ortogonal (Células discretas: 1 indivíduo/cônjuge por célula)
 * 2. Motor Relacional de Famílias Nucleares (Parentes pareados com cônjuges; descendências diretas sob os casais)
 * 3. Fatiamento Trigonométrico em Pizza (Mulheres) e Vertical em Listras (Homens) para múltiplos tumores
 * 4. Convenções Clínicas: Traço diagonal de luto (/), Idade de falecimento, Seta e Genes do Probando
 * 5. Visão Dupla: Agrupada (com contador central e rótulo contíguo) vs. Expandida
 * 6. Controle de Grade em 3 Estados: Completa, Apenas Linhas e Oculta
 * 7. Navegação e Interatividade: Pan suave, Zoom (botões e roda do mouse), Auto-Fit de tela cheia
 * 8. Exportação em Alta Resolução (300 DPI): PNG via html2canvas e PDF A4 Paisagem via jsPDF
 */

const HeredogramaEngine = {
    containerElement: null,
    stageElement: null,
    dadosParentesAtuais: [],
    membrosCalculados: {},
    conexoesCalculadas: [],
    visaoAtual: 'exp', // 'exp' (Expandida) | 'agr' (Agrupada)
    estadoGrade: 3,    // 1: Completa | 2: Apenas Linhas | 3: Oculta (Padrão: Oculta)
    modoRotulos: 'A',  // 'A': Completo | 'B': Só Diagnósticos | 'C': Só Parentesco | 'D': Limpo

    // Configurações Métricas da Grade
    colWidth: 135,
    gridStartX: 80,
    gridStartY: 60,
    rowHeights: {
        1: 120, // Linha 1: Bisavós
        2: 40,  // Linha 2: Conectores Bisavós -> Avós
        3: 120, // Linha 3: Avós e Tios-Avós
        4: 40,  // Linha 4: Conectores Avós -> Pais e Tios
        5: 120, // Linha 5: Pais, Tios, Meios-Tios, Madrasta, Padrasto
        6: 40,  // Linha 6: Conectores Pais -> Meios-Irmãos
        7: 120, // Linha 7: Meios-Irmãos
        8: 40,  // Linha 8: Conectores Pais -> Irmãos e Probando
        9: 140, // Linha 9: Probando, Irmãos com Cônjuges, Primos
        10: 40, // Linha 10: Conectores Casais -> Filhos e Sobrinhos
        11: 140,// Linha 11: Filhos com Cônjuges, Sobrinhos
        12: 40, // Linha 12: Conectores Filhos -> Netos
        13: 140,// Linha 13: Netos com Cônjuges, Sobrinhos-Netos
        14: 40, // Linha 14: Conectores Netos -> Bisnetos
        15: 140 // Linha 15: Bisnetos
    },

    // Estado do Zoom e Pan
    zoom: 1.0,
    panX: 40,
    panY: 20,
    isPanning: false,
    startPanX: 0,
    startPanY: 0,

    // Paleta Clínica Padronizada Oficial (alinhada com REDCap e presets.js)
    // Cores curadas com separação perceptual máxima para evitar repetições visuais na legenda
    paletaCoresOficial: {
        "Câncer de Mama": "#0284c7",           // Azul Celeste / Sky Blue
        "Câncer de Cólon": "#d97706",          // Âmbar / Laranja Queimado
        "Câncer de Ovário": "#059669",         // Verde Esmeralda Profundo
        "Câncer de Endométrio": "#ec4899",      // Rosa Choque / Magenta Vivo
        "Câncer de Próstata": "#6366f1",       // Índigo / Violeta Azulado
        "Câncer de Rim": "#06b6d4",            // Ciano / Aqua Brilhante
        "Câncer Gástrico": "#84cc16",          // Verde Limão / Lime
        "Câncer de Pâncreas": "#f97316",       // Tangerina / Laranja Vibrante
        "Câncer de Pulmão": "#64748b",         // Cinza Aço / Slate
        "Melanoma": "#0f172a",                 // Preto Grafite / Carvão
        "Tumor de SNC (Sistema Nervoso Central)": "#dc2626", // Vermelho Puro (O único vermelho principal)
        "Sarcoma de Partes Moles": "#a855f7",  // Roxo / Púrpura Intenso
        "Osteossarcoma": "#eab308",            // Amarelo Ouro / Dourado
        "Carcinoma Adrenocortical": "#78350f", // Castanho Chocolate / Bronze
        "Linfoma ou Leucemia": "#14b8a6",      // Menta / Verde Petróleo Claro
        "Câncer de Intestino Delgado": "#fb923c", // Pêssego / Coral Quente
        "Carcinoma Urotelial": "#1d4ed8",      // Azul Real / Cobalto
        "Carcinoma / Adenoma Sebáceo": "#f43f5e", // Carmesim / Cereja
        "Câncer de Vias Biliares": "#ca8a04",  // Amarelo Mostarda / Ocre
        "Queratoacantoma": "#fda4af",          // Salmão / Rosa Claro
        "Câncer Epitelial de Peritônio/Tuba Uterina Confirmado": "#166534", // Verde Floresta Escuro
        "Diagnóstico de Síndrome de Cowden": "#0e7490", // Azul Petróleo Profundo
        "Diagnóstico de Síndrome de Bannayan-Riley-Ruvalcaba": "#c084fc", // Lavanda / Orquídea
        "Diagnóstico de Síndrome de Polipose Juvenil": "#9a3412", // Terracota
        "Diagnóstico de Síndrome de Peutz-Jeghers": "#3f6212", // Verde Oliva
        "Diagnóstico de Síndrome de von Hippel-Lindau (VHL)": "#312e81", // Azul Marinho Noturno
        "Outro": "#737373",                    // Cinza Neutro
        "Outro câncer": "#737373"              // Cinza Neutro
    },

    // Paleta Estendida de Fallback com alta distinção perceptual (Kelly's / Glasbey / ColorBrewer)
    paletaCoresEstendida: [
        '#0284c7', '#dc2626', '#059669', '#eab308', '#a855f7',
        '#f97316', '#06b6d4', '#ec4899', '#84cc16', '#78350f',
        '#6366f1', '#0f172a', '#64748b', '#14b8a6', '#fb923c',
        '#1d4ed8', '#f43f5e', '#ca8a04', '#166534', '#c084fc',
        '#9a3412', '#0e7490', '#3f6212', '#312e81', '#db2777',
        '#22c55e', '#3b82f6', '#f472b6', '#a3e635', '#be123c',
        '#475569', '#854d0e', '#a16207', '#4f46e5', '#6b7280'
    ],
    mapaCoresDiagnosticos: {},
    mapaRotulosDiagnosticos: {},

    init: function(containerId) {
        this.containerElement = document.getElementById(containerId);
        if (!this.containerElement) return;

        // Limpa e cria o stage interno de pan/zoom se não existir
        this.containerElement.innerHTML = '';
        this.stageElement = document.createElement('div');
        this.stageElement.id = 'pedigree-pan-zoom-stage';
        this.stageElement.style.transformOrigin = '0 0';
        this.stageElement.style.position = 'absolute';
        this.stageElement.style.top = '0';
        this.stageElement.style.left = '0';
        this.containerElement.appendChild(this.stageElement);

        this.registrarEventosMouse();
    },

    registrarEventosMouse: function() {
        const c = this.containerElement;
        if (!c) return;

        c.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
            this.isPanning = true;
            this.startPanX = e.clientX - this.panX;
            this.startPanY = e.clientY - this.panY;
            c.style.cursor = 'grabbing';
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isPanning) return;
            this.panX = e.clientX - this.startPanX;
            this.panY = e.clientY - this.startPanY;
            this.aplicarTransformacao();
        });

        window.addEventListener('mouseup', () => {
            this.isPanning = false;
            c.style.cursor = 'grab';
        });

        c.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.06 : 0.06;
            this.zoom = Math.max(0.15, Math.min(2.5, this.zoom + delta));
            this.aplicarTransformacao();
        }, { passive: false });
    },

    aplicarTransformacao: function() {
        if (!this.stageElement) return;
        this.stageElement.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
        const zoomBadge = document.getElementById('zoom-percentage');
        if (zoomBadge) {
            zoomBadge.textContent = `${Math.round(this.zoom * 100)}%`;
        }
    },

    // ==========================================
    // NORMALIZAÇÃO E LIMPEZA DE TEXTO CLÍNICO
    // ==========================================
    getLetraColunaExcel: function(colIndex) {
        let letters = '';
        while (colIndex > 0) {
            const modulo = (colIndex - 1) % 26;
            letters = String.fromCharCode(65 + modulo) + letters;
            colIndex = Math.floor((colIndex - modulo) / 26);
        }
        return letters;
    },

    quebrarTexto: function(texto, maxLen = 18) {
        if (!texto || texto.length <= maxLen) return [texto || ''];
        const words = texto.split(' ');
        const lines = [];
        let currentLine = '';
        words.forEach(word => {
            if ((currentLine + ' ' + word).trim().length <= maxLen) {
                currentLine = (currentLine + ' ' + word).trim();
            } else {
                if (currentLine) lines.push(currentLine);
                currentLine = word;
            }
        });
        if (currentLine) lines.push(currentLine);
        return lines;
    },

    limparNomeDiagnostico: function(texto) {
        if (!texto) return null;
        const t = texto.trim();
        if (t === '' || t === 'Afetado' || t === 'Histórico desc.' || t === 'Sem histórico' || t === 'Não afetado') return null;
        if (t.toLowerCase().includes('(inf.)') || t.toLowerCase().includes('cônjuge') || t.toLowerCase().includes('madrasta') || t.toLowerCase().includes('padrasto')) return null;

        let clean = t.replace(/^DX\s+/i, '');
        clean = clean.replace(/,\s*(idade\s+desc(\.|onhecida)?|id\.\s*desc\.?|desc(\.|onhecid[ao])?|(\[?\?+\]?|\d+)\s*(a|anos)?|\?+)\s*$/iu, '');
        clean = clean.replace(/\s+/g, ' ').trim();
        return clean.length > 0 ? clean : null;
    },

    /**
     * Calcula a distância perceptual de cores no espaço aproximado CIELAB (fórmula Redmean).
     * Retorna valores de 0 (cores idênticas) a ~765 (preto vs branco).
     * Valores < 75 indicam cores que os olhos humanos confundem facilmente em símbolos pequenos de heredograma.
     */
    calcularDistanciaCor: function(hex1, hex2) {
        if (!hex1 || !hex2) return 999;
        const parseColor = (c) => {
            let str = String(c).trim();
            if (str.startsWith('hsl')) {
                const match = str.match(/hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)/i);
                if (match) {
                    const h = parseFloat(match[1]) / 360;
                    const s = parseFloat(match[2]) / 100;
                    const l = parseFloat(match[3]) / 100;
                    let r, g, b;
                    if (s === 0) {
                        r = g = b = l;
                    } else {
                        const hue2rgb = (p, q, t) => {
                            if (t < 0) t += 1;
                            if (t > 1) t -= 1;
                            if (t < 1/6) return p + (q - p) * 6 * t;
                            if (t < 1/2) return q;
                            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                            return p;
                        };
                        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
                        const p = 2 * l - q;
                        r = hue2rgb(p, q, h + 1/3);
                        g = hue2rgb(p, q, h);
                        b = hue2rgb(p, q, h - 1/3);
                    }
                    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
                }
                return { r: 128, g: 128, b: 128 };
            }
            str = str.replace('#', '');
            if (str.length === 3) str = str.split('').map(ch => ch + ch).join('');
            const n = parseInt(str, 16);
            if (isNaN(n)) return { r: 128, g: 128, b: 128 };
            return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
        };
        const c1 = parseColor(hex1);
        const c2 = parseColor(hex2);
        const rbar = (c1.r + c2.r) / 2;
        const dr = c1.r - c2.r;
        const dg = c1.g - c2.g;
        const db = c1.b - c2.b;
        return Math.sqrt((2 + rbar / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rbar) / 256) * db * db);
    },

    /**
     * Verifica se uma cor candidata possui separação perceptual suficiente (Delta-E >= limiar)
     * de todas as cores já atribuídas neste heredograma.
     */
    corEhSuficientementeDistinta: function(corCandidata, coresAtribuidas, limiarMinimo = 75) {
        if (!coresAtribuidas || coresAtribuidas.length === 0) return true;
        for (let i = 0; i < coresAtribuidas.length; i++) {
            const corExistente = coresAtribuidas[i];
            const d = this.calcularDistanciaCor(corCandidata, corExistente);
            if (d < limiarMinimo) {
                return false;
            }
        }
        return true;
    },

    obterCorDiagnostico: function(nomePuro) {
        if (!nomePuro) return 'white';

        // Normalização de sinônimos/aliases para a nomenclatura oficial REDCap
        const nomeCanonico = (typeof normalizarNomeTumor === 'function')
            ? normalizarNomeTumor(nomePuro)
            : nomePuro;
        const norm = (nomeCanonico || nomePuro).toLowerCase().trim();

        // Se este diagnóstico já possui cor atribuída nesta renderização, reutiliza
        if (this.mapaCoresDiagnosticos[norm]) {
            return this.mapaCoresDiagnosticos[norm];
        }

        // Conjunto de cores já em uso neste heredograma para blindar contra repetições
        const coresEmUso = Object.values(this.mapaCoresDiagnosticos);

        // 1. Prioridade 1: Tabela Oficial PALETA_CORES_TUMORES
        const paletaOficial = (typeof PALETA_CORES_TUMORES !== 'undefined')
            ? PALETA_CORES_TUMORES
            : (typeof window !== 'undefined' && window.PALETA_CORES_TUMORES)
                ? window.PALETA_CORES_TUMORES
                : this.paletaCoresOficial;

        let corCandidata = null;
        if (paletaOficial) {
            if (paletaOficial[nomeCanonico]) {
                corCandidata = paletaOficial[nomeCanonico];
            } else if (paletaOficial[nomePuro]) {
                corCandidata = paletaOficial[nomePuro];
            } else {
                for (const [k, v] of Object.entries(paletaOficial)) {
                    if (k.toLowerCase().trim() === norm) {
                        corCandidata = v;
                        break;
                    }
                }
            }
        }

        let corFinal = null;
        // Se encontrou cor oficial e ela É SUFICIENTEMENTE DISTINTA de todas as cores já usadas neste heredograma:
        if (corCandidata) {
            if (norm === 'outro' || norm === 'outro câncer') {
                corFinal = corCandidata;
            } else if (this.corEhSuficientementeDistinta(corCandidata, coresEmUso, 75)) {
                corFinal = corCandidata;
            }
        }

        // 2. Prioridade 2: Se a cor oficial colidir visualmente com outra já presente (Delta-E < 75)
        // ou se for tumor não catalogado, busca na paleta estendida uma cor com separação mínima garantida
        if (!corFinal) {
            for (let i = 0; i < this.paletaCoresEstendida.length; i++) {
                const cand = this.paletaCoresEstendida[i];
                if (this.corEhSuficientementeDistinta(cand, coresEmUso, 75)) {
                    corFinal = cand;
                    break;
                }
            }
        }

        // 3. Prioridade 3: Se a paleta estendida esgotar o limiar restrito de 75, tenta com limiar de 50
        if (!corFinal) {
            for (let i = 0; i < this.paletaCoresEstendida.length; i++) {
                const cand = this.paletaCoresEstendida[i];
                if (this.corEhSuficientementeDistinta(cand, coresEmUso, 50)) {
                    corFinal = cand;
                    break;
                }
            }
        }

        // 4. Prioridade 4: Fallback matemático dinâmico áureo HSL garantindo que nunca repita
        if (!corFinal) {
            let attempt = Object.keys(this.mapaCoresDiagnosticos).length;
            while (!corFinal && attempt < 200) {
                const hue = Math.round((attempt * 137.508) % 360);
                const candHSL = `hsl(${hue}, 75%, 45%)`;
                if (!coresEmUso.includes(candHSL)) {
                    corFinal = candHSL;
                }
                attempt++;
            }
            if (!corFinal) corFinal = '#737373';
        }

        this.mapaCoresDiagnosticos[norm] = corFinal;
        this.mapaRotulosDiagnosticos[norm] = nomeCanonico || nomePuro;
        return corFinal;
    },

    obterListaDiags: function(dados) {
        if (!dados) return [];
        return dados.diags || dados.diagnosticos || dados.tumores || [];
    },

    obterDiagnosticosEstruturados: function(dados, textosFallback) {
        const lista = this.obterListaDiags(dados);
        const diagsReais = lista.filter(d => {
            if (!d) return false;
            if (d.isStatus) return false;
            const code = String(d.codigo || d.code || '').toUpperCase();
            if (code === 'SEM_HIST' || code === 'HIST_DESC') return false;
            const nome = (d.tumor || d.nome || d.label || '').trim();
            return (nome && nome !== 'Sem histórico' && nome !== 'Histórico desconhecido');
        });

        if (diagsReais.length > 0) {
            return diagsReais.map(d => {
                let nome = (d.tumor || d.nome || d.label || '').replace(/^DX\s+/i, '').trim();
                const txtOutro = (d.outroTexto || d.outro || '').trim();
                const isOutroGenerico = /^(?:outro|outros|outro c[aâ]ncer)$/i.test(nome);
                if (txtOutro && isOutroGenerico && txtOutro.toLowerCase() !== nome.toLowerCase()) {
                    nome += ` (${txtOutro})`;
                }
                const idadeStr = (d.idade !== null && d.idade !== undefined && String(d.idade).trim() !== '') ? `${d.idade}a` : 'idade desc.';
                return {
                    nome: nome,
                    idade: idadeStr,
                    textoCompleto: `DX ${nome}, ${idadeStr}`
                };
            });
        }

        if (textosFallback && Array.isArray(textosFallback)) {
            const diagsTexto = [];
            textosFallback.forEach(txt => {
                if (!txt || txt === 'Sem histórico' || txt === 'Histórico desc.') return;
                const limpo = this.limparNomeDiagnostico(txt);
                if (!limpo) return;
                const matchIdade = txt.match(/,\s*(\d+a|idade desc\.|\?)/i);
                const idadeStr = matchIdade ? matchIdade[1] : 'idade desc.';
                diagsTexto.push({
                    nome: limpo,
                    idade: idadeStr,
                    textoCompleto: txt.startsWith('DX ') ? txt : `DX ${txt}`
                });
            });
            if (diagsTexto.length > 0) return diagsTexto;
        }

        return [];
    },

    isMembroAfetado: function(dados) {
        if (!dados) return false;
        const lista = this.obterListaDiags(dados);
        return lista.some(d => {
            if (!d) return false;
            if (d.isStatus) return false;
            const code = String(d.codigo || d.code || '').toUpperCase();
            if (code === 'SEM_HIST' || code === 'HIST_DESC') return false;
            const nome = (d.tumor || d.nome || d.label || '').trim();
            if (!nome || nome === 'Sem histórico' || nome === 'Histórico desconhecido') return false;
            return true;
        });
    },

    formatarFaixaIndices: function(indices) {
        const unicos = Array.from(new Set(indices)).sort((a, b) => a - b);
        const n = unicos.length;
        if (n === 0) return '';
        if (n === 1) return String(unicos[0]);

        let isContiguo = true;
        for (let i = 1; i < n; i++) {
            if (unicos[i] !== unicos[i - 1] + 1) {
                isContiguo = false;
                break;
            }
        }
        if (isContiguo) {
            return n === 2 ? `${unicos[0]} e ${unicos[1]}` : `${unicos[0]} a ${unicos[n - 1]}`;
        }
        const ult = unicos.pop();
        return `${unicos.join(', ')} e ${ult}`;
    },

    /**
     * Consolida membros de uma MESMA fratria nuclear biológica em símbolos agrupados
     * Respeitando rigorosamente:
     * 1. Apenas membros da mesma família nuclear (mesmo pai e mãe / mesmo tio)
     * 2. Mesma linhagem biológica e geração
     * 3. Mesmo sexo ('M' ou 'F')
     * 4. Mesmo status vital (vivos agrupam apenas com vivos; falecidos apenas com falecidos)
     * 5. Apenas indivíduos sadios/sem diagnóstico (afetados NUNCA são agrupados)
     * 6. Apenas indivíduos sem cônjuges e sem descendentes cadastrados
     */
    consolidarFratria: function(lista, options = {}) {
        if (this.visaoAtual !== 'agr' || !Array.isArray(lista) || lista.length <= 1) {
            return (lista || []).map(item => ({ ...item, qtd_agrupada: 1 }));
        }

        const { getTemConjuge, getTemFilhos } = options;
        const agrupaveisPorChave = {};

        const verificarTemConjuge = (item) => {
            if (getTemConjuge) return getTemConjuge(item);
            if (this.conjugesPorParceiroGlobal) {
                const codA = (item.codA || "").trim().toUpperCase();
                const b = parseInt(item.codB, 10) || 0;
                const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "").trim();
                const hasC = (strC !== "" && strC !== "0" && strC !== undefined && strC !== null);
                let chaveParceiro = codA;
                if (b > 0 && hasC) chaveParceiro = `${codA}.${b}.${strC}`;
                else if (b > 0) chaveParceiro = `${codA}.${b}`;
                return (this.conjugesPorParceiroGlobal[chaveParceiro] || []).length > 0;
            }
            return false;
        };

        const verificarTemFilhos = (item) => {
            if (getTemFilhos) return getTemFilhos(item);
            if (this.filhosPorGenitorGlobal) {
                const codA = (item.codA || "").trim().toUpperCase();
                const b = parseInt(item.codB, 10) || 0;
                const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "").trim();
                const hasC = (strC !== "" && strC !== "0" && strC !== undefined && strC !== null);
                let chaveGenitor = codA;
                if (b > 0 && hasC) chaveGenitor = `${codA}.${b}.${strC}`;
                else if (b > 0) chaveGenitor = `${codA}.${b}`;
                return Boolean(this.filhosPorGenitorGlobal[chaveGenitor]);
            }
            return false;
        };

        // 1. Identificar quem pode e quem não pode ser agrupado
        lista.forEach(item => {
            const afetado = this.isMembroAfetado(item);
            const temConjuge = verificarTemConjuge(item);
            const temFilhos = verificarTemFilhos(item);
            const ehProbando = item.is_probando || (item.codA === "A1" && (parseInt(item.codB, 10) || 0) === 0);

            if (afetado || temConjuge || temFilhos || ehProbando) {
                return;
            }

            const sexo = item.sexo || 'M';
            const isFalecido = (item.estadoVital === 'Falecido') || Boolean(item.idadeMorte);
            const grupoKey = `${sexo}|${isFalecido ? 'falecido' : 'vivo'}`;

            if (!agrupaveisPorChave[grupoKey]) {
                agrupaveisPorChave[grupoKey] = [];
            }
            agrupaveisPorChave[grupoKey].push(item);
        });

        // 2. Construir lista consolidada preservando a ordem relativa
        const resultado = [];
        const gruposConsolidados = new Set();

        lista.forEach(item => {
            const afetado = this.isMembroAfetado(item);
            const temConjuge = verificarTemConjuge(item);
            const temFilhos = verificarTemFilhos(item);
            const ehProbando = item.is_probando || (item.codA === "A1" && (parseInt(item.codB, 10) || 0) === 0);

            if (afetado || temConjuge || temFilhos || ehProbando) {
                resultado.push({ ...item, qtd_agrupada: 1 });
                return;
            }

            const sexo = item.sexo || 'M';
            const isFalecido = (item.estadoVital === 'Falecido') || Boolean(item.idadeMorte);
            const grupoKey = `${sexo}|${isFalecido ? 'falecido' : 'vivo'}`;

            const grupo = agrupaveisPorChave[grupoKey] || [];
            if (grupo.length <= 1) {
                resultado.push({ ...item, qtd_agrupada: 1 });
            } else {
                if (gruposConsolidados.has(grupoKey)) {
                    return; // Já condensado no primeiro membro deste grupo
                }
                gruposConsolidados.add(grupoKey);

                const rep = { ...grupo[0] };
                const qtd = grupo.length;
                rep.qtd_agrupada = qtd;
                rep.isAgrupado = true;
                rep.membrosOriginais = grupo;
                rep.estadoVital = isFalecido ? 'Falecido' : 'Vivo';
                if (!isFalecido) rep.idadeMorte = null;

                const nomeBase = (rep.parentesco || 'Indivíduo').replace(/\s+\d+.*$/, '').trim();
                let plural = nomeBase;
                if (nomeBase.includes('Tio Paterno')) plural = 'Tios Paternos';
                else if (nomeBase.includes('Tia Paterna')) plural = 'Tias Paternas';
                else if (nomeBase.includes('Tio Materno')) plural = 'Tios Maternos';
                else if (nomeBase.includes('Tia Materna')) plural = 'Tias Maternas';
                else if (nomeBase.includes('Tio-Avô Paterno')) plural = 'Tios-Avós Paternos';
                else if (nomeBase.includes('Tia-Avó Paterna')) plural = 'Tias-Avós Paternas';
                else if (nomeBase.includes('Tio-Avô Materno')) plural = 'Tios-Avós Maternos';
                else if (nomeBase.includes('Tia-Avó Materna')) plural = 'Tias-Avós Maternas';
                else if (nomeBase.includes('Meio-Irmão Paterno')) plural = 'Meios-Irmãos Paternos';
                else if (nomeBase.includes('Meio-Irmão Materno')) plural = 'Meios-Irmãos Maternos';
                else if (nomeBase.includes('Meio-Irmão')) plural = 'Meios-Irmãos';
                else if (nomeBase.includes('Meio-Tio')) plural = 'Meios-Tios';
                else if (nomeBase.includes('Irmão')) plural = 'Irmãos';
                else if (nomeBase.includes('Irmã')) plural = 'Irmãs';
                else if (nomeBase.includes('Filho')) plural = 'Filhos';
                else if (nomeBase.includes('Filha')) plural = 'Filhas';
                else if (nomeBase.includes('Primo Paterno') || nomeBase.includes('Primo do Pai')) plural = 'Primos Paternos';
                else if (nomeBase.includes('Prima Paterna')) plural = 'Primas Paternas';
                else if (nomeBase.includes('Primo Materno') || nomeBase.includes('Primo da Mãe')) plural = 'Primos Maternos';
                else if (nomeBase.includes('Prima Materna')) plural = 'Primas Maternas';
                else if (nomeBase.includes('Primo')) plural = 'Primos';
                else if (nomeBase.includes('Prima')) plural = 'Primas';
                else if (nomeBase.includes('Sobrinho-Neto')) plural = 'Sobrinhos-Netos';
                else if (nomeBase.includes('Sobrinha-Neta')) plural = 'Sobrinhas-Netas';
                else if (nomeBase.includes('Sobrinho')) plural = 'Sobrinhos';
                else if (nomeBase.includes('Sobrinha')) plural = 'Sobrinhas';
                else if (nomeBase.includes('Neto')) plural = 'Netos';
                else if (nomeBase.includes('Neta')) plural = 'Netas';
                else if (nomeBase.includes('Bisneto')) plural = 'Bisnetos';
                else if (nomeBase.includes('Bisneta')) plural = 'Bisnetas';
                else plural = `${nomeBase}s`;

                rep.label = `${plural} (${qtd})`;
                rep.parentesco = rep.label;
                rep.textos = ['Sem histórico'];

                resultado.push(rep);
            }
        });

        return resultado;
    },

    // ==========================================
    // MOTOR RELACIONAL: ALOCAÇÃO DE CÉLULAS DO GRID
    // ==========================================
    /**
     * Mapeia os parentes da tabela e seus cônjuges atribuindo células discretas (coluna e linha inteiras).
     * Garante que:
     * - Cada pessoa (e cônjuge) ocupe sua própria célula discreta no grid.
     * - O Probando fique ancorado no centro da Linha 9.
     * - Cônjuges fiquem na célula imediatamente adjacente na mesma linha.
     * - Filhos de um casal desçam diretamente das células daquele casal.
     */
    processarGrafoRelacionalGrid: function(parentes) {
        const membros = {};
        const conexoes = [];
        this.mapaCoresDiagnosticos = {};
        this.mapaRotulosDiagnosticos = {};

        // 1. Dicionário de parentes válidos por ID e por codA
        const listaValidos = (parentes || []).filter(p => p && p.parentesco && p.parentesco.trim() !== "");
        const porCodA = {};
        const conjugesPorParceiro = {};

        listaValidos.forEach((p, idx) => {
            const codA = (p.codA || "").trim().toUpperCase();
            const isConjuge = p.isConjuge || (p.categoria === "conjuge") || codA.startsWith("Z");

            const b = parseInt(p.codB, 10) || 0;
            const strC = String(p.codC !== null && p.codC !== undefined ? p.codC : "").trim();
            const hasDotInC = strC.includes(".");
            const cValRaw = hasDotInC ? strC : (parseInt(strC, 10) || 0);

            if (isConjuge) {
                let codParceiro = (p.parceiro || "").trim().toUpperCase();
                let bVal = b;
                let cVal = cValRaw;

                // Suporte flexível e robusto a formatos Z1.A1 (com b=1, c=1 ou c="1.1" na tabela) e pontuado em codA
                const matchFull = codA.match(/^Z(?:\d+)?\.?([A-O]\d+)(?:\.(\d+))?(?:\.([\d\.]+))?$/i);
                if (matchFull) {
                    const tronco = matchFull[1].toUpperCase();
                    if (matchFull[2]) {
                        bVal = parseInt(matchFull[2], 10);
                    }
                    if (matchFull[3]) {
                        cVal = matchFull[3];
                    }
                    const hasC = (cVal !== "" && cVal !== 0 && cVal !== "0" && cVal !== undefined && cVal !== null);
                    if (bVal > 0 && hasC) {
                        codParceiro = `${tronco}.${bVal}.${cVal}`;
                    } else if (bVal > 0) {
                        codParceiro = `${tronco}.${bVal}`;
                    } else if (!codParceiro || codParceiro === "A1") {
                        codParceiro = tronco;
                    }
                } else if (!codParceiro) {
                    if (typeof validarCodigoCodA === "function") {
                        const valZ = validarCodigoCodA(codA);
                        if (valZ.valido && valZ.parceiro) {
                            const bZ = bVal || (valZ.codB || 0);
                            const cZ = cVal || (valZ.codC || 0);
                            const hasCZ = (cZ !== "" && cZ !== 0 && cZ !== "0" && cZ !== undefined && cZ !== null);
                            if (bZ > 0 && hasCZ) {
                                codParceiro = `${valZ.parceiro.split('.')[0]}.${bZ}.${cZ}`;
                            } else if (bZ > 0) {
                                codParceiro = `${valZ.parceiro.split('.')[0]}.${bZ}`;
                            } else {
                                codParceiro = valZ.parceiro;
                            }
                        }
                    }
                }

                if (!codParceiro) {
                    const hasC = (cVal !== "" && cVal !== 0 && cVal !== "0" && cVal !== undefined && cVal !== null);
                    if (bVal > 0 && hasC) codParceiro = `A1.${bVal}.${cVal}`;
                    else if (bVal > 0) codParceiro = `A1.${bVal}`;
                    else codParceiro = "A1";
                }

                if (!conjugesPorParceiro[codParceiro]) conjugesPorParceiro[codParceiro] = [];
                conjugesPorParceiro[codParceiro].push({ dados: p, originalIndex: idx });
            } else if (b === 0 && (strC === "" || strC === "0")) {
                porCodA[codA] = { dados: p, originalIndex: idx };
            }
        });

        // Mapeia prole para verificação universal em consolidação de fratria
        const filhosPorGenitor = {};
        listaValidos.forEach(p => {
            if (p.isConjuge || p.categoria === "conjuge" || (p.codA && p.codA.toUpperCase().startsWith("Z"))) return;
            const codA = (p.codA || "").trim().toUpperCase();
            const b = parseInt(p.codB, 10) || 0;
            const strC = String(p.codC !== null && p.codC !== undefined ? p.codC : "").trim();
            const hasC = (strC !== "" && strC !== "0" && strC !== undefined && strC !== null);

            let chaveGenitor = null;
            if (hasC && strC.includes(".")) {
                const parts = strC.split(".");
                chaveGenitor = `${codA}.${b}.${parts[0]}`;
            } else if (hasC) {
                chaveGenitor = `${codA}.${b}`;
            } else if (b > 0) {
                chaveGenitor = codA;
            }
            if (chaveGenitor) {
                filhosPorGenitor[chaveGenitor] = true;
            }
        });
        this.filhosPorGenitorGlobal = filhosPorGenitor;
        this.conjugesPorParceiroGlobal = conjugesPorParceiro;

        // 2. Garante Probando
        let probando = porCodA["A1"];
        if (!probando) {
            probando = {
                dados: {
                    codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)",
                    sexo: "F", estadoVital: "Vivo", diagnosticos: []
                },
                originalIndex: -1
            };
            porCodA["A1"] = probando;
        }

        // 3. Classificação dos Grupos por Geração
        // Geração 9 (Probando e Irmãos)
        const irmaosMasc = [];
        const irmasFem = [];
        const primosPorTioPat = {};
        const primosPorTioMat = {};
        const primosPorTioAvoPat = {};
        const primosPorTioAvoMat = {};

        // Geração 5 (Pais e Tios)
        const tiosPat = [];
        const tiasPat = [];
        const tiosMat = [];
        const tiasMat = [];

        // Geração 11 (Filhos do Probando e Sobrinhos)
        const filhosProbando = [];
        const sobrinhosPorIrmao = {};
        const mapaNosSobrinhos = {};

        // Geração 13 (Netos do Probando e Sobrinhos-Netos)
        const netosPorFilho = {};
        const sobrinhosNetosPorSobrinho = {};

        // Geração 15 (Bisnetos do Probando)
        const bisnetosPorNeto = {};
        const mapaNosNetos = {};

        // Geração 7 (Meios-Irmãos)
        const meiosPat = [];
        const meiosMat = [];

        // Geração 5 (Meios-Tios: filhos de D1, E1, F1, G1 com codB >= 1)
        const meiosTiosPatD = [];
        const meiosTiosPatE = [];
        const meiosTiosMatF = [];
        const meiosTiosMatG = [];

        // Geração 3 (Avós e Tios-Avós)
        const tiosAvosPat = [];
        const tiasAvosPat = [];
        const tiosAvosMat = [];
        const tiasAvosMat = [];

        // Geração 1 (Bisavós)
        const bisavosMap = {};

        listaValidos.forEach(item => {
            const codA = (item.codA || "").trim().toUpperCase();
            const b = parseInt(item.codB, 10) || 0;
            const strC = String(item.codC !== null && item.codC !== undefined ? item.codC : "").trim();
            const hasDotInC = strC.includes(".");
            const c = hasDotInC ? strC : (parseInt(strC, 10) || 0);
            const cat = item.categoria || "";
            const sexo = item.sexo || "F";
            const isConj = item.isConjuge || codA.startsWith("Z") || cat === "conjuge";
            if (isConj) return; // Processado junto com o parceiro

            // Irmãos (A2, A3...)
            if (codA.startsWith("A") && codA !== "A1" && b === 0 && (strC === "" || strC === "0")) {
                if (sexo === "M") irmaosMasc.push(item);
                else irmasFem.push(item);
            }
            // Bisnetos do Probando (A1 com codB >= 1 e codC formato "c.d", ex: 1.1)
            else if (codA === "A1" && b >= 1 && hasDotInC) {
                const parts = strC.split(".");
                const cNeto = parseInt(parts[0], 10) || 1;
                const chaveNeto = `A1.${b}.${cNeto}`;
                if (!bisnetosPorNeto[chaveNeto]) bisnetosPorNeto[chaveNeto] = [];
                bisnetosPorNeto[chaveNeto].push(item);
            }
            // Bisnetos legados (A1 com codB === 0 e codC >= 1)
            else if (codA === "A1" && b === 0 && (hasDotInC || parseInt(strC, 10) > 0)) {
                const chaveNeto = `A1.1.1`;
                if (!bisnetosPorNeto[chaveNeto]) bisnetosPorNeto[chaveNeto] = [];
                bisnetosPorNeto[chaveNeto].push(item);
            }
            // Netos do Probando (A1 com codB >= 1 e codC inteiro >= 1 sem ponto)
            else if (codA === "A1" && b >= 1 && !hasDotInC && parseInt(strC, 10) >= 1) {
                const chaveFilho = `A1.${b}`;
                if (!netosPorFilho[chaveFilho]) netosPorFilho[chaveFilho] = [];
                netosPorFilho[chaveFilho].push(item);
            }
            // Filhos do Probando (A1 com codB >= 1 e codC === 0)
            else if (codA === "A1" && b >= 1 && (strC === "" || strC === "0")) {
                filhosProbando.push(item);
            }
            // Sobrinhos-Netos (filhos de sobrinhos: A2, A3... com codB >= 1 e codC >= 1)
            else if (codA.startsWith("A") && codA !== "A1" && b >= 1 && (hasDotInC || parseInt(strC, 10) >= 1)) {
                const chaveSobrinho = `${codA}.${b}`;
                if (!sobrinhosNetosPorSobrinho[chaveSobrinho]) sobrinhosNetosPorSobrinho[chaveSobrinho] = [];
                sobrinhosNetosPorSobrinho[chaveSobrinho].push(item);
            }
            // Sobrinhos-Netos legados/fallback (A2, A3... com codB === 0 e codC >= 1)
            else if (codA.startsWith("A") && codA !== "A1" && b === 0 && (hasDotInC || parseInt(strC, 10) >= 1)) {
                const chaveSobrinho = `${codA}.1`;
                if (!sobrinhosNetosPorSobrinho[chaveSobrinho]) sobrinhosNetosPorSobrinho[chaveSobrinho] = [];
                sobrinhosNetosPorSobrinho[chaveSobrinho].push(item);
            }
            // Sobrinhos (filhos de irmãos: A2, A3 com codB >= 1 e codC === 0)
            else if (codA.startsWith("A") && codA !== "A1" && b >= 1 && (strC === "" || strC === "0")) {
                if (!sobrinhosPorIrmao[codA]) sobrinhosPorIrmao[codA] = [];
                sobrinhosPorIrmao[codA].push(item);
            }
            // Tios e Tias Paternos (B2, B3... com b === 0)
            else if (codA.startsWith("B") && codA !== "B1" && b === 0) {
                if (sexo === "M") tiosPat.push(item);
                else tiasPat.push(item);
            }
            // Primos Paternos (filhos de B2, B3... com b >= 1)
            else if (codA.startsWith("B") && codA !== "B1" && b >= 1) {
                if (!primosPorTioPat[codA]) primosPorTioPat[codA] = [];
                primosPorTioPat[codA].push(item);
            }
            // Meios-Irmãos Paternos (B1 com b >= 1)
            else if (codA === "B1" && b >= 1) {
                meiosPat.push(item);
            }
            // Tios e Tias Maternos (C2, C3... com b === 0)
            else if (codA.startsWith("C") && codA !== "C1" && b === 0) {
                if (sexo === "M") tiosMat.push(item);
                else tiasMat.push(item);
            }
            // Primos Maternos (filhos de C2, C3... com b >= 1)
            else if (codA.startsWith("C") && codA !== "C1" && b >= 1) {
                if (!primosPorTioMat[codA]) primosPorTioMat[codA] = [];
                primosPorTioMat[codA].push(item);
            }
            // Meios-Irmãos Maternos (C1 com b >= 1)
            else if (codA === "C1" && b >= 1) {
                meiosMat.push(item);
            }
            // Meios-Tios (filhos dos avós com outros parceiros: D1.b, E1.b, F1.b, G1.b)
            else if (codA === "D1" && b >= 1) {
                meiosTiosPatD.push(item);
            }
            else if (codA === "E1" && b >= 1) {
                meiosTiosPatE.push(item);
            }
            else if (codA === "F1" && b >= 1) {
                meiosTiosMatF.push(item);
            }
            else if (codA === "G1" && b >= 1) {
                meiosTiosMatG.push(item);
            }
            // Tios-Avós e Filhos de Tios-Avós (Primos dos Pais)
            else if ((codA.startsWith("D") || codA.startsWith("E")) && codA !== "D1" && codA !== "E1") {
                if (b === 0) {
                    if (sexo === "M") tiosAvosPat.push(item);
                    else tiasAvosPat.push(item);
                } else {
                    if (!primosPorTioAvoPat[codA]) primosPorTioAvoPat[codA] = [];
                    primosPorTioAvoPat[codA].push(item);
                }
            }
            else if ((codA.startsWith("F") || codA.startsWith("G")) && codA !== "F1" && codA !== "G1") {
                if (b === 0) {
                    if (sexo === "M") tiosAvosMat.push(item);
                    else tiasAvosMat.push(item);
                } else {
                    if (!primosPorTioAvoMat[codA]) primosPorTioAvoMat[codA] = [];
                    primosPorTioAvoMat[codA].push(item);
                }
            }
            // Bisavós
            else if (["H1", "I1", "J1", "K1", "L1", "M1", "N1", "O1"].includes(codA)) {
                bisavosMap[codA] = item;
            }
        });

        // Ordenações numéricas
        const sortCodA = (a, b) => (a.codA || "").localeCompare(b.codA || "", undefined, { numeric: true });
        irmaosMasc.sort(sortCodA);
        irmasFem.sort(sortCodA);
        filhosProbando.sort((a, b) => (parseInt(a.codB, 10) || 0) - (parseInt(b.codB, 10) || 0));

        // 4. ATRIBUIÇÃO DE CÉLULAS DISCRETAS (GRID CELLS)
        // Definimos o centro de ancoragem do Probando (Coluna 25, Linha 9)
        const colCentro = 25;

        // --- GERAÇÃO 9: CASAL PROBANDO ---
        const chaveProb = 'probando';
        membros[chaveProb] = {
            id: chaveProb, dados: probando.dados, sexo: probando.dados.sexo || 'F',
            afetado: this.isMembroAfetado(probando.dados),
            textos: this.extrairTextosDiagnostico(probando.dados),
            label: 'Probando',
            col: colCentro, row: 9, is_probando: true
        };

        // Cônjuge do Probando (Inferido ou Explícito da Tabela)
        const conjugesProb = conjugesPorParceiro["A1"] || [];
        const temFilhos = filhosProbando.length > 0;
        let colConjugeProb = colCentro + 1;

        if (conjugesProb.length > 0) {
            const cDados = conjugesProb[0].dados;
            membros['conjuge_probando'] = {
                id: 'conjuge_probando', dados: cDados, sexo: cDados.sexo || (probando.dados.sexo === 'M' ? 'F' : 'M'),
                afetado: this.isMembroAfetado(cDados),
                textos: this.extrairTextosDiagnostico(cDados),
                label: cDados.parentesco || 'Cônjuge do Probando',
                col: colConjugeProb, row: 9
            };
        } else if (temFilhos) {
            // Inferido tracejado
            const sexoInferred = probando.dados.sexo === 'M' ? 'F' : 'M';
            membros['conjuge_probando'] = {
                id: 'conjuge_probando', dados: { parentesco: 'Cônjuge', sexo: sexoInferred },
                sexo: sexoInferred, afetado: false, textos: ['Cônjuge (Inf.)'],
                label: 'Cônjuge (Inf.)', col: colConjugeProb, row: 9, inferred: true
            };
        }

        // Conexão de Casamento do Probando
        if (membros['conjuge_probando']) {
            conexoes.push({
                tipo: 'casamento', membroA: chaveProb, membroB: 'conjuge_probando',
                row: 9, colA: colCentro, colB: colConjugeProb
            });
        }

        // 3.5. Pré-cálculo da largura dos ramos de descendência (Filhos e Sobrinhos)
        // Calcula a extensão horizontal dos filhos do Probando
        const colInfoFilhos = {};
        const filhosProcessadosPre = this.consolidarFratria(filhosProbando, {
            getTemConjuge: f => {
                const b = f.codB || 1;
                return (conjugesPorParceiro[`A1.${b}`] || []).length > 0;
            },
            getTemFilhos: f => {
                const b = f.codB || 1;
                return (netosPorFilho[`A1.${b}`] || []).length > 0;
            }
        });
        let totalColsFilhosProb = 0;
        filhosProcessadosPre.forEach((f, idx) => {
            const codB = f.codB || (idx + 1);
            const conj = conjugesPorParceiro[`A1.${codB}`] || [];
            let wNetos = 0;
            const netosDeste = this.consolidarFratria(netosPorFilho[`A1.${codB}`] || []);
            netosDeste.forEach((neto, nIdx) => {
                const cNetoNum = neto.codC || (nIdx + 1);
                const conjsNeto = conjugesPorParceiro[`A1.${codB}.${cNetoNum}`] || [];
                wNetos += (conjsNeto.length > 0 ? 2 : 1);
            });
            const wFilho = Math.max(conj.length > 0 ? 2 : 1, wNetos || 1);
            totalColsFilhosProb += wFilho;
        });
        const colMidCasalProb = membros['conjuge_probando']
            ? Math.round((colCentro + colConjugeProb) / 2)
            : colCentro;
        const colFilhoStartPre = colMidCasalProb - Math.floor(totalColsFilhosProb / 2);
        const minColFilhosProb = colFilhoStartPre;
        const maxColFilhosProb = colFilhoStartPre + totalColsFilhosProb - 1;

        // Dicionário para coordenar colunas alocadas de irmãos e seus sobrinhos
        const colInfoIrmaos = {};

        // --- GERAÇÃO 9: IRMÃOS (À Esquerda do Probando) ---
        let colAtualEsq = colCentro - 1;
        if (filhosProcessadosPre.length > 0) {
            colAtualEsq = Math.min(colAtualEsq, minColFilhosProb - 1);
        }
        const irmaosMascProcessados = this.consolidarFratria(irmaosMasc, {
            getTemConjuge: b => (conjugesPorParceiro[b.codA] || []).length > 0,
            getTemFilhos: b => (sobrinhosPorIrmao[b.codA] || []).length > 0
        });
        irmaosMascProcessados.reverse().forEach((bro, i) => {
            const codA = bro.codA;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const temConj = conjugesDeste.length > 0;
            const chaveBro = `bro_${codA}`;
            const sobrinhosDeste = this.consolidarFratria(sobrinhosPorIrmao[codA] || [], {
                getTemFilhos: sob => {
                    const bSob = sob.codB || 1;
                    return (sobrinhosNetosPorSobrinho[`${codA}.${bSob}`] || []).length > 0;
                }
            });

            let wSobrinhos = 0;
            sobrinhosDeste.forEach((sob, idx) => {
                const bSob = sob.codB || (idx + 1);
                const conjSob = conjugesPorParceiro[`${codA}.${bSob}`] || [];
                const sobNetos = sobrinhosNetosPorSobrinho[`${codA}.${bSob}`] || [];
                wSobrinhos += Math.max(conjSob.length > 0 ? 2 : 1, sobNetos.length || 1);
            });

            const wBro = Math.max(temConj ? 2 : 1, wSobrinhos || 1);
            const colStartSobrinhos = colAtualEsq - wBro + 1;

            if (temConj) {
                // Bloco casado: [Irmão] na célula esq-1, [Cônjuge] na célula esq
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_${codA}`;
                const colConj = colAtualEsq;
                const colPessoa = colAtualEsq - 1;

                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || 'F',
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Esposa ${bro.parentesco || codA}`,
                    col: colConj, row: 9, inferred: cDados.isConjuge && !cDados.parentesco
                };
                membros[chaveBro] = {
                    id: chaveBro, dados: bro, sexo: bro.sexo || 'M',
                    afetado: this.isMembroAfetado(bro),
                    textos: this.extrairTextosDiagnostico(bro),
                    label: bro.label || bro.parentesco || `Irmão ${codA}`,
                    col: colPessoa, row: 9,
                    qtd_agrupada: bro.qtd_agrupada || 1
                };
                conexoes.push({
                    tipo: 'casamento', membroA: chaveBro, membroB: chaveConj,
                    row: 9, colA: colPessoa, colB: colConj
                });
                colInfoIrmaos[codA] = { colStartSobrinhos, irmaoNoCol: colPessoa, wBranch: wBro };
            } else {
                // Irmão solteiro: centraliza sobre os sobrinhos se houver múltiplos
                const colPessoa = colStartSobrinhos + Math.floor((wBro - 1) / 2);
                membros[chaveBro] = {
                    id: chaveBro, dados: bro, sexo: bro.sexo || 'M',
                    afetado: this.isMembroAfetado(bro),
                    textos: this.extrairTextosDiagnostico(bro),
                    label: bro.label || bro.parentesco || `Irmão ${codA}`,
                    col: colPessoa, row: 9,
                    qtd_agrupada: bro.qtd_agrupada || 1
                };
                colInfoIrmaos[codA] = { colStartSobrinhos, irmaoNoCol: colPessoa, wBranch: wBro };
            }
            colAtualEsq -= wBro;
        });

        // --- GERAÇÃO 9: IRMÃS (À Direita do Cônjuge do Probando) ---
        let colAtualDir = (membros['conjuge_probando'] ? colConjugeProb : colCentro) + 1;
        if (filhosProcessadosPre.length > 0) {
            colAtualDir = Math.max(colAtualDir, maxColFilhosProb + 1);
        }
        const irmasFemProcessadas = this.consolidarFratria(irmasFem, {
            getTemConjuge: s => (conjugesPorParceiro[s.codA] || []).length > 0,
            getTemFilhos: s => (sobrinhosPorIrmao[s.codA] || []).length > 0
        });
        irmasFemProcessadas.forEach((sis, i) => {
            const codA = sis.codA;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const temConj = conjugesDeste.length > 0;
            const chaveSis = `sis_${codA}`;
            const sobrinhosDeste = this.consolidarFratria(sobrinhosPorIrmao[codA] || [], {
                getTemFilhos: sob => {
                    const bSob = sob.codB || 1;
                    return (sobrinhosNetosPorSobrinho[`${codA}.${bSob}`] || []).length > 0;
                }
            });

            let wSobrinhos = 0;
            sobrinhosDeste.forEach((sob, idx) => {
                const bSob = sob.codB || (idx + 1);
                const conjSob = conjugesPorParceiro[`${codA}.${bSob}`] || [];
                const sobNetos = sobrinhosNetosPorSobrinho[`${codA}.${bSob}`] || [];
                wSobrinhos += Math.max(conjSob.length > 0 ? 2 : 1, sobNetos.length || 1);
            });

            const wSis = Math.max(temConj ? 2 : 1, wSobrinhos || 1);
            const colStartSobrinhos = colAtualDir;

            if (temConj) {
                // Bloco casado: [Irmã] na colDir, [Cônjuge] na colDir+1
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_${codA}`;
                const colPessoa = colAtualDir;
                const colConj = colAtualDir + 1;

                membros[chaveSis] = {
                    id: chaveSis, dados: sis, sexo: sis.sexo || 'F',
                    afetado: this.isMembroAfetado(sis),
                    textos: this.extrairTextosDiagnostico(sis),
                    label: sis.label || sis.parentesco || `Irmã ${codA}`,
                    col: colPessoa, row: 9,
                    qtd_agrupada: sis.qtd_agrupada || 1
                };
                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || 'M',
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Marido ${sis.parentesco || codA}`,
                    col: colConj, row: 9
                };
                conexoes.push({
                    tipo: 'casamento', membroA: chaveSis, membroB: chaveConj,
                    row: 9, colA: colPessoa, colB: colConj
                });
                colInfoIrmaos[codA] = { colStartSobrinhos, irmaoNoCol: colPessoa, wBranch: wSis };
            } else {
                // Irmã solteira: centraliza sobre os sobrinhos se houver múltiplos
                const colPessoa = colAtualDir + Math.floor((wSis - 1) / 2);
                membros[chaveSis] = {
                    id: chaveSis, dados: sis, sexo: sis.sexo || 'F',
                    afetado: this.isMembroAfetado(sis),
                    textos: this.extrairTextosDiagnostico(sis),
                    label: sis.label || sis.parentesco || `Irmã ${codA}`,
                    col: colPessoa, row: 9,
                    qtd_agrupada: sis.qtd_agrupada || 1
                };
                colInfoIrmaos[codA] = { colStartSobrinhos, irmaoNoCol: colPessoa, wBranch: wSis };
            }
            colAtualDir += wSis;
        });



        // --- GERAÇÃO 5: PAIS (Centralizados acima dos Irmãos e Probando) ---
        // Coleta limites dos Filhos dos Pais (Irmãos + Probando)
        const colsFilhosPais = [];
        Object.keys(membros).forEach(k => {
            if ((k.startsWith('bro_') || k.startsWith('sis_') || k === 'probando') && membros[k].row === 9) {
                colsFilhosPais.push(membros[k].col);
            }
        });
        const minColFilhosPais = colsFilhosPais.length > 0 ? Math.min(...colsFilhosPais) : colCentro;
        const maxColFilhosPais = colsFilhosPais.length > 0 ? Math.max(...colsFilhosPais) : colCentro;

        // Pais enquadram todos os seus filhos biológicos: colDad à esquerda e colMom à direita
        const colDad = Math.min(colCentro - 1, minColFilhosPais - 1);
        const colMom = Math.max((membros['conjuge_probando'] ? colConjugeProb : colCentro) + 1, maxColFilhosPais + 1);

        const dadObj = porCodA["B1"];
        const momObj = porCodA["C1"];

        if (dadObj) {
            membros['dad'] = {
                id: 'dad', dados: dadObj.dados, sexo: dadObj.dados.sexo || 'M',
                afetado: this.isMembroAfetado(dadObj.dados),
                textos: this.extrairTextosDiagnostico(dadObj.dados),
                label: dadObj.dados.parentesco || 'Pai',
                col: colDad, row: 5
            };
        }
        if (momObj) {
            membros['mom'] = {
                id: 'mom', dados: momObj.dados, sexo: momObj.dados.sexo || 'F',
                afetado: this.isMembroAfetado(momObj.dados),
                textos: this.extrairTextosDiagnostico(momObj.dados),
                label: momObj.dados.parentesco || 'Mãe',
                col: colMom, row: 5
            };
        }

        // Casamento Pais e Descendência para Filhos (Irmãos + Probando)
        if (membros['dad'] && membros['mom']) {
            conexoes.push({
                tipo: 'casamento', membroA: 'dad', membroB: 'mom',
                row: 5, colA: colDad, colB: colMom
            });

            if (colsFilhosPais.length > 0) {
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 5, colA: colDad, colB: colMom,
                    connectorRow: 8, childrenRow: 9, childCols: colsFilhosPais
                });
            }
        }

        // Madrasta e Padrasto
        const meiosPatProcessados = this.consolidarFratria(meiosPat);
        const conjugesDad = conjugesPorParceiro["B1"] || [];
        const temMadrastaNaTabela = conjugesDad.length > 0;
        if (temMadrastaNaTabela || meiosPatProcessados.length > 0) {
            const mDados = temMadrastaNaTabela ? conjugesDad[0].dados : { parentesco: 'Madrasta', sexo: 'F' };
            const distMadrasta = Math.max(2, meiosPatProcessados.length + 1);
            const colMadrasta = colDad - distMadrasta;
            membros['madrasta'] = {
                id: 'madrasta', dados: mDados, sexo: mDados.sexo || 'F',
                afetado: this.isMembroAfetado(mDados),
                textos: this.extrairTextosDiagnostico(mDados),
                label: mDados.parentesco || (temMadrastaNaTabela ? 'Madrasta' : 'Madrasta (Inf.)'),
                col: colMadrasta, row: 5, inferred: !temMadrastaNaTabela
            };
            if (membros['dad']) {
                conexoes.push({
                    tipo: temMadrastaNaTabela ? 'casamento' : 'casamento_tracejado',
                    membroA: 'madrasta', membroB: 'dad',
                    row: 5, colA: colMadrasta, colB: colDad
                });
            }
        }

        const meiosMatProcessados = this.consolidarFratria(meiosMat);
        const conjugesMom = conjugesPorParceiro["C1"] || [];
        const temPadrastoNaTabela = conjugesMom.length > 0;
        if (temPadrastoNaTabela || meiosMatProcessados.length > 0) {
            const pDados = temPadrastoNaTabela ? conjugesMom[0].dados : { parentesco: 'Padrasto', sexo: 'M' };
            const distPadrasto = Math.max(2, meiosMatProcessados.length + 1);
            const colPadrasto = colMom + distPadrasto;
            membros['padrasto'] = {
                id: 'padrasto', dados: pDados, sexo: pDados.sexo || 'M',
                afetado: this.isMembroAfetado(pDados),
                textos: this.extrairTextosDiagnostico(pDados),
                label: pDados.parentesco || (temPadrastoNaTabela ? 'Padrasto' : 'Padrasto (Inf.)'),
                col: colPadrasto, row: 5, inferred: !temPadrastoNaTabela
            };
            if (membros['mom']) {
                conexoes.push({
                    tipo: temPadrastoNaTabela ? 'casamento' : 'casamento_tracejado',
                    membroA: 'mom', membroB: 'padrasto',
                    row: 5, colA: colMom, colB: colPadrasto
                });
            }
        }

        // Tios Paternos e Maternos na Linha 5 (Pareados com seus respectivos cônjuges)
        let colTioP = (membros['madrasta'] ? membros['madrasta'].col : colDad) - 1;
        const colInfoTiosPat = {};

        const tiosPatProcessados = this.consolidarFratria(tiosPat, {
            getTemConjuge: t => (conjugesPorParceiro[t.codA] || []).length > 0,
            getTemFilhos: t => (primosPorTioPat[t.codA] || []).length > 0
        });

        tiosPatProcessados.forEach((tio, i) => {
            const codA = tio.codA || `B${i + 2}`;
            const k = `tio_pat_${codA}`;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const primosDeste = this.consolidarFratria(primosPorTioPat[codA] || []);

            let wPrimos = 0;
            primosDeste.forEach((primo, pIdx) => {
                const bPrimo = primo.codB || (pIdx + 1);
                const codPrimoCompleto = `${codA}.${bPrimo}`;
                const conjsPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                wPrimos += (conjsPrimo.length > 0 ? 2 : 1);
            });
            const temConj = conjugesDeste.length > 0;
            const wTio = Math.max(temConj ? 2 : 1, wPrimos || 1);
            const colStartBranch = colTioP - wTio + 1;
            const colStartPrimos = colStartBranch + Math.floor((wTio - (wPrimos || 1)) / 2);

            if (temConj) {
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_tio_pat_${codA}`;
                const offsetCouple = Math.floor((wTio - 2) / 2);
                const colConj = colStartBranch + offsetCouple;
                const colPessoa = colConj + 1;

                membros[k] = {
                    id: k, dados: tio, sexo: tio.sexo || 'M',
                    afetado: this.isMembroAfetado(tio),
                    textos: this.extrairTextosDiagnostico(tio),
                    label: tio.label || tio.parentesco || `Tio P. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tio.qtd_agrupada || 1
                };
                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || (tio.sexo === 'M' ? 'F' : 'M'),
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Cônjuge do ${tio.parentesco || codA}`,
                    col: colConj, row: 5
                };
                conexoes.push({
                    tipo: 'casamento', membroA: k, membroB: chaveConj,
                    row: 5, colA: Math.min(colPessoa, colConj), colB: Math.max(colPessoa, colConj)
                });
                colInfoTiosPat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            } else {
                const colPessoa = colStartBranch + Math.floor((wTio - 1) / 2);
                membros[k] = {
                    id: k, dados: tio, sexo: tio.sexo || 'M',
                    afetado: this.isMembroAfetado(tio),
                    textos: this.extrairTextosDiagnostico(tio),
                    label: tio.label || tio.parentesco || `Tio P. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tio.qtd_agrupada || 1
                };
                colInfoTiosPat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            }
            colTioP -= wTio;
        });

        const tiasPatProcessadas = this.consolidarFratria(tiasPat, {
            getTemConjuge: t => (conjugesPorParceiro[t.codA] || []).length > 0,
            getTemFilhos: t => (primosPorTioPat[t.codA] || []).length > 0
        });

        tiasPatProcessadas.forEach((tia, i) => {
            const codA = tia.codA || `B${i + 2}`;
            const k = `tia_pat_${codA}`;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const primosDeste = this.consolidarFratria(primosPorTioPat[codA] || []);

            let wPrimos = 0;
            primosDeste.forEach((primo, pIdx) => {
                const bPrimo = primo.codB || (pIdx + 1);
                const codPrimoCompleto = `${codA}.${bPrimo}`;
                const conjsPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                wPrimos += (conjsPrimo.length > 0 ? 2 : 1);
            });
            const temConj = conjugesDeste.length > 0;
            const wTio = Math.max(temConj ? 2 : 1, wPrimos || 1);
            const colStartBranch = colTioP - wTio + 1;
            const colStartPrimos = colStartBranch + Math.floor((wTio - (wPrimos || 1)) / 2);

            if (temConj) {
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_tia_pat_${codA}`;
                const offsetCouple = Math.floor((wTio - 2) / 2);
                const colConj = colStartBranch + offsetCouple;
                const colPessoa = colConj + 1;

                membros[k] = {
                    id: k, dados: tia, sexo: tia.sexo || 'F',
                    afetado: this.isMembroAfetado(tia),
                    textos: this.extrairTextosDiagnostico(tia),
                    label: tia.label || tia.parentesco || `Tia P. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tia.qtd_agrupada || 1
                };
                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || (tia.sexo === 'M' ? 'F' : 'M'),
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Cônjuge da ${tia.parentesco || codA}`,
                    col: colConj, row: 5
                };
                conexoes.push({
                    tipo: 'casamento', membroA: k, membroB: chaveConj,
                    row: 5, colA: Math.min(colPessoa, colConj), colB: Math.max(colPessoa, colConj)
                });
                colInfoTiosPat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            } else {
                const colPessoa = colStartBranch + Math.floor((wTio - 1) / 2);
                membros[k] = {
                    id: k, dados: tia, sexo: tia.sexo || 'F',
                    afetado: this.isMembroAfetado(tia),
                    textos: this.extrairTextosDiagnostico(tia),
                    label: tia.label || tia.parentesco || `Tia P. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tia.qtd_agrupada || 1
                };
                colInfoTiosPat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            }
            colTioP -= wTio;
        });

        let colTioM = (membros['padrasto'] ? membros['padrasto'].col : colMom) + 1;
        const colInfoTiosMat = {};

        const tiosMatProcessados = this.consolidarFratria(tiosMat, {
            getTemConjuge: t => (conjugesPorParceiro[t.codA] || []).length > 0,
            getTemFilhos: t => (primosPorTioMat[t.codA] || []).length > 0
        });

        tiosMatProcessados.forEach((tio, i) => {
            const codA = tio.codA || `C${i + 2}`;
            const k = `tio_mat_${codA}`;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const primosDeste = this.consolidarFratria(primosPorTioMat[codA] || []);

            let wPrimos = 0;
            primosDeste.forEach((primo, pIdx) => {
                const bPrimo = primo.codB || (pIdx + 1);
                const codPrimoCompleto = `${codA}.${bPrimo}`;
                const conjsPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                wPrimos += (conjsPrimo.length > 0 ? 2 : 1);
            });
            const temConj = conjugesDeste.length > 0;
            const wTio = Math.max(temConj ? 2 : 1, wPrimos || 1);
            const colStartBranch = colTioM;
            const colStartPrimos = colStartBranch + Math.floor((wTio - (wPrimos || 1)) / 2);

            if (temConj) {
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_tio_mat_${codA}`;
                const offsetCouple = Math.floor((wTio - 2) / 2);
                const colPessoa = colStartBranch + offsetCouple;
                const colConj = colPessoa + 1;

                membros[k] = {
                    id: k, dados: tio, sexo: tio.sexo || 'M',
                    afetado: this.isMembroAfetado(tio),
                    textos: this.extrairTextosDiagnostico(tio),
                    label: tio.label || tio.parentesco || `Tio M. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tio.qtd_agrupada || 1
                };
                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || (tio.sexo === 'M' ? 'F' : 'M'),
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Cônjuge do ${tio.parentesco || codA}`,
                    col: colConj, row: 5
                };
                conexoes.push({
                    tipo: 'casamento', membroA: k, membroB: chaveConj,
                    row: 5, colA: Math.min(colPessoa, colConj), colB: Math.max(colPessoa, colConj)
                });
                colInfoTiosMat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            } else {
                const colPessoa = colStartBranch + Math.floor((wTio - 1) / 2);
                membros[k] = {
                    id: k, dados: tio, sexo: tio.sexo || 'M',
                    afetado: this.isMembroAfetado(tio),
                    textos: this.extrairTextosDiagnostico(tio),
                    label: tio.label || tio.parentesco || `Tio M. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tio.qtd_agrupada || 1
                };
                colInfoTiosMat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            }
            colTioM += wTio;
        });

        const tiasMatProcessadas = this.consolidarFratria(tiasMat, {
            getTemConjuge: t => (conjugesPorParceiro[t.codA] || []).length > 0,
            getTemFilhos: t => (primosPorTioMat[t.codA] || []).length > 0
        });

        tiasMatProcessadas.forEach((tia, i) => {
            const codA = tia.codA || `C${i + 2}`;
            const k = `tia_mat_${codA}`;
            const conjugesDeste = conjugesPorParceiro[codA] || [];
            const primosDeste = this.consolidarFratria(primosPorTioMat[codA] || []);

            let wPrimos = 0;
            primosDeste.forEach((primo, pIdx) => {
                const bPrimo = primo.codB || (pIdx + 1);
                const codPrimoCompleto = `${codA}.${bPrimo}`;
                const conjsPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                wPrimos += (conjsPrimo.length > 0 ? 2 : 1);
            });
            const temConj = conjugesDeste.length > 0;
            const wTio = Math.max(temConj ? 2 : 1, wPrimos || 1);
            const colStartBranch = colTioM;
            const colStartPrimos = colStartBranch + Math.floor((wTio - (wPrimos || 1)) / 2);

            if (temConj) {
                const cDados = conjugesDeste[0].dados;
                const chaveConj = `conjuge_tia_mat_${codA}`;
                const offsetCouple = Math.floor((wTio - 2) / 2);
                const colPessoa = colStartBranch + offsetCouple;
                const colConj = colPessoa + 1;

                membros[k] = {
                    id: k, dados: tia, sexo: tia.sexo || 'F',
                    afetado: this.isMembroAfetado(tia),
                    textos: this.extrairTextosDiagnostico(tia),
                    label: tia.label || tia.parentesco || `Tia M. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tia.qtd_agrupada || 1
                };
                membros[chaveConj] = {
                    id: chaveConj, dados: cDados, sexo: cDados.sexo || (tia.sexo === 'M' ? 'F' : 'M'),
                    afetado: this.isMembroAfetado(cDados),
                    textos: this.extrairTextosDiagnostico(cDados),
                    label: cDados.parentesco || `Cônjuge da ${tia.parentesco || codA}`,
                    col: colConj, row: 5
                };
                conexoes.push({
                    tipo: 'casamento', membroA: k, membroB: chaveConj,
                    row: 5, colA: Math.min(colPessoa, colConj), colB: Math.max(colPessoa, colConj)
                });
                colInfoTiosMat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            } else {
                const colPessoa = colStartBranch + Math.floor((wTio - 1) / 2);
                membros[k] = {
                    id: k, dados: tia, sexo: tia.sexo || 'F',
                    afetado: this.isMembroAfetado(tia),
                    textos: this.extrairTextosDiagnostico(tia),
                    label: tia.label || tia.parentesco || `Tia M. ${i + 1}`,
                    col: colPessoa, row: 5,
                    qtd_agrupada: tia.qtd_agrupada || 1
                };
                colInfoTiosMat[codA] = { colStartPrimos, wBranch: wTio, tioNoCol: colPessoa };
            }
            colTioM += wTio;
        });

        // --- GERAÇÃO 9: PRIMOS PATERNOS (ALINHADOS SOB OS RESPECTIVOS TIOS/TIAS PATERNOS COM HASTE VERTICAL) ---
        Object.keys(primosPorTioPat).forEach(codATio => {
            const primosDeste = this.consolidarFratria(primosPorTioPat[codATio]);
            if (!primosDeste || primosDeste.length === 0) return;
            const tioNo = membros[`tio_pat_${codATio}`] || membros[`tia_pat_${codATio}`];
            const conjugeNo = membros[`conjuge_tio_pat_${codATio}`] || membros[`conjuge_tia_pat_${codATio}`];
            const infoTio = colInfoTiosPat[codATio];
            let cP = infoTio ? infoTio.colStartPrimos : (conjugeNo ? Math.min(tioNo.col, conjugeNo.col) : (tioNo ? tioNo.col : colCentro - 3));
            const colsPrimos = [];

            primosDeste.forEach((primo, idx) => {
                const bPrimo = primo.codB || (idx + 1);
                const chave = `primo_pat_${codATio}_${idx}`;
                membros[chave] = {
                    id: chave, dados: primo, sexo: primo.sexo || 'M',
                    afetado: this.isMembroAfetado(primo),
                    textos: this.extrairTextosDiagnostico(primo),
                    label: primo.label || primo.parentesco || `Primo P. ${idx + 1}`,
                    col: cP, row: 9,
                    qtd_agrupada: primo.qtd_agrupada || 1
                };
                colsPrimos.push(cP);

                // Cônjuge do Primo Paterno (ex: Z1.B2 com b=1 -> chave codParceiro "B2.1")
                const codPrimoCompleto = `${codATio}.${bPrimo}`;
                const conjugesDoPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                if (conjugesDoPrimo.length > 0) {
                    const cDados = conjugesDoPrimo[0].dados;
                    const chaveConjPrimo = `conjuge_${chave}`;
                    const colConjPrimo = cP + 1;
                    membros[chaveConjPrimo] = {
                        id: chaveConjPrimo, dados: cDados,
                        sexo: cDados.sexo || (primo.sexo === 'M' ? 'F' : 'M'),
                        afetado: this.isMembroAfetado(cDados),
                        textos: this.extrairTextosDiagnostico(cDados),
                        label: cDados.parentesco || `Cônjuge do Primo`,
                        col: colConjPrimo, row: 9
                    };
                    conexoes.push({
                        tipo: 'casamento', membroA: chave, membroB: chaveConjPrimo,
                        row: 9, colA: cP, colB: colConjPrimo
                    });
                    cP += 2;
                } else {
                    cP++;
                }
            });

            if (tioNo) {
                const casalColA = conjugeNo ? Math.min(tioNo.col, conjugeNo.col) : tioNo.col;
                const casalColB = conjugeNo ? Math.max(tioNo.col, conjugeNo.col) : tioNo.col;
                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: 5,
                    colA: casalColA,
                    colB: casalColB,
                    connectorRow: 8,
                    childrenRow: 9,
                    childCols: colsPrimos,
                    parentA: tioNo.id,
                    parentB: conjugeNo ? conjugeNo.id : null
                });
            }
        });

        // --- GERAÇÃO 9: PRIMOS MATERNOS (ALINHADOS SOB OS RESPECTIVOS TIOS/TIAS MATERNOS COM HASTE VERTICAL) ---
        Object.keys(primosPorTioMat).forEach(codATio => {
            const primosDeste = this.consolidarFratria(primosPorTioMat[codATio]);
            if (!primosDeste || primosDeste.length === 0) return;
            const tioNo = membros[`tio_mat_${codATio}`] || membros[`tia_mat_${codATio}`];
            const conjugeNo = membros[`conjuge_tio_mat_${codATio}`] || membros[`conjuge_tia_mat_${codATio}`];
            const infoTio = colInfoTiosMat[codATio];
            let cP = infoTio ? infoTio.colStartPrimos : (conjugeNo ? Math.min(tioNo.col, conjugeNo.col) : (tioNo ? tioNo.col : colCentro + 3));
            const colsPrimos = [];

            primosDeste.forEach((primo, idx) => {
                const bPrimo = primo.codB || (idx + 1);
                const chave = `primo_mat_${codATio}_${idx}`;
                membros[chave] = {
                    id: chave, dados: primo, sexo: primo.sexo || 'F',
                    afetado: this.isMembroAfetado(primo),
                    textos: this.extrairTextosDiagnostico(primo),
                    label: primo.label || primo.parentesco || `Primo M. ${idx + 1}`,
                    col: cP, row: 9,
                    qtd_agrupada: primo.qtd_agrupada || 1
                };
                colsPrimos.push(cP);

                // Cônjuge do Primo Materno (ex: Z1.C2 com b=1 -> chave codParceiro "C2.1")
                const codPrimoCompleto = `${codATio}.${bPrimo}`;
                const conjugesDoPrimo = conjugesPorParceiro[codPrimoCompleto] || [];
                if (conjugesDoPrimo.length > 0) {
                    const cDados = conjugesDoPrimo[0].dados;
                    const chaveConjPrimo = `conjuge_${chave}`;
                    const colConjPrimo = cP + 1;
                    membros[chaveConjPrimo] = {
                        id: chaveConjPrimo, dados: cDados,
                        sexo: cDados.sexo || (primo.sexo === 'M' ? 'F' : 'M'),
                        afetado: this.isMembroAfetado(cDados),
                        textos: this.extrairTextosDiagnostico(cDados),
                        label: cDados.parentesco || `Cônjuge do Primo`,
                        col: colConjPrimo, row: 9
                    };
                    conexoes.push({
                        tipo: 'casamento', membroA: chave, membroB: chaveConjPrimo,
                        row: 9, colA: cP, colB: colConjPrimo
                    });
                    cP += 2;
                } else {
                    cP++;
                }
            });

            if (tioNo) {
                const casalColA = conjugeNo ? Math.min(tioNo.col, conjugeNo.col) : tioNo.col;
                const casalColB = conjugeNo ? Math.max(tioNo.col, conjugeNo.col) : tioNo.col;
                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: 5,
                    colA: casalColA,
                    colB: casalColB,
                    connectorRow: 8,
                    childrenRow: 9,
                    childCols: colsPrimos,
                    parentA: tioNo.id,
                    parentB: conjugeNo ? conjugeNo.id : null
                });
            }
        });

        // --- GERAÇÃO 9: MEIOS-IRMÃOS (Linha 9 - Mesma geração dos Irmãos e Probando) ---
        if (meiosPatProcessados.length > 0 && membros['madrasta'] && membros['dad']) {
            const colStartPH = membros['madrasta'].col + 1;
            const colsFilhosPH = [];
            meiosPatProcessados.forEach((mp, i) => {
                const codB = mp.codB || (i + 1);
                const k = `p_h_${mp.codA || 'B1'}_${codB}`;
                const colThisChild = colStartPH + i;
                membros[k] = {
                    id: k, dados: mp, sexo: mp.sexo || 'M',
                    afetado: this.isMembroAfetado(mp),
                    textos: this.extrairTextosDiagnostico(mp),
                    label: mp.label || mp.parentesco || `Meio-Irmão P. ${i + 1}`,
                    col: colThisChild, row: 9,
                    qtd_agrupada: mp.qtd_agrupada || 1
                };
                colsFilhosPH.push(colThisChild);
            });
            conexoes.push({
                tipo: 'descendencia_grupo', casalRow: 5,
                colA: membros['madrasta'].col, colB: membros['dad'].col,
                connectorRow: 8, childrenRow: 9, childCols: colsFilhosPH
            });
        }

        if (meiosMatProcessados.length > 0 && membros['mom'] && membros['padrasto']) {
            const colStartMH = membros['mom'].col + 1;
            const colsFilhosMH = [];
            meiosMatProcessados.forEach((mm, i) => {
                const codB = mm.codB || (i + 1);
                const k = `m_h_${mm.codA || 'C1'}_${codB}`;
                const colThisChild = colStartMH + i;
                membros[k] = {
                    id: k, dados: mm, sexo: mm.sexo || 'F',
                    afetado: this.isMembroAfetado(mm),
                    textos: this.extrairTextosDiagnostico(mm),
                    label: mm.label || mm.parentesco || `Meio-Irmão M. ${i + 1}`,
                    col: colThisChild, row: 9,
                    qtd_agrupada: mm.qtd_agrupada || 1
                };
                colsFilhosMH.push(colThisChild);
            });
            conexoes.push({
                tipo: 'descendencia_grupo', casalRow: 5,
                colA: membros['mom'].col, colB: membros['padrasto'].col,
                connectorRow: 8, childrenRow: 9, childCols: colsFilhosMH
            });
        }

        // --- GERAÇÃO 11: FILHOS DO PROBANDO (Centralizados sob o casal Probando) ---
        const filhosProcessados = this.consolidarFratria(filhosProbando, {
            getTemConjuge: f => (conjugesPorParceiro[`A1.${f.codB}`] || []).length > 0,
            getTemFilhos: f => (netosPorFilho[`A1.${f.codB}`] || []).length > 0
        });
        if (filhosProcessados.length > 0) {
            let colFilhoStart = colFilhoStartPre;
            const colsFilhos = [];

            filhosProcessados.forEach((filho, idx) => {
                const codB = filho.codB || (idx + 1);
                const chaveFilho = `son_${codB}`;
                const chaveFilhoCod = `A1.${codB}`;
                const conjugesDoFilho = conjugesPorParceiro[chaveFilhoCod] || [];
                const temConj = conjugesDoFilho.length > 0;

                let wNetos = 0;
                const netosDeste = this.consolidarFratria(netosPorFilho[chaveFilhoCod] || []);
                netosDeste.forEach((neto, nIdx) => {
                    const cNetoNum = neto.codC || (nIdx + 1);
                    const conjsNeto = conjugesPorParceiro[`${chaveFilhoCod}.${cNetoNum}`] || [];
                    wNetos += (conjsNeto.length > 0 ? 2 : 1);
                });
                const wFilho = Math.max(temConj ? 2 : 1, wNetos || 1);
                const colStartNetos = colFilhoStart + Math.floor((wFilho - (wNetos || 1)) / 2);

                let colPessoa, colNora;
                if (temConj) {
                    const offsetCouple = Math.floor((wFilho - 2) / 2);
                    colPessoa = colFilhoStart + offsetCouple;
                    colNora = colPessoa + 1;
                    const nora = conjugesDoFilho[0].dados;
                    const chaveNora = `conjuge_${chaveFilho}`;

                    membros[chaveFilho] = {
                        id: chaveFilho, dados: filho, sexo: filho.sexo || 'M',
                        afetado: this.isMembroAfetado(filho),
                        textos: this.extrairTextosDiagnostico(filho),
                        label: filho.label || filho.parentesco || `Filho ${codB}`,
                        col: colPessoa, row: 11,
                        qtd_agrupada: filho.qtd_agrupada || 1
                    };
                    membros[chaveNora] = {
                        id: chaveNora, dados: nora, sexo: nora.sexo || (filho.sexo === 'M' ? 'F' : 'M'),
                        afetado: this.isMembroAfetado(nora),
                        textos: this.extrairTextosDiagnostico(nora),
                        label: nora.parentesco || `Cônjuge ${filho.parentesco || codB}`,
                        col: colNora, row: 11
                    };
                    conexoes.push({
                        tipo: 'casamento', membroA: chaveFilho, membroB: chaveNora,
                        row: 11, colA: colPessoa, colB: colNora
                    });
                } else {
                    const offsetPerson = Math.floor((wFilho - 1) / 2);
                    colPessoa = colFilhoStart + offsetPerson;
                    membros[chaveFilho] = {
                        id: chaveFilho, dados: filho, sexo: filho.sexo || 'M',
                        afetado: this.isMembroAfetado(filho),
                        textos: this.extrairTextosDiagnostico(filho),
                        label: filho.label || filho.parentesco || `Filho ${codB}`,
                        col: colPessoa, row: 11,
                        qtd_agrupada: filho.qtd_agrupada || 1
                    };
                }
                colsFilhos.push(colPessoa);

                colInfoFilhos[chaveFilhoCod] = {
                    colStartNetos,
                    wBranch: wFilho,
                    filhoNoCol: colPessoa
                };
                colFilhoStart += wFilho;
            });

            const probColA = membros['conjuge_probando'] ? Math.min(colCentro, colConjugeProb) : colCentro;
            const probColB = membros['conjuge_probando'] ? Math.max(colCentro, colConjugeProb) : colCentro;
            conexoes.push({
                tipo: 'descendencia_grupo', casalRow: 9, colA: probColA, colB: probColB,
                connectorRow: 10, childrenRow: 11, childCols: colsFilhos,
                parentA: chaveProb,
                parentB: membros['conjuge_probando'] ? 'conjuge_probando' : null
            });
        }

        // --- GERAÇÃO 11: SOBRINHOS (ALINHADOS SOB O IRMÃO CORRETO!) ---
        Object.keys(sobrinhosPorIrmao).forEach(codAIrmao => {
            const sobrinhosDeste = this.consolidarFratria(sobrinhosPorIrmao[codAIrmao], {
                getTemFilhos: sob => {
                    const bSob = sob.codB || 1;
                    return (sobrinhosNetosPorSobrinho[`${codAIrmao}.${bSob}`] || []).length > 0;
                }
            });
            if (!sobrinhosDeste || sobrinhosDeste.length === 0) return;
            const chaveIrmao = `bro_${codAIrmao}`;
            const chaveIrma = `sis_${codAIrmao}`;
            const irmaoNo = membros[chaveIrmao] || membros[chaveIrma];

            if (irmaoNo) {
                const conjugeNo = membros[`conjuge_${codAIrmao}`];
                const infoIrmao = colInfoIrmaos[codAIrmao];
                let cSob = infoIrmao ? infoIrmao.colStartSobrinhos : (conjugeNo ? Math.min(irmaoNo.col, conjugeNo.col) : irmaoNo.col);
                const colsSobrinhos = [];

                sobrinhosDeste.forEach((sob, idx) => {
                    const bSob = sob.codB || (idx + 1);
                    const chaveSob = `sob_${codAIrmao}_${idx}`;
                    membros[chaveSob] = {
                        id: chaveSob, dados: sob, sexo: sob.sexo || 'M',
                        afetado: this.isMembroAfetado(sob),
                        textos: this.extrairTextosDiagnostico(sob),
                        label: sob.label || sob.parentesco || `Sobrinho ${idx + 1}`,
                        col: cSob, row: 11,
                        qtd_agrupada: sob.qtd_agrupada || 1
                    };
                    colsSobrinhos.push(cSob);

                    // Mapeamento para recuperar o nó do sobrinho por seus sobrinhos-netos
                    const codSobCompleto = `${codAIrmao}.${bSob}`;
                    mapaNosSobrinhos[codSobCompleto] = chaveSob;

                    // Cônjuge do Sobrinho (ex: Z1.A2 com b=1 -> chave codParceiro "A2.1")
                    const conjugesDoSob = conjugesPorParceiro[codSobCompleto] || [];
                    if (conjugesDoSob.length > 0) {
                        const cDados = conjugesDoSob[0].dados;
                        const chaveConjSob = `conjuge_${chaveSob}`;
                        const colConjSob = cSob + 1;
                        membros[chaveConjSob] = {
                            id: chaveConjSob, dados: cDados,
                            sexo: cDados.sexo || (sob.sexo === 'M' ? 'F' : 'M'),
                            afetado: this.isMembroAfetado(cDados),
                            textos: this.extrairTextosDiagnostico(cDados),
                            label: cDados.parentesco || `Cônjuge do Sobrinho`,
                            col: colConjSob, row: 11
                        };
                        conexoes.push({
                            tipo: 'casamento', membroA: chaveSob, membroB: chaveConjSob,
                            row: 11, colA: cSob, colB: colConjSob
                        });
                        cSob += 2;
                    } else {
                        cSob++;
                    }
                });

                const casalColA = conjugeNo ? Math.min(irmaoNo.col, conjugeNo.col) : irmaoNo.col;
                const casalColB = conjugeNo ? Math.max(irmaoNo.col, conjugeNo.col) : irmaoNo.col;
                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: 9,
                    colA: casalColA,
                    colB: casalColB,
                    connectorRow: 10,
                    childrenRow: 11,
                    childCols: colsSobrinhos,
                    parentA: irmaoNo.id,
                    parentB: conjugeNo ? `conjuge_${codAIrmao}` : null
                });
            }
        });

        // --- GERAÇÃO 13: NETOS (Alinhados sob os respectivos Filhos) ---
        Object.keys(netosPorFilho).forEach(chaveFilhoCod => {
            const netosDeste = this.consolidarFratria(netosPorFilho[chaveFilhoCod], {
                getTemFilhos: n => {
                    const cNum = n.codC || 1;
                    return (bisnetosPorNeto[`${chaveFilhoCod}.${cNum}`] || []).length > 0;
                }
            });
            if (!netosDeste || netosDeste.length === 0) return;
            const b = chaveFilhoCod.replace('A1.', '');
            const chaveFilho = `son_${b}`;
            const filhoNo = membros[chaveFilho];

            if (filhoNo) {
                const noraNo = membros[`conjuge_${chaveFilho}`];
                const infoFilho = colInfoFilhos[chaveFilhoCod];
                let cNeto = infoFilho ? infoFilho.colStartNetos : (noraNo ? Math.min(filhoNo.col, noraNo.col) : filhoNo.col);
                const colsNetos = [];

                netosDeste.forEach((neto, idx) => {
                    const cNetoNum = neto.codC || (idx + 1);
                    const chaveNeto = `neto_${b}_${idx}`;
                    membros[chaveNeto] = {
                        id: chaveNeto, dados: neto, sexo: neto.sexo || 'M',
                        afetado: this.isMembroAfetado(neto),
                        textos: this.extrairTextosDiagnostico(neto),
                        label: neto.label || neto.parentesco || `Neto ${idx + 1}`,
                        col: cNeto, row: 13,
                        qtd_agrupada: neto.qtd_agrupada || 1
                    };
                    colsNetos.push(cNeto);

                    // Mapeamento para recuperar o nó do neto por seus bisnetos
                    const codNetoCompleto = `A1.${b}.${cNetoNum}`;
                    mapaNosNetos[codNetoCompleto] = chaveNeto;

                    // Cônjuge do Neto (ex: Z1.A1 com b=1, c=1 -> chave codParceiro "A1.1.1")
                    const conjugesDoNeto = conjugesPorParceiro[codNetoCompleto] || [];
                    if (conjugesDoNeto.length > 0) {
                        const cDados = conjugesDoNeto[0].dados;
                        const chaveConjNeto = `conjuge_${chaveNeto}`;
                        const colConjNeto = cNeto + 1;
                        membros[chaveConjNeto] = {
                            id: chaveConjNeto, dados: cDados,
                            sexo: cDados.sexo || (neto.sexo === 'M' ? 'F' : 'M'),
                            afetado: this.isMembroAfetado(cDados),
                            textos: this.extrairTextosDiagnostico(cDados),
                            label: cDados.parentesco || `Cônjuge do Neto`,
                            col: colConjNeto, row: 13
                        };
                        conexoes.push({
                            tipo: 'casamento', membroA: chaveNeto, membroB: chaveConjNeto,
                            row: 13, colA: cNeto, colB: colConjNeto
                        });
                        cNeto += 2;
                    } else {
                        cNeto++;
                    }
                });

                const casalColA = noraNo ? Math.min(filhoNo.col, noraNo.col) : filhoNo.col;
                const casalColB = noraNo ? Math.max(filhoNo.col, noraNo.col) : filhoNo.col;
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 11, colA: casalColA, colB: casalColB,
                    connectorRow: 12, childrenRow: 13, childCols: colsNetos,
                    parentA: chaveFilho,
                    parentB: noraNo ? `conjuge_${chaveFilho}` : null
                });
            }
        });

        // --- GERAÇÃO 13: SOBRINHOS-NETOS (Alinhados sob os respectivos Sobrinhos na Linha 11) ---
        const chavesSobOrdenadas = Object.keys(sobrinhosNetosPorSobrinho).sort((k1, k2) => {
            const sobId1 = mapaNosSobrinhos[k1];
            const sobId2 = mapaNosSobrinhos[k2];
            const s1 = sobId1 ? membros[sobId1] : null;
            const s2 = sobId2 ? membros[sobId2] : null;
            const col1 = s1 ? s1.col : 0;
            const col2 = s2 ? s2.col : 0;
            return col1 - col2;
        });

        let minColSobNeto = 0;
        chavesSobOrdenadas.forEach(chaveSobCod => {
            const sobNetosDeste = this.consolidarFratria(sobrinhosNetosPorSobrinho[chaveSobCod]);
            if (!sobNetosDeste || sobNetosDeste.length === 0) return;

            const sobId = mapaNosSobrinhos[chaveSobCod];
            let sobNo = sobId ? membros[sobId] : null;

            // Fallback se o sobrinho específico não foi cadastrado diretamente na tabela
            if (!sobNo) {
                const partes = chaveSobCod.split('.');
                const codAIrmao = partes[0] || 'A2';
                sobNo = membros[`bro_${codAIrmao}`] || membros[`sis_${codAIrmao}`] || membros['probando'];
            }

            if (sobNo) {
                const conjugeSobNo = sobId ? membros[`conjuge_${sobId}`] : null;
                const colBase = conjugeSobNo
                    ? Math.round((sobNo.col + conjugeSobNo.col) / 2)
                    : sobNo.col;

                // Calcula largura total necessária
                let totalWidth = 0;
                sobNetosDeste.forEach((sn, idx) => {
                    const strC = String(sn.codC || "").trim();
                    const cNum = parseInt(strC, 10) || (idx + 1);
                    const codSNCompleto = `${chaveSobCod}.${cNum}`;
                    const hasConj = (conjugesPorParceiro[codSNCompleto] || []).length > 0;
                    totalWidth += hasConj ? 2 : 1;
                });

                let cSobNeto = Math.max(colBase - Math.floor(totalWidth / 2), minColSobNeto);

                // Evita sobreposição com outros nós na mesma linha 13
                const colunasOcupadasRow13 = new Set(Object.values(membros).filter(m => m.row === 13).map(m => m.col));
                while (Array.from({ length: totalWidth }, (_, i) => cSobNeto + i).some(c => colunasOcupadasRow13.has(c))) {
                    cSobNeto++;
                }

                const colsSobNetos = [];

                sobNetosDeste.forEach((sn, idx) => {
                    const strC = String(sn.codC || "").trim();
                    const cNum = parseInt(strC, 10) || (idx + 1);
                    const chaveSN = `sob_neto_${chaveSobCod.replace(/\./g, '_')}_${idx}`;

                    membros[chaveSN] = {
                        id: chaveSN,
                        dados: sn,
                        sexo: sn.sexo || 'M',
                        afetado: this.isMembroAfetado(sn),
                        textos: this.extrairTextosDiagnostico(sn),
                        label: sn.label || sn.parentesco || `Sobrinho-Neto ${idx + 1}`,
                        col: cSobNeto,
                        row: 13,
                        qtd_agrupada: sn.qtd_agrupada || 1
                    };
                    colsSobNetos.push(cSobNeto);

                    // Cônjuge do Sobrinho-Neto (ex: Z1.A2 com codB=1, codC=1 -> chave codParceiro "A2.1.1")
                    const codSNCompleto = `${chaveSobCod}.${cNum}`;
                    const conjugesDoSN = conjugesPorParceiro[codSNCompleto] || [];
                    if (conjugesDoSN.length > 0) {
                        const cDados = conjugesDoSN[0].dados;
                        const chaveConjSN = `conjuge_${chaveSN}`;
                        const colConjSN = cSobNeto + 1;
                        membros[chaveConjSN] = {
                            id: chaveConjSN,
                            dados: cDados,
                            sexo: cDados.sexo || (sn.sexo === 'M' ? 'F' : 'M'),
                            afetado: this.isMembroAfetado(cDados),
                            textos: this.extrairTextosDiagnostico(cDados),
                            label: cDados.parentesco || `Cônjuge do Sobrinho-Neto`,
                            col: colConjSN,
                            row: 13
                        };
                        conexoes.push({
                            tipo: 'casamento',
                            membroA: chaveSN,
                            membroB: chaveConjSN,
                            row: 13,
                            colA: cSobNeto,
                            colB: colConjSN
                        });
                        cSobNeto += 2;
                    } else {
                        cSobNeto++;
                    }
                });

                minColSobNeto = cSobNeto;

                const cRow = sobNo.row === 11 ? 12 : 10;
                const casalColA = conjugeSobNo ? Math.min(sobNo.col, conjugeSobNo.col) : sobNo.col;
                const casalColB = conjugeSobNo ? Math.max(sobNo.col, conjugeSobNo.col) : sobNo.col;
                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: sobNo.row,
                    colA: casalColA,
                    colB: casalColB,
                    connectorRow: cRow,
                    childrenRow: 13,
                    childCols: colsSobNetos,
                    parentA: sobNo.id,
                    parentB: conjugeSobNo ? conjugeSobNo.id : null
                });
            }
        });

        // --- GERAÇÃO 15: BISNETOS (Alinhados sob os respectivos Netos) ---
        let minColBisneto = 0;
        Object.keys(bisnetosPorNeto).forEach(chaveNetoCod => {
            const bisnetosDeste = this.consolidarFratria(bisnetosPorNeto[chaveNetoCod]);
            if (!bisnetosDeste || bisnetosDeste.length === 0) return;

            const netoId = mapaNosNetos[chaveNetoCod];
            let netoNo = netoId ? membros[netoId] : null;

            // Fallback se o neto específico não foi cadastrado diretamente
            if (!netoNo) {
                const partes = chaveNetoCod.split('.');
                const b = partes[1] || '1';
                netoNo = membros[`son_${b}`] || membros['probando'];
            }

            if (netoNo) {
                const conjugeNetoNo = netoId ? membros[`conjuge_${netoId}`] : null;
                const colBase = conjugeNetoNo
                    ? Math.round((netoNo.col + conjugeNetoNo.col) / 2)
                    : netoNo.col;
                let cBis = Math.max(colBase - Math.floor(bisnetosDeste.length / 2), minColBisneto);
                const colsBisnetos = [];

                bisnetosDeste.forEach((bisneto, idx) => {
                    const strC = String(bisneto.codC || "").trim();
                    let dBisnetoNum = idx + 1;
                    if (strC.includes(".")) {
                        const parts = strC.split(".");
                        dBisnetoNum = parseInt(parts[1], 10) || (idx + 1);
                    }
                    const partesChave = chaveNetoCod.split('.');
                    const b = partesChave[1] || '1';
                    const c = partesChave[2] || '1';

                    const chaveBisneto = `bisneto_${b}_${c}_${idx}`;
                    membros[chaveBisneto] = {
                        id: chaveBisneto,
                        dados: bisneto,
                        sexo: bisneto.sexo || 'M',
                        afetado: this.isMembroAfetado(bisneto),
                        textos: this.extrairTextosDiagnostico(bisneto),
                        label: bisneto.label || bisneto.parentesco || `Bisneto ${idx + 1}`,
                        col: cBis,
                        row: 15,
                        qtd_agrupada: bisneto.qtd_agrupada || 1
                    };
                    colsBisnetos.push(cBis);

                    // Cônjuge do Bisneto (ex: Z1.A1 com b=1, codC="1.1" -> parceiro "A1.1.1.1")
                    const codBisnetoCompleto = `${chaveNetoCod}.${dBisnetoNum}`;
                    const conjugesDoBisneto = conjugesPorParceiro[codBisnetoCompleto] || [];
                    if (conjugesDoBisneto.length > 0) {
                        const cDados = conjugesDoBisneto[0].dados;
                        const chaveConjBisneto = `conjuge_${chaveBisneto}`;
                        const colConjBis = cBis + 1;
                        membros[chaveConjBisneto] = {
                            id: chaveConjBisneto,
                            dados: cDados,
                            sexo: cDados.sexo || (bisneto.sexo === 'M' ? 'F' : 'M'),
                            afetado: this.isMembroAfetado(cDados),
                            textos: this.extrairTextosDiagnostico(cDados),
                            label: cDados.parentesco || `Cônjuge do Bisneto`,
                            col: colConjBis,
                            row: 15
                        };
                        conexoes.push({
                            tipo: 'casamento',
                            membroA: chaveBisneto,
                            membroB: chaveConjBisneto,
                            row: 15,
                            colA: cBis,
                            colB: colConjBis
                        });
                        cBis += 2;
                    } else {
                        cBis++;
                    }
                });

                minColBisneto = cBis + 1;

                if (colsBisnetos.length > 0) {
                    const casalColA = conjugeNetoNo ? Math.min(netoNo.col, conjugeNetoNo.col) : netoNo.col;
                    const casalColB = conjugeNetoNo ? Math.max(netoNo.col, conjugeNetoNo.col) : netoNo.col;
                    conexoes.push({
                        tipo: 'descendencia_grupo',
                        casalRow: netoNo.row || 13,
                        colA: casalColA,
                        colB: casalColB,
                        connectorRow: 14,
                        childrenRow: 15,
                        childCols: colsBisnetos
                    });
                }
            }
        });

        // --- GERAÇÃO 3: AVÓS E TIOS-AVÓS (Acima dos Pais e Tios) ---
        // Coleta fratria paterna (Pai + Tios e Tias Paternos)
        const colsFilhosPat = [];
        if (membros['dad']) colsFilhosPat.push(membros['dad'].col);
        Object.keys(membros).forEach(k => {
            if ((k.startsWith('tio_pat_') || k.startsWith('tia_pat_')) && membros[k].row === 5) {
                colsFilhosPat.push(membros[k].col);
            }
        });
        colsFilhosPat.sort((a, b) => a - b);

        let colAvoPat = colDad - 1;
        let colAvoaPat = colDad + 1;
        if (colsFilhosPat.length > 1) {
            const minC = colsFilhosPat[0];
            const maxC = colsFilhosPat[colsFilhosPat.length - 1];
            const midC = (minC + maxC) / 2;
            colAvoPat = Math.floor(midC);
            colAvoaPat = colAvoPat + 1;
        }

        const avoPatM = porCodA["D1"];
        const avoaPatF = porCodA["E1"];
        if (avoPatM) {
            membros['avô_pat'] = {
                id: 'avô_pat', dados: avoPatM.dados, sexo: 'M',
                afetado: this.isMembroAfetado(avoPatM.dados),
                textos: this.extrairTextosDiagnostico(avoPatM.dados),
                label: avoPatM.dados.parentesco || 'Avô Paterno',
                col: colAvoPat, row: 3
            };
        }
        if (avoaPatF) {
            membros['avó_pat'] = {
                id: 'avó_pat', dados: avoaPatF.dados, sexo: 'F',
                afetado: this.isMembroAfetado(avoaPatF.dados),
                textos: this.extrairTextosDiagnostico(avoaPatF.dados),
                label: avoaPatF.dados.parentesco || 'Avó Paterna',
                col: colAvoaPat, row: 3
            };
        }
        if (membros['avô_pat'] && membros['avó_pat']) {
            conexoes.push({
                tipo: 'casamento', membroA: 'avô_pat', membroB: 'avó_pat',
                row: 3, colA: membros['avô_pat'].col, colB: membros['avó_pat'].col
            });
            if (colsFilhosPat.length > 0) {
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3, colA: membros['avô_pat'].col, colB: membros['avó_pat'].col,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosPat
                });
            }
        } else if (membros['avô_pat'] || membros['avó_pat']) {
            const avoUnico = membros['avô_pat'] || membros['avó_pat'];
            if (colsFilhosPat.length > 0) {
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3, colA: avoUnico.col, colB: avoUnico.col,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosPat
                });
            }
        }

        // Cônjuge do Avô Paterno (Z1.D1) e Meios-Tios Paternos de D1
        const meiosTiosPatDProcessados = this.consolidarFratria(meiosTiosPatD);
        const conjugesAvoPat = conjugesPorParceiro["D1"] || [];
        const temConjAvoPat = conjugesAvoPat.length > 0;
        if (temConjAvoPat || meiosTiosPatDProcessados.length > 0) {
            const cDados = temConjAvoPat ? conjugesAvoPat[0].dados : { parentesco: 'Cônjuge do Avô Paterno', sexo: 'F' };

            // Identifica as colunas já ocupadas por parentes paternos na Linha 5 (Pai, Tios, Tias e Cônjuges)
            const occupiedColsPatRow5 = Object.values(membros)
                .filter(m => m.row === 5 && m.col <= (membros['dad'] ? membros['dad'].col : colDad))
                .map(m => m.col);
            const minOccupiedPatRow5 = occupiedColsPatRow5.length > 0 ? Math.min(...occupiedColsPatRow5) : colDad;

            const numMTD = meiosTiosPatDProcessados.length;
            let colStartMTD;
            let colConjAvoPat;

            if (numMTD > 0) {
                // Aloca os meios-tios estritamente à esquerda de toda a fratria paterna (evita qualquer sobreposição com tios/tias)
                colStartMTD = minOccupiedPatRow5 - numMTD;
                colConjAvoPat = colStartMTD - 1;
            } else {
                colConjAvoPat = Math.min(colAvoPat - 2, minOccupiedPatRow5 - 1);
            }

            membros['conjuge_avo_pat'] = {
                id: 'conjuge_avo_pat', dados: cDados, sexo: cDados.sexo || 'F',
                afetado: this.isMembroAfetado(cDados),
                textos: this.extrairTextosDiagnostico(cDados),
                label: cDados.parentesco || (temConjAvoPat ? 'Cônjuge do Avô Paterno' : 'Cônjuge do Avô Pat. (Inf.)'),
                col: colConjAvoPat, row: 3, inferred: !temConjAvoPat
            };
            if (membros['avô_pat']) {
                conexoes.push({
                    tipo: temConjAvoPat ? 'casamento' : 'casamento_tracejado',
                    membroA: 'conjuge_avo_pat', membroB: 'avô_pat',
                    row: 3, colA: colConjAvoPat, colB: colAvoPat
                });
            }
            if (numMTD > 0) {
                const colsFilhosMTD = [];
                meiosTiosPatDProcessados.forEach((mt, i) => {
                    const k = `meio_tio_pat_d_${mt.codB || (i + 1)}`;
                    const colThisChild = colStartMTD + i;
                    membros[k] = {
                        id: k, dados: mt, sexo: mt.sexo || 'M',
                        afetado: this.isMembroAfetado(mt),
                        textos: this.extrairTextosDiagnostico(mt),
                        label: mt.label || mt.parentesco || `Meio-Tio P. ${i + 1}`,
                        col: colThisChild, row: 5,
                        qtd_agrupada: mt.qtd_agrupada || 1
                    };
                    colsFilhosMTD.push(colThisChild);
                });
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3,
                    colA: colConjAvoPat, colB: colAvoPat,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMTD
                });
            }
        }

        // Cônjuge da Avó Paterna (Z1.E1) e Meios-Tios Paternos de E1
        const meiosTiosPatEProcessados = this.consolidarFratria(meiosTiosPatE);
        const conjugesAvoaPat = conjugesPorParceiro["E1"] || [];
        const temConjAvoaPat = conjugesAvoaPat.length > 0;
        if (temConjAvoaPat || meiosTiosPatEProcessados.length > 0) {
            const cDados = temConjAvoaPat ? conjugesAvoaPat[0].dados : { parentesco: 'Cônjuge da Avó Paterna', sexo: 'M' };
            const distConjE = Math.max(2, meiosTiosPatEProcessados.length + 1);
            const colConjAvoaPat = colAvoaPat + distConjE;
            membros['conjuge_avoa_pat'] = {
                id: 'conjuge_avoa_pat', dados: cDados, sexo: cDados.sexo || 'M',
                afetado: this.isMembroAfetado(cDados),
                textos: this.extrairTextosDiagnostico(cDados),
                label: cDados.parentesco || (temConjAvoaPat ? 'Cônjuge da Avó Paterna' : 'Cônjuge da Avó Pat. (Inf.)'),
                col: colConjAvoaPat, row: 3, inferred: !temConjAvoaPat
            };
            if (membros['avó_pat']) {
                conexoes.push({
                    tipo: temConjAvoaPat ? 'casamento' : 'casamento_tracejado',
                    membroA: 'avó_pat', membroB: 'conjuge_avoa_pat',
                    row: 3, colA: colAvoaPat, colB: colConjAvoaPat
                });
            }
            if (meiosTiosPatEProcessados.length > 0) {
                const colStartMTE = colAvoaPat + 1;
                const colsFilhosMTE = [];
                meiosTiosPatEProcessados.forEach((mt, i) => {
                    const k = `meio_tio_pat_e_${mt.codB || (i + 1)}`;
                    let colThisChild = colStartMTE + i;
                    while (Object.values(membros).some(m => m.row === 5 && m.col === colThisChild)) {
                        colThisChild++;
                    }
                    membros[k] = {
                        id: k, dados: mt, sexo: mt.sexo || 'M',
                        afetado: this.isMembroAfetado(mt),
                        textos: this.extrairTextosDiagnostico(mt),
                        label: mt.label || mt.parentesco || `Meio-Tio P. ${i + 1}`,
                        col: colThisChild, row: 5,
                        qtd_agrupada: mt.qtd_agrupada || 1
                    };
                    colsFilhosMTE.push(colThisChild);
                });
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3,
                    colA: colAvoaPat, colB: colConjAvoaPat,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMTE
                });
            }
        }

        // Coleta fratria materna (Mãe + Tios e Tias Maternos - TIA CONECTADA AOS AVÓS!)
        const colsFilhosMat = [];
        if (membros['mom']) colsFilhosMat.push(membros['mom'].col);
        Object.keys(membros).forEach(k => {
            if ((k.startsWith('tio_mat_') || k.startsWith('tia_mat_')) && membros[k].row === 5) {
                colsFilhosMat.push(membros[k].col);
            }
        });
        colsFilhosMat.sort((a, b) => a - b);

        let colAvoMat = colMom - 1;
        let colAvoaMat = colMom + 1;
        if (colsFilhosMat.length > 1) {
            const minC = colsFilhosMat[0];
            const maxC = colsFilhosMat[colsFilhosMat.length - 1];
            const midC = (minC + maxC) / 2;
            colAvoMat = Math.floor(midC);
            colAvoaMat = colAvoMat + 1;
            if (colAvoaMat > maxC) {
                colAvoMat = maxC - 1;
                colAvoaMat = maxC;
            }
        }
        // Blindagem: Avô Materno deve ficar estritamente à direita dos Avós Paternos e seus cônjuges
        const minAvoMatCol = membros['conjuge_avoa_pat']
            ? (membros['conjuge_avoa_pat'].col + 2)
            : (membros['avó_pat'] ? (membros['avó_pat'].col + 1) : (membros['avô_pat'] ? (membros['avô_pat'].col + 1) : (colDad + 1)));

        const meiosTiosMatFProcessados = this.consolidarFratria(meiosTiosMatF);
        const conjugesAvoMat = conjugesPorParceiro["F1"] || [];
        const temConjAvoMat = conjugesAvoMat.length > 0;
        const distConjF = (temConjAvoMat || meiosTiosMatFProcessados.length > 0) ? Math.max(2, meiosTiosMatFProcessados.length + 1) : 0;

        if (colAvoMat - distConjF < minAvoMatCol) {
            const shiftF = minAvoMatCol - (colAvoMat - distConjF);
            colAvoMat += shiftF;
            colAvoaMat += shiftF;
        }

        const avoMatM = porCodA["F1"];
        const avoaMatF = porCodA["G1"];
        if (avoMatM) {
            membros['avô_mat'] = {
                id: 'avô_mat', dados: avoMatM.dados, sexo: 'M',
                afetado: this.isMembroAfetado(avoMatM.dados),
                textos: this.extrairTextosDiagnostico(avoMatM.dados),
                label: avoMatM.dados.parentesco || 'Avô Materno',
                col: colAvoMat, row: 3
            };
        }
        if (avoaMatF) {
            membros['avó_mat'] = {
                id: 'avó_mat', dados: avoaMatF.dados, sexo: 'F',
                afetado: this.isMembroAfetado(avoaMatF.dados),
                textos: this.extrairTextosDiagnostico(avoaMatF.dados),
                label: avoaMatF.dados.parentesco || 'Avó Materna',
                col: colAvoaMat, row: 3
            };
        }
        if (membros['avô_mat'] && membros['avó_mat']) {
            conexoes.push({
                tipo: 'casamento', membroA: 'avô_mat', membroB: 'avó_mat',
                row: 3, colA: membros['avô_mat'].col, colB: membros['avó_mat'].col
            });
            if (colsFilhosMat.length > 0) {
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3, colA: membros['avô_mat'].col, colB: membros['avó_mat'].col,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMat
                });
            }
        } else if (membros['avô_mat'] || membros['avó_mat']) {
            const avoUnico = membros['avô_mat'] || membros['avó_mat'];
            if (colsFilhosMat.length > 0) {
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3, colA: avoUnico.col, colB: avoUnico.col,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMat
                });
            }
        }

        // Cônjuge do Avô Materno (Z1.F1) e Meios-Tios Maternos de F1
        if (temConjAvoMat || meiosTiosMatFProcessados.length > 0) {
            const colConjAvoMat = colAvoMat - distConjF;
            const cDados = temConjAvoMat ? conjugesAvoMat[0].dados : { parentesco: 'Cônjuge do Avô Materno', sexo: 'F' };
            membros['conjuge_avo_mat'] = {
                id: 'conjuge_avo_mat', dados: cDados, sexo: cDados.sexo || 'F',
                afetado: this.isMembroAfetado(cDados),
                textos: this.extrairTextosDiagnostico(cDados),
                label: cDados.parentesco || (temConjAvoMat ? 'Cônjuge do Avô Materno' : 'Cônjuge do Avô Mat. (Inf.)'),
                col: colConjAvoMat, row: 3, inferred: !temConjAvoMat
            };
            if (membros['avô_mat']) {
                conexoes.push({
                    tipo: temConjAvoMat ? 'casamento' : 'casamento_tracejado',
                    membroA: 'conjuge_avo_mat', membroB: 'avô_mat',
                    row: 3, colA: colConjAvoMat, colB: colAvoMat
                });
            }
            if (meiosTiosMatFProcessados.length > 0) {
                const colStartMTF = colConjAvoMat + 1;
                const colsFilhosMTF = [];
                meiosTiosMatFProcessados.forEach((mt, i) => {
                    const k = `meio_tio_mat_f_${mt.codB || (i + 1)}`;
                    let colThisChild = colStartMTF + i;
                    while (Object.values(membros).some(m => m.row === 5 && m.col === colThisChild)) {
                        colThisChild++;
                    }
                    membros[k] = {
                        id: k, dados: mt, sexo: mt.sexo || 'M',
                        afetado: this.isMembroAfetado(mt),
                        textos: this.extrairTextosDiagnostico(mt),
                        label: mt.label || mt.parentesco || `Meio-Tio M. ${i + 1}`,
                        col: colThisChild, row: 5,
                        qtd_agrupada: mt.qtd_agrupada || 1
                    };
                    colsFilhosMTF.push(colThisChild);
                });
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3,
                    colA: colConjAvoMat, colB: colAvoMat,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMTF
                });
            }
        }

        // Cônjuge da Avó Materna (Z1.G1) e Meios-Tios Maternos de G1
        const meiosTiosMatGProcessados = this.consolidarFratria(meiosTiosMatG);
        const conjugesAvoaMat = conjugesPorParceiro["G1"] || [];
        const temConjAvoaMat = conjugesAvoaMat.length > 0;
        if (temConjAvoaMat || meiosTiosMatGProcessados.length > 0) {
            const cDados = temConjAvoaMat ? conjugesAvoaMat[0].dados : { parentesco: 'Cônjuge da Avó Materna', sexo: 'M' };

            // Identifica as colunas já ocupadas por parentes maternos na Linha 5 (Mãe, Tios, Tias e Cônjuges)
            const occupiedColsMatRow5 = Object.values(membros)
                .filter(m => m.row === 5 && m.col >= (membros['mom'] ? membros['mom'].col : colMom))
                .map(m => m.col);
            const maxOccupiedMatRow5 = occupiedColsMatRow5.length > 0 ? Math.max(...occupiedColsMatRow5) : colMom;

            const numMTG = meiosTiosMatGProcessados.length;
            let colStartMTG;
            let colConjAvoaMat;

            if (numMTG > 0) {
                // Aloca os meios-tios estritamente à direita de toda a fratria materna
                colStartMTG = maxOccupiedMatRow5 + 1;
                colConjAvoaMat = colStartMTG + numMTG;
            } else {
                colConjAvoaMat = Math.max(colAvoaMat + 2, maxOccupiedMatRow5 + 1);
            }

            membros['conjuge_avoa_mat'] = {
                id: 'conjuge_avoa_mat', dados: cDados, sexo: cDados.sexo || 'M',
                afetado: this.isMembroAfetado(cDados),
                textos: this.extrairTextosDiagnostico(cDados),
                label: cDados.parentesco || (temConjAvoaMat ? 'Cônjuge da Avó Materna' : 'Cônjuge da Avó Mat. (Inf.)'),
                col: colConjAvoaMat, row: 3, inferred: !temConjAvoaMat
            };
            if (membros['avó_mat']) {
                conexoes.push({
                    tipo: temConjAvoaMat ? 'casamento' : 'casamento_tracejado',
                    membroA: 'avó_mat', membroB: 'conjuge_avoa_mat',
                    row: 3, colA: colAvoaMat, colB: colConjAvoaMat
                });
            }
            if (numMTG > 0) {
                const colsFilhosMTG = [];
                meiosTiosMatGProcessados.forEach((mt, i) => {
                    const k = `meio_tio_mat_g_${mt.codB || (i + 1)}`;
                    const colThisChild = colStartMTG + i;
                    membros[k] = {
                        id: k, dados: mt, sexo: mt.sexo || 'M',
                        afetado: this.isMembroAfetado(mt),
                        textos: this.extrairTextosDiagnostico(mt),
                        label: mt.label || mt.parentesco || `Meio-Tio M. ${i + 1}`,
                        col: colThisChild, row: 5,
                        qtd_agrupada: mt.qtd_agrupada || 1
                    };
                    colsFilhosMTG.push(colThisChild);
                });
                conexoes.push({
                    tipo: 'descendencia_grupo', casalRow: 3,
                    colA: colAvoaMat, colB: colConjAvoaMat,
                    connectorRow: 4, childrenRow: 5, childCols: colsFilhosMTG
                });
            }
        }

        // --- GERAÇÃO 3: TIOS-AVÓS PATERNOS E MATERNOS (Linha 3) E SEUS FILHOS (Linha 5) ---
        // Tios-Avós Paternos à esquerda dos Avós Paternos e seus cônjuges
        let colTioAvPat = Math.min(
            colTioP,
            (membros['conjuge_avo_pat'] ? membros['conjuge_avo_pat'].col - 1 : (membros['avô_pat'] ? membros['avô_pat'].col - 1 : colDad - 2))
        );

        const processarTioAvoPat = (tio, isMasc, idx) => {
            const codA = tio.codA || (isMasc ? `D${idx + 2}` : `E${idx + 2}`);
            tio.codA = codA;
            const k = isMasc ? `tio_avo_pat_${codA}` : `tia_avo_pat_${codA}`;
            const primosDeste = this.consolidarFratria(primosPorTioAvoPat[codA] || []);
            const wTioAvo = Math.max(1, primosDeste.length);
            const colStart = colTioAvPat - wTioAvo + 1;
            const colTio = colStart + Math.floor((wTioAvo - 1) / 2);

            membros[k] = {
                id: k, dados: tio, sexo: tio.sexo || (isMasc ? 'M' : 'F'),
                afetado: this.isMembroAfetado(tio),
                textos: this.extrairTextosDiagnostico(tio),
                label: tio.label || tio.parentesco || (isMasc ? `Tio-Avô P. ${idx + 1}` : `Tia-Avó P. ${idx + 1}`),
                col: colTio, row: 3,
                qtd_agrupada: tio.qtd_agrupada || 1
            };

            if (primosDeste.length > 0) {
                const colsPrimos = [];
                primosDeste.forEach((primo, pIdx) => {
                    const chavePrimo = `primo_pai_pat_${codA}_${pIdx}`;
                    const colPrimo = colStart + pIdx;
                    membros[chavePrimo] = {
                        id: chavePrimo, dados: primo, sexo: primo.sexo || 'M',
                        afetado: this.isMembroAfetado(primo),
                        textos: this.extrairTextosDiagnostico(primo),
                        label: primo.label || primo.parentesco || `Primo do Pai ${pIdx + 1}`,
                        col: colPrimo, row: 5,
                        qtd_agrupada: primo.qtd_agrupada || 1
                    };
                    colsPrimos.push(colPrimo);
                });

                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: 3,
                    colA: colTio,
                    colB: colTio,
                    connectorRow: 4,
                    childrenRow: 5,
                    childCols: colsPrimos
                });
            }

            colTioAvPat -= wTioAvo;
        };

        const tiosAvosPatProcessados = this.consolidarFratria(tiosAvosPat, {
            getTemFilhos: t => (primosPorTioAvoPat[t.codA] || []).length > 0
        });
        const tiasAvosPatProcessadas = this.consolidarFratria(tiasAvosPat, {
            getTemFilhos: t => (primosPorTioAvoPat[t.codA] || []).length > 0
        });
        tiosAvosPatProcessados.forEach((tio, i) => processarTioAvoPat(tio, true, i));
        tiasAvosPatProcessadas.forEach((tia, i) => processarTioAvoPat(tia, false, i));

        // Tios-Avós Maternos estritamente à direita de colTioM, de Avó Materna e seus cônjuges
        let colTioAvMat = Math.max(
            colTioM,
            (membros['conjuge_avoa_mat'] ? membros['conjuge_avoa_mat'].col + 1 : (membros['avó_mat'] ? membros['avó_mat'].col + 1 : colMom + 2))
        );

        const processarTioAvoMat = (tio, isMasc, idx) => {
            const codA = tio.codA || (isMasc ? `F${idx + 2}` : `G${idx + 2}`);
            tio.codA = codA;
            const k = isMasc ? `tio_avo_mat_${codA}` : `tia_avo_mat_${codA}`;
            const primosDeste = this.consolidarFratria(primosPorTioAvoMat[codA] || []);
            const wTioAvo = Math.max(1, primosDeste.length);
            const colTio = colTioAvMat + Math.floor((wTioAvo - 1) / 2);

            membros[k] = {
                id: k, dados: tio, sexo: tio.sexo || (isMasc ? 'M' : 'F'),
                afetado: this.isMembroAfetado(tio),
                textos: this.extrairTextosDiagnostico(tio),
                label: tio.label || tio.parentesco || (isMasc ? `Tio-Avô M. ${idx + 1}` : `Tia-Avó M. ${idx + 1}`),
                col: colTio, row: 3,
                qtd_agrupada: tio.qtd_agrupada || 1
            };

            if (primosDeste.length > 0) {
                const colsPrimos = [];
                primosDeste.forEach((primo, pIdx) => {
                    const chavePrimo = `primo_mae_mat_${codA}_${pIdx}`;
                    const colPrimo = colTioAvMat + pIdx;
                    membros[chavePrimo] = {
                        id: chavePrimo, dados: primo, sexo: primo.sexo || 'M',
                        afetado: this.isMembroAfetado(primo),
                        textos: this.extrairTextosDiagnostico(primo),
                        label: primo.label || primo.parentesco || `Primo da Mãe ${pIdx + 1}`,
                        col: colPrimo, row: 5,
                        qtd_agrupada: primo.qtd_agrupada || 1
                    };
                    colsPrimos.push(colPrimo);
                });

                conexoes.push({
                    tipo: 'descendencia_grupo',
                    casalRow: 3,
                    colA: colTio,
                    colB: colTio,
                    connectorRow: 4,
                    childrenRow: 5,
                    childCols: colsPrimos
                });
            }

            colTioAvMat += wTioAvo;
        };

        const tiosAvosMatProcessados = this.consolidarFratria(tiosAvosMat, {
            getTemFilhos: t => (primosPorTioAvoMat[t.codA] || []).length > 0
        });
        const tiasAvosMatProcessadas = this.consolidarFratria(tiasAvosMat, {
            getTemFilhos: t => (primosPorTioAvoMat[t.codA] || []).length > 0
        });
        tiosAvosMatProcessados.forEach((tio, i) => processarTioAvoMat(tio, true, i));
        tiasAvosMatProcessadas.forEach((tia, i) => processarTioAvoMat(tia, false, i));

        // Fallback de segurança para primos de tios-avós órfãos (caso existam sem o nó de tio-avô)
        Object.keys(primosPorTioAvoMat).forEach(codA => {
            const primosDeste = primosPorTioAvoMat[codA];
            if (membros[`primo_mae_mat_${codA}_0`]) return;
            primosDeste.forEach((primo, pIdx) => {
                const chavePrimo = `primo_mae_mat_${codA}_${pIdx}`;
                membros[chavePrimo] = {
                    id: chavePrimo, dados: primo, sexo: primo.sexo || 'M',
                    afetado: this.isMembroAfetado(primo),
                    textos: this.extrairTextosDiagnostico(primo),
                    label: primo.parentesco || `Primo da Mãe ${pIdx + 1}`,
                    col: colTioAvMat, row: 5
                };
                colTioAvMat++;
            });
        });

        Object.keys(primosPorTioAvoPat).forEach(codA => {
            const primosDeste = primosPorTioAvoPat[codA];
            if (membros[`primo_pai_pat_${codA}_0`]) return;
            primosDeste.forEach((primo, pIdx) => {
                const chavePrimo = `primo_pai_pat_${codA}_${pIdx}`;
                membros[chavePrimo] = {
                    id: chavePrimo, dados: primo, sexo: primo.sexo || 'M',
                    afetado: this.isMembroAfetado(primo),
                    textos: this.extrairTextosDiagnostico(primo),
                    label: primo.parentesco || `Primo do Pai ${pIdx + 1}`,
                    col: colTioAvPat, row: 5
                };
                colTioAvPat--;
            });
        });

        // --- GERAÇÃO 1: BISAVÓS (Linha 1) - CASAMENTO E DESCENDÊNCIA GENEALÓGICA CANÔNICA ---
        // Definição canônica dos 4 casais de bisavós e seus respectivos filhos (os 4 avós e tios-avós):
        // 1. H1 (M) + I1 (F) -> Avô Paterno (D1) e Tios-Avós Paternos (D2, D3...)
        // 2. J1 (M) + K1 (F) -> Avó Paterna (E1) e Tias-Avós Paternas (E2, E3...)
        // 3. L1 (M) + M1 (F) -> Avô Materno (F1) e Tios-Avós Maternos (F2, F3...)
        // 4. N1 (M) + O1 (F) -> Avó Materna (G1) e Tias-Avós Maternas (G2, G3...)
        const casaisBisavosDef = [
            { paiCod: "H1", maeCod: "I1", filhoChave: "avô_pat", ramo: "D", labelPai: "Bisavô Pat-Pat", labelMae: "Bisavó Pat-Pat" },
            { paiCod: "J1", maeCod: "K1", filhoChave: "avó_pat", ramo: "E", labelPai: "Bisavô Pat-Mat", labelMae: "Bisavó Pat-Mat" },
            { paiCod: "L1", maeCod: "M1", filhoChave: "avô_mat", ramo: "F", labelPai: "Bisavô Mat-Pat", labelMae: "Bisavó Mat-Pat" },
            { paiCod: "N1", maeCod: "O1", filhoChave: "avó_mat", ramo: "G", labelPai: "Bisavô Mat-Mat", labelMae: "Bisavó Mat-Mat" }
        ];

        const offsetMapBisavos = { "D": -5, "E": 5, "F": -5, "G": 5 };
        const occupiedColsRow1 = new Set();

        const alocarBisavosPar = (defL, defR) => {
            const paiItemL = bisavosMap[defL.paiCod];
            const maeItemL = bisavosMap[defL.maeCod];
            const paiItemR = bisavosMap[defR.paiCod];
            const maeItemR = bisavosMap[defR.maeCod];

            const temL = Boolean(paiItemL || maeItemL);
            const temR = Boolean(paiItemR || maeItemR);
            if (!temL && !temR) return;

            // Coleta filhos e colunas da linhagem Esquerda (L)
            const colsFilhosL = [];
            const filhoNoL = membros[defL.filhoChave];
            if (filhoNoL && filhoNoL.row === 3) colsFilhosL.push(filhoNoL.col);
            Object.keys(membros).forEach(k => {
                const m = membros[k];
                if (m && m.row === 3 && m.dados) {
                    const codA = (m.dados.codA || "").trim().toUpperCase();
                    const b = parseInt(m.dados.codB, 10) || 0;
                    const isConj = m.dados.isConjuge || codA.startsWith("Z") || m.id.startsWith("conjuge");
                    if (!isConj && b === 0 && codA.startsWith(defL.ramo) && k !== defL.filhoChave) {
                        if (!colsFilhosL.includes(m.col)) colsFilhosL.push(m.col);
                    }
                }
            });
            colsFilhosL.sort((a, b) => a - b);

            // Coleta filhos e colunas da linhagem Direita (R)
            const colsFilhosR = [];
            const filhoNoR = membros[defR.filhoChave];
            if (filhoNoR && filhoNoR.row === 3) colsFilhosR.push(filhoNoR.col);
            Object.keys(membros).forEach(k => {
                const m = membros[k];
                if (m && m.row === 3 && m.dados) {
                    const codA = (m.dados.codA || "").trim().toUpperCase();
                    const b = parseInt(m.dados.codB, 10) || 0;
                    const isConj = m.dados.isConjuge || codA.startsWith("Z") || m.id.startsWith("conjuge");
                    if (!isConj && b === 0 && codA.startsWith(defR.ramo) && k !== defR.filhoChave) {
                        if (!colsFilhosR.includes(m.col)) colsFilhosR.push(m.col);
                    }
                }
            });
            colsFilhosR.sort((a, b) => a - b);

            const colBaseL = filhoNoL ? filhoNoL.col : (colsFilhosL.length > 0 ? colsFilhosL[0] : colCentro - 2);
            const colBaseR = filhoNoR ? filhoNoR.col : (colsFilhosR.length > 0 ? colsFilhosR[0] : colCentro + 2);

            let posL = {}; // { pai: col, mae: col }
            let posR = {}; // { pai: col, mae: col }

            if (temL && temR) {
                // Ambos os ramos presentes no mesmo lado:
                // REGRA DE OURO: TODOS os ancestrais de L ficam estritamente à esquerda de TODOS os ancestrais de R
                const ambosL = Boolean(paiItemL && maeItemL);
                const ambosR = Boolean(paiItemR && maeItemR);

                if (ambosL && ambosR) {
                    let cMaeL = colBaseL;
                    let cPaiL = cMaeL - 1;
                    let cPaiR = Math.max(cMaeL + 1, colBaseR);
                    let cMaeR = cPaiR + 1;

                    posL = { pai: cPaiL, mae: cMaeL };
                    posR = { pai: cPaiR, mae: cMaeR };
                } else if (ambosL && !ambosR) {
                    let cMaeL = colBaseL;
                    let cPaiL = cMaeL - 1;
                    let cUnicoR = Math.max(cMaeL + 1, colBaseR);

                    posL = { pai: cPaiL, mae: cMaeL };
                    posR = paiItemR ? { pai: cUnicoR } : { mae: cUnicoR };
                } else if (!ambosL && ambosR) {
                    let cUnicoL = colBaseL;
                    let cPaiR = Math.max(cUnicoL + 1, colBaseR);
                    let cMaeR = cPaiR + 1;

                    posL = paiItemL ? { pai: cUnicoL } : { mae: cUnicoL };
                    posR = { pai: cPaiR, mae: cMaeR };
                } else {
                    let cUnicoL = colBaseL;
                    let cUnicoR = Math.max(cUnicoL + 1, colBaseR);

                    posL = paiItemL ? { pai: cUnicoL } : { mae: cUnicoL };
                    posR = paiItemR ? { pai: cUnicoR } : { mae: cUnicoR };
                }
            } else if (temL && !temR) {
                // Apenas ramo L presente: centralização natural sobre colBaseL
                if (paiItemL && maeItemL) {
                    posL = { pai: colBaseL - 1, mae: colBaseL + 1 };
                } else {
                    posL = paiItemL ? { pai: colBaseL } : { mae: colBaseL };
                }
            } else if (!temL && temR) {
                // Apenas ramo R presente: centralização natural sobre colBaseR
                if (paiItemR && maeItemR) {
                    posR = { pai: colBaseR - 1, mae: colBaseR + 1 };
                } else {
                    posR = paiItemR ? { pai: colBaseR } : { mae: colBaseR };
                }
            }

            // Garante que nenhum bisavô deste par seja alocado em coluna já ocupada ou à esquerda do lado anterior
            const todasColsAlocadas = [posL.pai, posL.mae, posR.pai, posR.mae].filter(c => c !== undefined);
            if (todasColsAlocadas.length > 0 && occupiedColsRow1.size > 0) {
                const maxOcupada = Math.max(...occupiedColsRow1);
                const minAlocada = Math.min(...todasColsAlocadas);
                if (minAlocada <= maxOcupada) {
                    const shift = (maxOcupada + 1) - minAlocada;
                    if (posL.pai !== undefined) posL.pai += shift;
                    if (posL.mae !== undefined) posL.mae += shift;
                    if (posR.pai !== undefined) posR.pai += shift;
                    if (posR.mae !== undefined) posR.mae += shift;
                }
            }

            // Registra membros e conexões de L
            registrarBisavosRamo(defL, paiItemL, maeItemL, posL, colsFilhosL);

            // Registra membros e conexões de R
            registrarBisavosRamo(defR, paiItemR, maeItemR, posR, colsFilhosR);
        };

        const registrarBisavosRamo = (def, paiItem, maeItem, pos, colsFilhos) => {
            if (!paiItem && !maeItem) return;

            const kPai = `bisavo_${def.paiCod}`;
            const kMae = `bisavo_${def.maeCod}`;

            if (paiItem && pos.pai !== undefined) {
                membros[kPai] = {
                    id: kPai, dados: paiItem, sexo: 'M',
                    afetado: this.isMembroAfetado(paiItem),
                    textos: this.extrairTextosDiagnostico(paiItem),
                    label: paiItem.parentesco || def.labelPai,
                    col: pos.pai, row: 1
                };
                occupiedColsRow1.add(pos.pai);
            }

            if (maeItem && pos.mae !== undefined) {
                membros[kMae] = {
                    id: kMae, dados: maeItem, sexo: 'F',
                    afetado: this.isMembroAfetado(maeItem),
                    textos: this.extrairTextosDiagnostico(maeItem),
                    label: maeItem.parentesco || def.labelMae,
                    col: pos.mae, row: 1
                };
                occupiedColsRow1.add(pos.mae);
            }

            if (paiItem && maeItem && pos.pai !== undefined && pos.mae !== undefined) {
                // Casamento estrito e exclusivo entre os cônjuges deste par canônico
                conexoes.push({
                    tipo: 'casamento',
                    membroA: kPai,
                    membroB: kMae,
                    row: 1,
                    colA: pos.pai,
                    colB: pos.mae
                });

                // Descendência conectando à fratria na Linha 3 (Avô e Tios-Avós)
                if (colsFilhos.length > 0) {
                    conexoes.push({
                        tipo: 'descendencia_grupo',
                        casalRow: 1,
                        colA: pos.pai,
                        colB: pos.mae,
                        connectorRow: 2,
                        childrenRow: 3,
                        childCols: colsFilhos,
                        offsetY: offsetMapBisavos[def.ramo] || 0
                    });
                }
            } else if ((paiItem || maeItem) && (pos.pai !== undefined || pos.mae !== undefined)) {
                // Apenas um bisavô do casal presente (viúvo ou solitário)
                const colUnica = pos.pai !== undefined ? pos.pai : pos.mae;
                if (colsFilhos.length > 0) {
                    conexoes.push({
                        tipo: 'descendencia_grupo',
                        casalRow: 1,
                        colA: colUnica,
                        colB: colUnica,
                        connectorRow: 2,
                        childrenRow: 3,
                        childCols: colsFilhos,
                        offsetY: offsetMapBisavos[def.ramo] || 0
                    });
                }
            }
        };

        // Aloca os casais de bisavós de forma coordenada por lado (evitando qualquer cruzamento de ramos)
        alocarBisavosPar(casaisBisavosDef[0], casaisBisavosDef[1]); // Paterno: D (H1+I1) e E (J1+K1)
        alocarBisavosPar(casaisBisavosDef[2], casaisBisavosDef[3]); // Materno: F (L1+M1) e G (N1+O1)

        // Bisavós avulsos não cobertos pelos 4 casais canônicos (salvaguarda)
        Object.keys(bisavosMap).forEach(codA => {
            const k = `bisavo_${codA}`;
            if (!membros[k]) {
                const bItem = bisavosMap[codA];
                let colCand = colCentro - 6;
                while (occupiedColsRow1.has(colCand)) colCand++;
                membros[k] = {
                    id: k, dados: bItem, sexo: bItem.sexo || 'M',
                    afetado: this.isMembroAfetado(bItem),
                    textos: this.extrairTextosDiagnostico(bItem),
                    label: bItem.parentesco || `Bisavô ${codA}`,
                    col: colCand, row: 1
                };
                occupiedColsRow1.add(colCand);
            }
        });

        // =========================================================================
        // BLINDAGEM CONTRA SOBREPOSIÇÃO DE CÉLULAS (Garantia de 1 indivíduo por célula)
        // =========================================================================
        const ocupadosPorLinha = {};
        Object.values(membros).forEach(m => {
            if (!ocupadosPorLinha[m.row]) ocupadosPorLinha[m.row] = [];
            ocupadosPorLinha[m.row].push(m);
        });

        Object.keys(ocupadosPorLinha).forEach(rowStr => {
            const linhaMembros = ocupadosPorLinha[rowStr];
            const colsUsadas = new Set();
            linhaMembros.sort((a, b) => a.col - b.col).forEach(m => {
                if (colsUsadas.has(m.col)) {
                    // Colisão detectada! Procura a próxima coluna livre na linha
                    let novaCol = m.col;
                    const direcao = (m.col <= colCentro) ? -1 : 1;
                    while (colsUsadas.has(novaCol) || linhaMembros.some(outro => outro !== m && outro.col === novaCol)) {
                        novaCol += direcao;
                    }
                    const colAntiga = m.col;
                    m.col = novaCol;
                    conexoes.forEach(conn => {
                        if (conn.childCols && conn.childCols.includes(colAntiga)) {
                            conn.childCols = conn.childCols.map(c => (c === colAntiga ? novaCol : c));
                        }
                        if (conn.tipo === 'casamento' && (conn.membroA === m.id || conn.membroB === m.id)) {
                            const mA = membros[conn.membroA];
                            const mB = membros[conn.membroB];
                            if (mA && mB) {
                                conn.colA = Math.min(mA.col, mB.col);
                                conn.colB = Math.max(mA.col, mB.col);
                            }
                        }
                        if (conn.tipo === 'descendencia_grupo') {
                            if (conn.parentA === m.id || conn.parentB === m.id) {
                                const pA = membros[conn.parentA];
                                const pB = membros[conn.parentB];
                                if (pA && pB) {
                                    conn.colA = Math.min(pA.col, pB.col);
                                    conn.colB = Math.max(pA.col, pB.col);
                                } else if (pA) {
                                    conn.colA = pA.col;
                                    conn.colB = pA.col;
                                }
                            }
                        }
                    });
                }
                colsUsadas.add(m.col);
            });
        });

        // =========================================================================
        // COMPACTAÇÃO VERTICAL DINÂMICA (Eliminação de Linhas Vazias e Espaçamentos)
        // =========================================================================
        const activeOddRows = Array.from(new Set(Object.values(membros).map(m => m.row))).sort((a, b) => a - b);
        const rowMapping = {};
        activeOddRows.forEach((rOld, idx) => {
            rowMapping[rOld] = 1 + idx * 2;
        });

        // Remapeia linhas dos membros
        Object.values(membros).forEach(m => {
            if (rowMapping[m.row] !== undefined) {
                m.row = rowMapping[m.row];
            }
        });

        // Remapeia conexões
        conexoes.forEach(conn => {
            if (conn.row !== undefined && rowMapping[conn.row] !== undefined) {
                conn.row = rowMapping[conn.row];
            }
            if (conn.casalRow !== undefined && conn.childrenRow !== undefined) {
                const newCasal = rowMapping[conn.casalRow];
                const newChild = rowMapping[conn.childrenRow];
                if (newCasal !== undefined && newChild !== undefined) {
                    conn.casalRow = newCasal;
                    conn.childrenRow = newChild;
                    conn.connectorRow = newChild - 1;
                }
            }
            if (conn.y1Row !== undefined && rowMapping[conn.y1Row] !== undefined) {
                conn.y1Row = rowMapping[conn.y1Row];
            }
            if (conn.y2Row !== undefined && rowMapping[conn.y2Row] !== undefined) {
                conn.y2Row = rowMapping[conn.y2Row];
            }
        });

        // =========================================================================
        // COMPACTAÇÃO HORIZONTAL DINÂMICA (Eliminação de Colunas Vazias)
        // =========================================================================
        const colunasComMembros = new Set(Object.values(membros).map(m => m.col));
        const todasColunas = Array.from(colunasComMembros).sort((a, b) => a - b);

        if (todasColunas.length > 0) {
            const minC = todasColunas[0];
            const maxC = todasColunas[todasColunas.length - 1];

            const colMapping = {};
            let novaCol = minC;

            for (let c = minC; c <= maxC; c++) {
                if (colunasComMembros.has(c)) {
                    colMapping[c] = novaCol;
                    novaCol++;
                }
            }

            if (novaCol - minC < maxC - minC + 1) {
                Object.values(membros).forEach(m => {
                    if (colMapping[m.col] !== undefined) {
                        m.col = colMapping[m.col];
                    }
                });

                conexoes.forEach(conn => {
                    if (conn.colA !== undefined && colMapping[conn.colA] !== undefined) {
                        conn.colA = colMapping[conn.colA];
                    }
                    if (conn.colB !== undefined && colMapping[conn.colB] !== undefined) {
                        conn.colB = colMapping[conn.colB];
                    }
                    if (Array.isArray(conn.childCols)) {
                        conn.childCols = conn.childCols
                            .map(c => colMapping[c] !== undefined ? colMapping[c] : c);
                    }
                });
            }
        }

        // =========================================================================
        // NORMALIZAÇÃO HORIZONTAL DE COLUNAS (Inicia em B=2, Margem A=1)
        // =========================================================================
        const colunasUsadas = Object.values(membros).map(m => m.col);
        if (colunasUsadas.length > 0) {
            const menorCol = Math.min(...colunasUsadas);
            const shiftCol = 2 - menorCol;
            if (shiftCol !== 0) {
                Object.values(membros).forEach(m => {
                    m.col += shiftCol;
                });
                conexoes.forEach(conn => {
                    if (conn.colA !== undefined) conn.colA += shiftCol;
                    if (conn.colB !== undefined) conn.colB += shiftCol;
                    if (Array.isArray(conn.childCols)) {
                        conn.childCols = conn.childCols.map(c => c + shiftCol);
                    }
                });
            }
        }

        return { membros, conexoes };
    },

    extrairTextosDiagnostico: function(dados) {
        if (!dados) return ['Sem histórico'];
        const lista = this.obterListaDiags(dados);
        const diagsReais = lista.filter(d => {
            if (!d) return false;
            if (d.isStatus) return false;
            const code = String(d.codigo || d.code || '').toUpperCase();
            if (code === 'SEM_HIST' || code === 'HIST_DESC') return false;
            const nome = (d.tumor || d.nome || d.label || '').trim();
            return (nome && nome !== 'Sem histórico' && nome !== 'Histórico desconhecido');
        });

        if (diagsReais.length > 0) {
            return diagsReais.map(d => {
                let nome = (d.tumor || d.nome || d.label || '').replace(/^DX\s+/i, '').trim();
                const txtOutro = (d.outroTexto || d.outro || '').trim();
                const isOutroGenerico = /^(?:outro|outros|outro c[aâ]ncer)$/i.test(nome);
                if (txtOutro && isOutroGenerico && txtOutro.toLowerCase() !== nome.toLowerCase()) {
                    nome += ` (${txtOutro})`;
                }
                const idade = (d.idade !== null && d.idade !== undefined && d.idade !== '') ? `${d.idade}a` : 'idade desc.';
                return `DX ${nome}, ${idade}`;
            });
        }

        const temHistDesc = lista.some(d => (d && (String(d.codigo || d.code || '').toUpperCase() === 'HIST_DESC' || (d.tumor || d.nome) === 'Histórico desconhecido')));
        if (temHistDesc) return ['Histórico desc.'];
        return ['Sem histórico'];
    },

    // ==========================================
    // VISÃO AGRUPADA (CONDENSAÇÃO DE SADIOS)
    // ==========================================
    construirMembrosAgrupados: function(membrosExpandidos) {
        // O agrupamento clínico agora é executado diretamente em processarGrafoRelacionalGrid
        // mantendo as linhagens biológicas nucleares, o status vital e as conexões de hastes rigorosamente sincronizados.
        return membrosExpandidos;
    },

    // ==========================================
    // RENDERIZADOR SVG VETORIAL PURO
    // ==========================================
    renderizar: function(parentes) {
        if (!this.containerElement) this.init('container-pedigree-svg');
        if (!this.containerElement || !this.stageElement) return;

        this.dadosParentesAtuais = parentes || [];
        const { membros, conexoes } = this.processarGrafoRelacionalGrid(this.dadosParentesAtuais);
        this.conexoesCalculadas = conexoes;

        // Visão Agrupada vs Expandida
        const membrosParaDesenhar = membros;
        this.membrosCalculados = membrosParaDesenhar;

        // 1. Identificar colunas e linhas ocupadas
        const colunasOcupadas = Object.values(membrosParaDesenhar).map(m => m.col);
        const linhasOcupadas = Object.values(membrosParaDesenhar).map(m => m.row);

        const minCol = colunasOcupadas.length > 0 ? Math.max(1, Math.min(...colunasOcupadas) - 1) : 1;
        const maxCol = colunasOcupadas.length > 0 ? Math.max(...colunasOcupadas) + 1 : 10;
        const totalCols = maxCol - minCol + 1;

        const maxRow = linhasOcupadas.length > 0 ? Math.max(...linhasOcupadas) : 1;

        // 2. Dimensões Dinâmicas do SVG com Altura Dinâmica por Linha
        const getRowHeight = (r) => {
            if (r % 2 === 0) return 40; // Conectores sempre 40px
            const temProbando = Object.values(membrosParaDesenhar).some(m => m.row === r && m.is_probando);
            return temProbando ? 145 : 125;
        };

        const colW = this.colWidth;
        const startX = this.gridStartX;
        const startY = this.gridStartY;
        const larguraSVG = startX + totalCols * colW + 80;

        let alturaGrid = startY;
        for (let r = 1; r <= maxRow; r++) {
            alturaGrid += getRowHeight(r);
        }

        // Funções de centro da célula e conectores
        const getColCenterX = (c) => startX + (c - minCol) * colW + colW / 2;
        const getRowStartY = (rTarget) => {
            let y = startY;
            for (let r = 1; r < rTarget; r++) {
                y += getRowHeight(r);
            }
            return y;
        };
        const getPersonCenterY = (r) => getRowStartY(r) + 30;
        const getConnectorY = (r) => getRowStartY(r) + 20;

        // 3. Pré-coleta de cores para a Legenda Clínica
        Object.values(membrosParaDesenhar).forEach(p => {
            if (p.afetado && p.textos) {
                p.textos.forEach(t => {
                    const clean = this.limparNomeDiagnostico(t);
                    if (clean) this.obterCorDiagnostico(clean);
                });
            }
        });

        // 4. Altura da Legenda Clínica no SVG
        let legX = 15;
        let legY = 35;
        const rowH = 28;
        const maxWLeg = larguraSVG - 100;
        const itensLegenda = [
            { type: 'sadio', label: 'Sem histórico / Sadio (M/F/I)' },
            { type: 'hist_desc', label: 'Histórico desconhecido' },
            { type: 'luto', label: 'Falecido (/) ✝' },
            { type: 'inferred', label: 'Cônjuge / Inferido (Tracejado)' }
        ];

        // Se houver algum exame genético molecular cadastrado no caso atual, adiciona na legenda clínica
        const temExameNoCaso = Object.values(membrosParaDesenhar).some(p => p.dados && p.dados.exameGenetico && p.dados.exameGenetico.status && p.dados.exameGenetico.status !== 'nao_realizado' && p.dados.exameGenetico.status !== 'sem_teste');
        if (temExameNoCaso) {
            itensLegenda.push({ type: 'gen_pos', label: '(+) Mutação Patogênica' });
            itensLegenda.push({ type: 'gen_neg', label: '(-) Não Carreador / Normal' });
            itensLegenda.push({ type: 'gen_vus', label: '(VUS) Variante Incerta' });
        }
        Object.keys(this.mapaCoresDiagnosticos).forEach(normKey => {
            const rotuloOriginal = this.mapaRotulosDiagnosticos[normKey] || normKey;
            itensLegenda.push({ type: 'diag', label: rotuloOriginal, cor: this.mapaCoresDiagnosticos[normKey] });
        });

        itensLegenda.forEach(item => {
            const w = (item.label.length * 7.5) + 45;
            if (legX + w > maxWLeg) {
                legX = 15;
                legY += rowH;
            }
            legX += w;
        });
        const alturaLegenda = legY + 20;
        const alturaSVG = alturaGrid + alturaLegenda + 60;

        // 5. Montagem do SVG
        const isDark = (typeof document !== 'undefined') && (
            document.documentElement.getAttribute('data-theme') === 'dark' ||
            document.body.classList.contains('dark-mode')
        );
        let svgHTML = `<svg id="pedigree-svg-root" width="${larguraSVG}" height="${alturaSVG}" class="svg-pedigree-canvas grid-state-${this.estadoGrade} ${isDark ? 'dark-mode-svg' : ''}" xmlns="http://www.w3.org/2000/svg">`;

        // 5.0 Definições e Estilos Embutidos (Autocontidos para Exportação PNG, PDF e SVG)
        svgHTML += `
        <defs>
            <pattern id="pattern-hist-desc" width="8" height="8" patternUnits="userSpaceOnUse">
                <rect width="8" height="8" fill="white" class="pat-bg" />
                <path class="pat-line" d="M0,0 L8,8 M-2,6 L2,10 M6,-2 L10,2" stroke="#64748b" stroke-width="1.8" />
            </pattern>
            <style>
                .grid-state-1 .excel-grid-lines line { stroke: #e2e8f0; opacity: 1; }
                .grid-state-1 .excel-headers-cols text { fill: #94a3b8; opacity: 1; }
                .grid-state-1 .geracoes-romanas text { display: none; }
                .grid-state-2 .excel-grid-lines line { stroke: #e2e8f0; opacity: 1; }
                .grid-state-2 .excel-headers-cols text { fill: transparent; }
                .grid-state-2 .geracoes-romanas text { display: inline; fill: #334155; }
                .grid-state-3 .excel-grid-lines line { stroke: transparent; }
                .grid-state-3 .excel-headers-cols text { fill: transparent; }
                .grid-state-3 .geracoes-romanas text { display: inline; fill: #334155; }

                /* Estilo do Modo Escuro Embutido (Padrão Heredograma Estático) */
                .dark-mode-svg { background: #1e293b !important; }
                .dark-mode-svg .hastes-genealogicas line { stroke: #94a3b8 !important; }
                .dark-mode-svg circle[fill="white"], .dark-mode-svg rect[fill="white"] { fill: #1e293b !important; stroke: #94a3b8 !important; }
                .dark-mode-svg .simbolo-inferido { fill: #1e293b !important; stroke: #94a3b8 !important; }
                .dark-mode-svg .simbolo-borda-externa, .dark-mode-svg circle[fill="none"], .dark-mode-svg rect[fill="none"] { stroke: #94a3b8 !important; }
                .dark-mode-svg .simbolo-membro { stroke: #94a3b8 !important; }
                .dark-mode-svg .fatia-sep-line, .dark-mode-svg path[stroke="white"] { stroke: #1e293b !important; }
                .dark-mode-svg .linha-luto { stroke: #94a3b8 !important; }
                .dark-mode-svg #pattern-hist-desc .pat-bg { fill: #1e293b !important; }
                .dark-mode-svg .simbolo-base-bg { fill: #1e293b !important; }
                .dark-mode-svg #pattern-hist-desc .pat-line { stroke: #94a3b8 !important; }
                .dark-mode-svg .simbolo-hist-desc { stroke: #94a3b8 !important; }
                .dark-mode-svg text.texto-idade-diag { filter: brightness(1.2); }
                .dark-mode-svg .probando-arrow-line { stroke: #38bdf8 !important; }
                .dark-mode-svg .probando-arrow-head { fill: #38bdf8 !important; stroke: #38bdf8 !important; }
                .dark-mode-svg .probando-label { fill: #38bdf8 !important; }
                .dark-mode-svg text { fill: #f1f5f9 !important; }
                .dark-mode-svg text.titulo-parente { fill: #f1f5f9 !important; }
                .dark-mode-svg text.texto-inferido { fill: #64748b !important; }
                .dark-mode-svg text.texto-sem-historico { fill: #94a3b8 !important; }
                .dark-mode-svg text.texto-falecido { fill: #cbd5e1 !important; }
                .dark-mode-svg text.texto-afetado { fill: #f87171 !important; font-weight: bold !important; }
                .dark-mode-svg .texto-grupo-qtd { fill: #f1f5f9 !important; }
                .dark-mode-svg .geracoes-romanas text { fill: #f1f5f9 !important; }
                .dark-mode-svg.grid-state-1 .geracoes-romanas text { display: none !important; }
                .dark-mode-svg.grid-state-1 .excel-grid-lines line, .dark-mode-svg.grid-state-2 .excel-grid-lines line { stroke: #334155 !important; }
                .dark-mode-svg .excel-headers-cols text { fill: #64748b !important; }
                .dark-mode-svg .legend-bg { fill: #1e293b !important; stroke: #334155 !important; }
                .dark-mode-svg .legend-title, .dark-mode-svg .legend-item-text { fill: #f1f5f9 !important; }
                .dark-mode-svg .legend-sym-line { stroke: #94a3b8 !important; }
            </style>
        </defs>`;

        // 5.1 GRADE ESTILO EXCEL (Células ortogonais)
        svgHTML += `<g class="excel-grid-lines" stroke="#e2e8f0" stroke-width="1">`;
        for (let c = 0; c <= totalCols; c++) {
            const x = startX + c * colW;
            svgHTML += `<line x1="${x}" y1="0" x2="${x}" y2="${alturaGrid}" />`;
        }
        let yLine = startY;
        svgHTML += `<line x1="0" y1="${yLine}" x2="${startX + totalCols * colW}" y2="${yLine}" />`;
        for (let r = 1; r <= maxRow; r++) {
            yLine += getRowHeight(r);
            svgHTML += `<line x1="0" y1="${yLine}" x2="${startX + totalCols * colW}" y2="${yLine}" />`;
        }
        svgHTML += `</g>`;

        // Rótulos de Coluna (A, B, C...)
        svgHTML += `<g class="excel-headers-cols" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#94a3b8" text-anchor="middle">`;
        for (let c = minCol; c <= maxCol; c++) {
            const x = getColCenterX(c);
            const letra = this.getLetraColunaExcel(c);
            svgHTML += `<text x="${x}" y="${startY - 12}">${letra} (${c})</text>`;
        }
        svgHTML += `</g>`;

        // Algarismos Romanos de Geração (I, II, III...)
        svgHTML += `<g class="geracoes-romanas" font-family="'Georgia', serif" font-size="16" font-weight="bold" fill="#334155" text-anchor="middle">`;
        const mapaRomanos = { 1: 'I', 3: 'II', 5: 'III', 7: 'IV', 9: 'V', 11: 'VI', 13: 'VII', 15: 'VIII' };
        for (let r = 1; r <= maxRow; r += 2) {
            const yCen = getPersonCenterY(r);
            const rom = mapaRomanos[r] || String(Math.floor(r / 2) + 1);
            svgHTML += `<text x="35" y="${yCen}" dominant-baseline="central">${rom}</text>`;
        }
        svgHTML += `</g>`;

        // 5.2 HASTES E CONECTORES DE CASAMENTO E DESCENDÊNCIA
        svgHTML += `<g class="hastes-genealogicas" stroke="#333333" stroke-width="2">`;
        conexoes.forEach(conn => {
            if (conn.tipo === 'casamento' || conn.tipo === 'casamento_tracejado') {
                const xA = getColCenterX(conn.colA);
                const xB = getColCenterX(conn.colB);
                const x1 = Math.min(xA, xB) + 20;
                const x2 = Math.max(xA, xB) - 20;
                const y = getPersonCenterY(conn.row);
                const dash = (conn.tipo === 'casamento_tracejado') ? 'stroke-dasharray="4,4"' : '';
                if (x2 > x1) {
                    svgHTML += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#333333" stroke-width="2" ${dash} />`;
                }
            } else if (conn.tipo === 'descendencia_grupo') {
                const xA = getColCenterX(conn.colA);
                const xB = getColCenterX(conn.colB);
                const xMid = (xA + xB) / 2;
                const yCasal = getPersonCenterY(conn.casalRow);
                const yConn = getConnectorY(conn.connectorRow) + (conn.offsetY || 0);
                const yFilhos = getPersonCenterY(conn.childrenRow);

                // Queda do casal até o conector
                svgHTML += `<line x1="${xMid}" y1="${yCasal}" x2="${xMid}" y2="${yConn}" stroke="#333333" stroke-width="2" />`;

                // Barra horizontal dos filhos
                const xCoords = conn.childCols.map(c => getColCenterX(c));
                const xMin = Math.min(...xCoords);
                const xMax = Math.max(...xCoords);

                svgHTML += `<line x1="${xMin}" y1="${yConn}" x2="${xMax}" y2="${yConn}" stroke="#333333" stroke-width="2" />`;
                if (xMid < xMin) svgHTML += `<line x1="${xMid}" y1="${yConn}" x2="${xMin}" y2="${yConn}" stroke="#333333" stroke-width="2" />`;
                if (xMid > xMax) svgHTML += `<line x1="${xMid}" y1="${yConn}" x2="${xMax}" y2="${yConn}" stroke="#333333" stroke-width="2" />`;

                // Quedas individuais para cada filho
                xCoords.forEach(xc => {
                    svgHTML += `<line x1="${xc}" y1="${yConn}" x2="${xc}" y2="${yFilhos - 20}" stroke="#333333" stroke-width="2" />`;
                });
            } else if (conn.tipo === 'haste_vertical_simples') {
                const xc = getColCenterX(conn.colA);
                const y1 = getPersonCenterY(conn.y1Row) + 20;
                const y2 = getPersonCenterY(conn.y2Row) - 20;
                svgHTML += `<line x1="${xc}" y1="${y1}" x2="${xc}" y2="${y2}" stroke="#333333" stroke-width="2" />`;
            }
        });
        svgHTML += `</g>`;

        // 5.3 SÍMBOLOS INDIVIDUAIS DOS MEMBROS (DENTRO DE CADA CÉLULA)
        svgHTML += `<g class="membros-pedigree">`;
        Object.keys(membrosParaDesenhar).forEach(k => {
            const p = membrosParaDesenhar[k];
            const x = getColCenterX(p.col);
            const y = getPersonCenterY(p.row);

            if (p.inferred) {
                // Membro inferido tracejado
                if (p.sexo === 'M') {
                    svgHTML += `<rect class="simbolo-inferido" x="${x - 20}" y="${y - 20}" width="40" height="40" fill="white" stroke="#64748b" stroke-width="2" stroke-dasharray="4" />`;
                } else {
                    svgHTML += `<circle class="simbolo-inferido" cx="${x}" cy="${y}" r="20" fill="white" stroke="#64748b" stroke-width="2" stroke-dasharray="4" />`;
                }
                const mostrarRotulo = (this.modoRotulos === 'A' || this.modoRotulos === 'C');
                if (mostrarRotulo) {
                    const linhasLabel = this.quebrarTexto(p.label, 12);
                    let labelY = (linhasLabel.length === 1) ? (y - 5) : (y - 12);
                    linhasLabel.forEach(lin => {
                        svgHTML += `<text class="texto-inferido" x="${x + 24}" y="${labelY}" font-family="'Inter', sans-serif" font-size="10" font-weight="bold" fill="#64748b">${lin}</text>`;
                        labelY += 12;
                    });
                }
            } else {
                // Desenho do nó (círculo / quadrado com fatiamento)
                svgHTML += this.desenharSimboloPessoa(x, y, p);

                // Título / Rótulo de parentesco (exibido apenas nos Modos A e C)
                const mostrarRotulo = (this.modoRotulos === 'A' || this.modoRotulos === 'C');
                if (mostrarRotulo) {
                    const rotuloParente = p.is_probando ? 'Probando' : (p.label || p.parente || p.nome || '');
                    const linhasLabel = this.quebrarTexto(rotuloParente, 14);
                    let labelY = (linhasLabel.length === 1) ? (y - 5) : (y - 12);
                    linhasLabel.forEach(lin => {
                        svgHTML += `<text class="titulo-parente" x="${x + 24}" y="${labelY}" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#1e293b">${lin}</text>`;
                        labelY += 12;
                    });
                }

                // PROBANDO: Seta diagonal indicativa (sem texto redundante embaixo)
                if (p.is_probando) {
                    const tipX = x - 14;
                    const tipY = y + 14;
                    const baseX = x - 46;
                    const baseY = y + 46;
                    svgHTML += `<line class="probando-arrow-line" x1="${baseX}" y1="${baseY}" x2="${tipX - 5}" y2="${tipY + 5}" stroke="#000000" stroke-width="4.5" stroke-linecap="round" />`;
                    svgHTML += `<polygon class="probando-arrow-head" points="${tipX},${tipY} ${tipX - 16},${tipY} ${tipX},${tipY + 16}" fill="#000000" />`;
                }

                // Idade de Falecimento com a cruz (✝ [idade]a) no canto superior esquerdo (não colide com a linha de cima)
                if (p.dados && ((p.dados.estadoVital && p.dados.estadoVital.toLowerCase() === 'falecido') || Boolean(p.dados.idadeMorte))) {
                    const mAge = p.dados.idadeMorte || p.dados.idadeFalecimento;
                    const txtM = mAge ? `✝ ${mAge}a` : '✝';
                    svgHTML += `<text class="texto-falecido" x="${x - 10}" y="${y - 24}" text-anchor="end" font-family="'Inter', sans-serif" font-size="10" font-weight="bold" fill="#475569">${txtM}</text>`;
                }

                // Diagnósticos, Exames Genéticos e Idades empilhados abaixo do símbolo (com respiro visual)
                let offsetY = y + 36;

                // 1. Anotação de Exame Genético Molecular (+, -, VUS)
                const exGen = p.dados && p.dados.exameGenetico ? p.dados.exameGenetico : null;
                const temExameReal = Boolean(exGen && exGen.status && exGen.status !== 'nao_realizado' && exGen.status !== 'sem_teste');

                if (temExameReal) {
                    let sinal = '+';
                    let corGen = '#7c3aed';
                    let classeGen = 'texto-gen-positivo';
                    if (exGen.status === 'negativo') {
                        sinal = '-';
                        corGen = '#475569';
                        classeGen = 'texto-gen-negativo';
                    } else if (exGen.status === 'vus') {
                        sinal = 'VUS';
                        corGen = '#d97706';
                        classeGen = 'texto-gen-vus';
                    }

                    const geneNome = exGen.gene ? exGen.gene.trim() : '';
                    let txtGen = geneNome ? `${sinal} ${geneNome}` : sinal;

                    svgHTML += `<text class="texto-genetica ${classeGen}" x="${x}" y="${offsetY}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10.5" font-weight="bold" fill="${corGen}">${txtGen}</text>`;
                    offsetY += 13;

                    // No Modo A (Completo), se houver variante HGVS, exibe sutilmente na linha seguinte
                    if (this.modoRotulos === 'A' && exGen.variante && exGen.variante.trim()) {
                        svgHTML += `<text class="texto-gen-variante" x="${x}" y="${offsetY}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="8.5" fill="#64748b">${exGen.variante.trim()}</text>`;
                        offsetY += 11;
                    }
                }

                // 2. Diagnósticos de Câncer / Histórico
                const diagsEstruturados = this.obterDiagnosticosEstruturados(p.dados, p.textos);
                const temCancer = diagsEstruturados.length > 0;
                const isHistDesc = (p.textos && p.textos.includes('Histórico desc.')) ||
                    (p.dados && Boolean(this.obterListaDiags(p.dados).some(d => d && (String(d.codigo || d.code || '').toUpperCase() === 'HIST_DESC' || (d.tumor || d.nome) === 'Histórico desconhecido'))));

                if (temCancer) {
                    if (this.modoRotulos === 'A' || this.modoRotulos === 'B') {
                        // Modos A e B: Mostra diagnóstico completo (DX Nome, Idade)
                        diagsEstruturados.forEach(d => {
                            const corDiag = this.obterCorDiagnostico(d.nome) || '#b71c1c';
                            const linhas = this.quebrarTexto(d.textoCompleto, 18);
                            linhas.forEach(lin => {
                                svgHTML += `<text class="texto-afetado" x="${x}" y="${offsetY}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10" fill="${corDiag}" font-weight="bold">${lin}</text>`;
                                offsetY += 13;
                            });
                        });
                    } else {
                        // Modos C e D: O diagnóstico é substituído APENAS pela idade na cor correspondente do tumor
                        diagsEstruturados.forEach(d => {
                            const corDiag = this.obterCorDiagnostico(d.nome) || '#b71c1c';
                            svgHTML += `<text class="texto-idade-diag" x="${x}" y="${offsetY}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="11" fill="${corDiag}" font-weight="bold">${d.idade}</text>`;
                            offsetY += 13;
                        });
                    }
                } else {
                    // Sem diagnóstico oncológico: só exibe texto "Sem histórico" no Modo A (Completo).
                    // Nos Modos B, C e D fica limpo!
                    if (this.modoRotulos === 'A') {
                        const txtVazio = isHistDesc ? 'Histórico desc.' : 'Sem histórico';
                        svgHTML += `<text class="texto-sem-historico" x="${x}" y="${offsetY}" text-anchor="middle" font-family="'Inter', sans-serif" font-size="10" fill="#64748b" font-weight="normal">${txtVazio}</text>`;
                        offsetY += 13;
                    }
                }
            }
        });
        svgHTML += `</g>`;

        // 5.4 LEGENDA CLÍNICA DENTRO DO SVG
        svgHTML += `<g class="legenda-clinica-svg" transform="translate(40, ${alturaGrid + 20})">`;
        svgHTML += `<rect class="legend-bg" x="0" y="0" width="${larguraSVG - 80}" height="${alturaLegenda}" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2" rx="8" />`;
        svgHTML += `<text class="legend-title" x="15" y="20" font-family="'Inter', sans-serif" font-size="12" font-weight="bold" fill="#334155">LEGENDA CLÍNICA DE PADRÕES E DIAGNÓSTICOS</text>`;

        let curX = 15;
        let curY = 38;
        itensLegenda.forEach(item => {
            const larg = (item.label.length * 7.5) + 45;
            if (curX + larg > maxWLeg) {
                curX = 15;
                curY += rowH;
            }
            svgHTML += `<g transform="translate(${curX}, ${curY})">`;
            if (item.type === 'sadio') {
                svgHTML += `<rect class="legend-sym-box" x="0" y="-10" width="12" height="12" fill="white" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<circle class="legend-sym-circle" cx="19" cy="-4" r="6" fill="white" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<polygon class="legend-sym-diamond" points="31,-4 36,-9 41,-4 36,1" fill="white" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<text class="legend-item-text" x="48" y="0" font-family="'Inter', sans-serif" font-size="11" fill="#334155">${item.label}</text>`;
            } else if (item.type === 'hist_desc') {
                svgHTML += `<rect class="legend-sym-box simbolo-hist-desc" x="0" y="-10" width="12" height="12" fill="url(#pattern-hist-desc)" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<circle class="legend-sym-circle simbolo-hist-desc" cx="19" cy="-4" r="6" fill="url(#pattern-hist-desc)" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<polygon class="legend-sym-diamond simbolo-hist-desc" points="31,-4 36,-9 41,-4 36,1" fill="url(#pattern-hist-desc)" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<text class="legend-item-text" x="48" y="0" font-family="'Inter', sans-serif" font-size="11" fill="#334155">${item.label}</text>`;
            } else if (item.type === 'luto') {
                svgHTML += `<circle class="legend-sym-circle" cx="8" cy="-4" r="6" fill="white" stroke="#333" stroke-width="1.5" />`;
                svgHTML += `<line class="legend-sym-line" x1="0" y1="4" x2="16" y2="-12" stroke="#1e293b" stroke-width="2" />`;
                svgHTML += `<text class="legend-item-text" x="24" y="0" font-family="'Inter', sans-serif" font-size="11" fill="#334155">${item.label}</text>`;
            } else if (item.type === 'inferred') {
                svgHTML += `<rect class="legend-sym-box" x="0" y="-10" width="12" height="12" fill="white" stroke="#888" stroke-width="1.5" stroke-dasharray="2,2" />`;
                svgHTML += `<text class="legend-item-text" x="20" y="0" font-family="'Inter', sans-serif" font-size="11" fill="#64748b">${item.label}</text>`;
            } else if (item.type === 'gen_pos') {
                svgHTML += `<rect class="legend-sym-box" x="0" y="-11" width="14" height="14" rx="3" fill="rgba(124, 58, 237, 0.15)" stroke="#7c3aed" stroke-width="1.2" />`;
                svgHTML += `<text class="legend-gen-symbol" x="7" y="0" font-family="'Inter', sans-serif" font-size="12" font-weight="bold" fill="#7c3aed" text-anchor="middle">+</text>`;
                svgHTML += `<text class="legend-item-text" x="20" y="0" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#7c3aed">${item.label}</text>`;
            } else if (item.type === 'gen_neg') {
                svgHTML += `<rect class="legend-sym-box" x="0" y="-11" width="14" height="14" rx="3" fill="rgba(100, 116, 139, 0.15)" stroke="#64748b" stroke-width="1.2" />`;
                svgHTML += `<text class="legend-gen-symbol" x="7" y="-1" font-family="'Inter', sans-serif" font-size="12" font-weight="bold" fill="#475569" text-anchor="middle">-</text>`;
                svgHTML += `<text class="legend-item-text" x="20" y="0" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#475569">${item.label}</text>`;
            } else if (item.type === 'gen_vus') {
                svgHTML += `<rect class="legend-sym-box" x="0" y="-11" width="26" height="14" rx="3" fill="rgba(217, 119, 6, 0.15)" stroke="#d97706" stroke-width="1.2" />`;
                svgHTML += `<text class="legend-gen-symbol" x="13" y="0" font-family="'Inter', sans-serif" font-size="9" font-weight="bold" fill="#d97706" text-anchor="middle">VUS</text>`;
                svgHTML += `<text class="legend-item-text" x="32" y="0" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#d97706">${item.label}</text>`;
            } else if (item.type === 'diag') {
                svgHTML += `<rect class="legend-color-swatch" x="0" y="-10" width="14" height="14" rx="3" fill="${item.cor}" stroke="#333" stroke-width="1" />`;
                svgHTML += `<text class="legend-item-text" x="22" y="1" font-family="'Inter', sans-serif" font-size="11" font-weight="bold" fill="#1e293b">${item.label}</text>`;
            }
            svgHTML += `</g>`;
            curX += larg;
        });
        svgHTML += `</g>`;

        svgHTML += `</svg>`;

        // Renderiza no DOM
        this.stageElement.innerHTML = svgHTML;
        this.stageElement.setAttribute('data-largura', larguraSVG);
        this.stageElement.setAttribute('data-altura', alturaSVG);

        // Auto-fit automático suave ao carregar pela primeira vez, mantendo transformação em re-renderizações
        if (!this.jaFezAutoFitInicial) {
            setTimeout(() => {
                this.autoFit();
                this.jaFezAutoFitInicial = true;
            }, 60);
        } else {
            this.aplicarTransformacao();
        }
    },

    // ==========================================
    // DESENHO GEOMÉTRICO E FATIAMENTO
    // ==========================================
    desenharSimboloPessoa: function(x, y, p) {
        let html = '';
        const r = 20;
        const size = 40;
        const sexo = p.sexo || 'F';
        const afetado = p.afetado;
        const textos = p.textos || [];
        const isFalecido = p.dados && ((p.dados.estadoVital && p.dados.estadoVital.toLowerCase() === 'falecido') || Boolean(p.dados.idadeMorte));
        const qtdAgrupada = p.qtd_agrupada || 1;

        const diagsPuros = [];
        if (afetado) {
            textos.forEach(t => {
                const c = this.limparNomeDiagnostico(t);
                if (c) diagsPuros.push(c);
            });
        }
        const numDiags = diagsPuros.length;
        const borda = '#333333';
        const espessura = 2;

        const isHistDesc = (textos && textos.includes('Histórico desc.')) ||
            (p.dados && Boolean(this.obterListaDiags(p.dados).some(d => d && (String(d.codigo || d.code || '').toUpperCase() === 'HIST_DESC' || (d.tumor || d.nome) === 'Histórico desconhecido'))));

        if (numDiags === 0) {
            let fill = 'white';
            if (isHistDesc) {
                fill = 'url(#pattern-hist-desc)';
            } else if (afetado && !textos.includes('Sem histórico') && !textos.includes('Histórico desc.')) {
                fill = '#b71c1c';
            }
            const extraClass = isHistDesc ? 'simbolo-hist-desc' : '';

            if (sexo === 'M') {
                if (isHistDesc) {
                    html += `<rect class="simbolo-base-bg" x="${x - r}" y="${y - r}" width="${size}" height="${size}" fill="white" stroke="none" />`;
                }
                html += `<rect class="simbolo-membro ${extraClass}" x="${x - r}" y="${y - r}" width="${size}" height="${size}" fill="${fill}" stroke="${borda}" stroke-width="${espessura}" />`;
            } else if (sexo === 'I') {
                const pts = `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
                if (isHistDesc) {
                    html += `<polygon class="simbolo-base-bg" points="${pts}" fill="white" stroke="none" />`;
                }
                html += `<polygon class="simbolo-membro ${extraClass}" points="${pts}" fill="${fill}" stroke="${borda}" stroke-width="${espessura}" />`;
            } else {
                if (isHistDesc) {
                    html += `<circle class="simbolo-base-bg" cx="${x}" cy="${y}" r="${r}" fill="white" stroke="none" />`;
                }
                html += `<circle class="simbolo-membro ${extraClass}" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${borda}" stroke-width="${espessura}" />`;
            }
            if (qtdAgrupada > 1) {
                html += `<text class="texto-grupo-qtd" x="${x}" y="${y}" font-family="'Inter', sans-serif" font-size="15" font-weight="bold" fill="#2c3e50" text-anchor="middle" dominant-baseline="central">${qtdAgrupada}</text>`;
            }
        } else {
            html += `<g stroke="${borda}" stroke-width="${espessura}">`;
            if (sexo === 'M') {
                // Homem: Listras verticais
                const larguraFatia = size / numDiags;
                for (let i = 0; i < numDiags; i++) {
                    const cor = this.obterCorDiagnostico(diagsPuros[i]);
                    const startX = (x - r) + (i * larguraFatia);
                    html += `<rect class="fatia-diag" x="${startX}" y="${y - r}" width="${larguraFatia}" height="${size}" fill="${cor}" stroke="none" />`;
                }
                for (let i = 1; i < numDiags; i++) {
                    const linhaX = (x - r) + (i * larguraFatia);
                    html += `<line class="fatia-sep-line" x1="${linhaX}" y1="${y - r}" x2="${linhaX}" y2="${y + r}" stroke="white" stroke-width="1.5" />`;
                }
                html += `<rect class="simbolo-borda-externa" x="${x - r}" y="${y - r}" width="${size}" height="${size}" fill="none" stroke="${borda}" stroke-width="${espessura}" />`;
            } else if (sexo === 'I') {
                // Sexo Indeterminado (I): Losango / Diamond
                const pts = `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`;
                if (numDiags === 1) {
                    const cor = this.obterCorDiagnostico(diagsPuros[0]);
                    html += `<polygon class="simbolo-membro" points="${pts}" fill="${cor}" stroke="${borda}" stroke-width="${espessura}" />`;
                } else {
                    const clipId = `clip-losango-${Math.round(x)}-${Math.round(y)}`;
                    html += `<defs><clipPath id="${clipId}"><polygon points="${pts}" /></clipPath></defs>`;
                    html += `<g clip-path="url(#${clipId})">`;
                    const larguraFatia = size / numDiags;
                    for (let i = 0; i < numDiags; i++) {
                        const cor = this.obterCorDiagnostico(diagsPuros[i]);
                        const startX = (x - r) + (i * larguraFatia);
                        html += `<rect x="${startX}" y="${y - r}" width="${larguraFatia}" height="${size}" fill="${cor}" stroke="none" />`;
                    }
                    for (let i = 1; i < numDiags; i++) {
                        const linhaX = (x - r) + (i * larguraFatia);
                        html += `<line x1="${linhaX}" y1="${y - r}" x2="${linhaX}" y2="${y + r}" stroke="white" stroke-width="1.5" />`;
                    }
                    html += `</g>`;
                    html += `<polygon class="simbolo-borda-externa" points="${pts}" fill="none" stroke="${borda}" stroke-width="${espessura}" />`;
                }
            } else {
                // Mulher: Gráfico de Pizza Trigonométrico
                if (numDiags === 1) {
                    const cor = this.obterCorDiagnostico(diagsPuros[0]);
                    html += `<circle class="simbolo-membro" cx="${x}" cy="${y}" r="${r}" fill="${cor}" stroke="${borda}" stroke-width="${espessura}" />`;
                } else {
                    const passoAngulo = 360 / numDiags;
                    let anguloAtual = -90;
                    for (let i = 0; i < numDiags; i++) {
                        const cor = this.obterCorDiagnostico(diagsPuros[i]);
                        const proxAngulo = anguloAtual + passoAngulo;
                        const rad1 = (anguloAtual * Math.PI) / 180;
                        const rad2 = (proxAngulo * Math.PI) / 180;
                        const x1 = x + r * Math.cos(rad1);
                        const y1 = y + r * Math.sin(rad1);
                        const x2 = x + r * Math.cos(rad2);
                        const y2 = y + r * Math.sin(rad2);
                        const arcoLongo = passoAngulo > 180 ? 1 : 0;
                        const path = `M ${x} ${y} L ${x1} ${y1} A ${r} ${r} 0 ${arcoLongo} 1 ${x2} ${y2} Z`;
                        html += `<path d="${path}" fill="${cor}" stroke="white" stroke-width="1.5" />`;
                        anguloAtual = proxAngulo;
                    }
                    html += `<circle class="simbolo-borda-externa" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${borda}" stroke-width="${espessura}" />`;
                }
            }
            html += `</g>`;
        }

        // Convenção de Falecido (Traço diagonal de luto)
        if (isFalecido) {
            html += `<line class="linha-luto" x1="${x - r - 4}" y1="${y + r + 4}" x2="${x + r + 4}" y2="${y - r - 4}" stroke="#1e293b" stroke-width="2.5" />`;
        }

        return html;
    },

    // ==========================================
    // CONTROLES DE INTERFACE
    // ==========================================
    autoFit: function() {
        if (!this.containerElement || !this.stageElement) return;
        const svgW = parseFloat(this.stageElement.getAttribute('data-largura')) || 1400;
        const svgH = parseFloat(this.stageElement.getAttribute('data-altura')) || 900;

        const cW = this.containerElement.clientWidth - 60;
        const cH = this.containerElement.clientHeight - 60;

        if (cW <= 0 || cH <= 0) return;

        const scaleW = cW / svgW;
        const scaleH = cH / svgH;
        this.zoom = Math.max(0.2, Math.min(1.2, Math.min(scaleW, scaleH)));
        this.panX = Math.max(20, (this.containerElement.clientWidth - svgW * this.zoom) / 2);
        this.panY = 20;
        this.aplicarTransformacao();
    },

    zoomIn: function() {
        this.zoom = Math.min(2.5, this.zoom + 0.15);
        this.aplicarTransformacao();
    },

    zoomOut: function() {
        this.zoom = Math.max(0.2, this.zoom - 0.15);
        this.aplicarTransformacao();
    },

    resetZoom: function() {
        this.zoom = 1.0;
        this.panX = 30;
        this.panY = 20;
        this.aplicarTransformacao();
    },

    alternarVisao: function() {
        this.visaoAtual = (this.visaoAtual === 'exp') ? 'agr' : 'exp';
        const btn = document.getElementById('btn-toggle-visao');
        if (btn) {
            const svgUsers = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px;"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';
            if (this.visaoAtual === 'exp') {
                btn.innerHTML = `${svgUsers}Visão: Expandida`;
                btn.classList.remove('is-active-btn');
            } else {
                btn.innerHTML = `${svgUsers}Visão: Agrupada`;
                btn.classList.add('is-active-btn');
            }
        }
        this.renderizar(this.dadosParentesAtuais);
    },

    cicloGrade: function() {
        this.estadoGrade = (this.estadoGrade % 3) + 1;
        const btn = document.getElementById('btn-toggle-grade');
        const svg = document.getElementById('pedigree-svg-root');

        if (svg) {
            svg.classList.remove('grid-state-1', 'grid-state-2', 'grid-state-3');
            svg.classList.add(`grid-state-${this.estadoGrade}`);
        }

        if (btn) {
            const svgGrid = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px;"><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M3 15h18"></path><path d="M9 3v18"></path><path d="M15 3v18"></path></svg>';
            if (this.estadoGrade === 1) {
                btn.innerHTML = `${svgGrid}Grade: Completa`;
                btn.style.color = '#15803d';
            } else if (this.estadoGrade === 2) {
                btn.innerHTML = `${svgGrid}Grade: Apenas Linhas`;
                btn.style.color = '#2563eb';
            } else {
                btn.innerHTML = `${svgGrid}Grade: Oculta`;
                btn.style.color = '#64748b';
            }
        }
    },

    cicloRotulos: function() {
        const modos = ['A', 'B', 'C', 'D'];
        const idx = modos.indexOf(this.modoRotulos);
        this.modoRotulos = modos[(idx + 1) % modos.length];

        const btn = document.getElementById('btn-toggle-rotulos');
        if (btn) {
            const svgTag = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px;"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>';
            if (this.modoRotulos === 'A') {
                btn.innerHTML = `${svgTag}Detalhe: Completo`;
                btn.style.color = '#4f46e5';
            } else if (this.modoRotulos === 'B') {
                btn.innerHTML = `${svgTag}Detalhe: Só Diagnósticos`;
                btn.style.color = '#0284c7';
            } else if (this.modoRotulos === 'C') {
                btn.innerHTML = `${svgTag}Detalhe: Só Parentesco`;
                btn.style.color = '#059669';
            } else if (this.modoRotulos === 'D') {
                btn.innerHTML = `${svgTag}Detalhe: Limpo (Compacto)`;
                btn.style.color = '#d97706';
            }
        }

        this.renderizar(this.dadosParentesAtuais);
    },

    // Aliases para compatibilidade de botões
    alternarGrade: function() {
        this.cicloGrade();
    },

    ajustarZoom: function(delta) {
        if (delta > 0) this.zoomIn();
        else this.zoomOut();
    },

    resetarVisualizacao: function() {
        this.autoFit();
    },

    // ==========================================
    // EXPORTAÇÃO (PNG, SVG & PDF)
    // ==========================================
    exportarSVG: function() {
        const svgEl = document.getElementById('pedigree-svg-root');
        if (!svgEl) return;

        try {
            const isDark = (typeof document !== 'undefined') && (
                document.documentElement.getAttribute('data-theme') === 'dark' ||
                document.body.classList.contains('dark-mode')
            );
            if (isDark) {
                svgEl.classList.remove('dark-mode-svg');
                document.body.classList.remove('dark-mode');
                document.documentElement.setAttribute('data-theme', 'light');
            }

            const serializer = new XMLSerializer();
            const svgString = '<?xml version="1.0" standalone="no"?>\r\n' + serializer.serializeToString(svgEl);

            if (isDark) {
                svgEl.classList.add('dark-mode-svg');
                document.body.classList.add('dark-mode');
                document.documentElement.setAttribute('data-theme', 'dark');
            }

            const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
            const URL = window.URL || window.webkitURL || window;
            const blobURL = URL.createObjectURL(svgBlob);

            const link = document.createElement("a");
            link.download = "heredograma_clinico_oncogenetica.svg";
            link.href = blobURL;
            link.click();
        } catch (err) {
            console.error("Erro ao exportar SVG:", err);
            alert("Erro ao gerar arquivo vetorial SVG.");
        }
    },
    exportarPNG: async function() {
        const svgEl = document.getElementById('pedigree-svg-root');
        if (!svgEl) return;

        try {
            const isDark = (typeof document !== 'undefined') && (
                document.documentElement.getAttribute('data-theme') === 'dark' ||
                document.body.classList.contains('dark-mode')
            );
            if (isDark) {
                svgEl.classList.remove('dark-mode-svg');
                document.body.classList.remove('dark-mode');
                document.documentElement.setAttribute('data-theme', 'light');
            }

            const serializer = new XMLSerializer();
            const svgString = serializer.serializeToString(svgEl);

            if (isDark) {
                svgEl.classList.add('dark-mode-svg');
                document.body.classList.add('dark-mode');
                document.documentElement.setAttribute('data-theme', 'dark');
            }

            const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
            const URL = window.URL || window.webkitURL || window;
            const blobURL = URL.createObjectURL(svgBlob);

            const image = new Image();
            image.onload = () => {
                const canvas = document.createElement("canvas");
                const scale = 2; // Alta resolução (300 DPI)
                canvas.width = (svgEl.getAttribute("width") || 1400) * scale;
                canvas.height = (svgEl.getAttribute("height") || 900) * scale;
                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.scale(scale, scale);
                ctx.drawImage(image, 0, 0);

                const link = document.createElement("a");
                link.download = "heredograma_clinico_oncogenetica.png";
                link.href = canvas.toDataURL("image/png");
                link.click();
            };
            image.src = blobURL;
        } catch (err) {
            console.error("Erro ao exportar PNG:", err);
            alert("Erro ao gerar imagem PNG.");
        }
    },

    exportarPDF: async function() {
        const svgEl = document.getElementById('pedigree-svg-root');
        if (!svgEl) return;

        if (!window.jspdf || !window.jspdf.jsPDF) {
            window.print();
            return;
        }

        try {
            const isDark = (typeof document !== 'undefined') && (
                document.documentElement.getAttribute('data-theme') === 'dark' ||
                document.body.classList.contains('dark-mode')
            );
            if (isDark) {
                svgEl.classList.remove('dark-mode-svg');
                document.body.classList.remove('dark-mode');
                document.documentElement.setAttribute('data-theme', 'light');
            }

            const serializer = new XMLSerializer();
            const svgString = serializer.serializeToString(svgEl);

            if (isDark) {
                svgEl.classList.add('dark-mode-svg');
                document.body.classList.add('dark-mode');
                document.documentElement.setAttribute('data-theme', 'dark');
            }

            const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
            const URL = window.URL || window.webkitURL || window;
            const blobURL = URL.createObjectURL(svgBlob);

            const image = new Image();
            image.onload = () => {
                const canvas = document.createElement("canvas");
                const scale = 2;
                const origW = parseFloat(svgEl.getAttribute("width")) || 1400;
                const origH = parseFloat(svgEl.getAttribute("height")) || 900;
                canvas.width = origW * scale;
                canvas.height = origH * scale;
                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.scale(scale, scale);
                ctx.drawImage(image, 0, 0);

                const imgData = canvas.toDataURL("image/png");
                const { jsPDF } = window.jspdf;
                const pdf = new jsPDF('l', 'mm', 'a4'); // Paisagem (297x210mm)
                const pageW = pdf.internal.pageSize.getWidth();
                const pageH = pdf.internal.pageSize.getHeight();
                const margin = 12;
                const printW = pageW - margin * 2;
                const printH = pageH - margin * 2;

                const ratio = Math.min(printW / origW, printH / origH);
                const finalW = origW * ratio;
                const finalH = origH * ratio;
                const posX = (pageW - finalW) / 2;
                const posY = (pageH - finalH) / 2;

                pdf.addImage(imgData, 'PNG', posX, posY, finalW, finalH);
                pdf.save("heredograma_clinico_oncogenetica.pdf");
            };
            image.src = blobURL;
        } catch (err) {
            console.error("Erro ao gerar PDF:", err);
            window.print();
        }
    }
};

window.HeredogramaEngine = HeredogramaEngine;
