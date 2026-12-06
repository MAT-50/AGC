/**
 * AGC Analytics — Catálogo Clínico, Dicionário de Parentescos e Resolvedor REDCap
 * Fonte Canônica Única (shared/js/catalogo_clinico.js)
 * Consumido por: Formulário/, Gerador com IA/ e História Familiar/
 */

/**
 * Presets Didáticos e Dicionário Clínico
 * FMRP-USP - Ambulatório de Aconselhamento Genético do Câncer (AGC)
 */

// ============================================================================
// DICIONÁRIO DE DIAGNÓSTICOS E TUMORES (PADRÃO REDCAP ONCOGENÉTICA)
// ============================================================================

// Lista oficial REDCap para pessoas do sexo Feminino (fonte canônica: shared/schemas/redcap_contracts.json)
const _REDCAP_CONTRACTS_REF = (typeof window !== 'undefined' && window.AGC_REDCAP_CONTRACTS) ? window.AGC_REDCAP_CONTRACTS : null;
const LISTA_TUMORES_REDCAP_FEMININO = (_REDCAP_CONTRACTS_REF && Array.isArray(_REDCAP_CONTRACTS_REF.tumores_hf_feminino))
    ? _REDCAP_CONTRACTS_REF.tumores_hf_feminino.map(item => ({ ...item }))
    : [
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
        { code: "10", label: "Outro", en: "Other cancer", isOutro: true },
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
    ];

// Lista oficial REDCap para pessoas do sexo Masculino (derivada da regra canônica em redcap_contracts.json):
// No REDCap, homens não possuem código 0 (Endométrio) e o código 6 é Câncer de Próstata (no lugar de Ovário).
const _REGRA_MASC_REF = (_REDCAP_CONTRACTS_REF && _REDCAP_CONTRACTS_REF.regra_sexo_masculino)
    ? _REDCAP_CONTRACTS_REF.regra_sexo_masculino
    : { excluir_codigos: ["0"], sobrescrever: { "6": { code: "6", label: "Câncer de Próstata", en: "Prostate cancer" } } };

const LISTA_TUMORES_REDCAP_MASCULINO = LISTA_TUMORES_REDCAP_FEMININO
    .filter(item => !(_REGRA_MASC_REF.excluir_codigos || ["0"]).includes(String(item.code)))
    .map(item => {
        const ov = _REGRA_MASC_REF.sobrescrever && _REGRA_MASC_REF.sobrescrever[String(item.code)];
        if (ov) {
            return { ...ov };
        }
        return { ...item };
    });

// Lista combinada para pessoas com sexo Indeterminado ('I')
const LISTA_TUMORES_REDCAP_INDETERMINADO = (() => {
    const lista = [];
    LISTA_TUMORES_REDCAP_FEMININO.forEach(item => {
        lista.push({ ...item });
        if (item.code === "6") {
            lista.push({ code: "6", label: "Câncer de Próstata", en: "Prostate cancer" });
        }
    });
    return lista;
})();

/**
 * Retorna a lista oficial de diagnósticos REDCap de acordo com o sexo da pessoa.
 * Se sexo for "M", retorna a lista masculina (sem código 0, com Próstata no código 6).
 * Se sexo for "I" (indeterminado), inclui opções femininas e Próstata.
 * Caso contrário ("F"), retorna a lista feminina.
 */
function obterListaTumoresPorSexo(sexo) {
    const s = (sexo || "").toUpperCase().trim();
    if (s === "M") return LISTA_TUMORES_REDCAP_MASCULINO;
    if (s === "I") return LISTA_TUMORES_REDCAP_INDETERMINADO;
    return LISTA_TUMORES_REDCAP_FEMININO;
}

/**
 * Normaliza string para matching robusto (sem acentos, minúscula, sem espaços extras)
 */
function _normTumorStr(str) {
    return String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/^\d+,\s*/, "")
        .trim();
}

/**
 * Resolve e padroniza um objeto de diagnóstico para compatibilidade total
 * entre o Gerador de Heredogramas (heredograma.js) e o Formulário / REDCap (redcap_calibrador_hf.js).
 * - Preenche simultaneamente `codigo` (Formulário/REDCap) e `code` (Gerador/Heredograma)
 * - Preenche `outro` (Formulário/REDCap) e preserva `outroTexto` (Gerador) sem duplicar rótulos no SVG
 * - Mapeia sinônimos clínicos (Intestino/Reto -> 7, Bexiga -> 23, Próstata -> 6 em M, etc.)
 * - Mapeia tumores específicos fora dos 25 códigos REDCap para codigo "10" + outro "<nome específico>"
 */
function resolverDiagnosticoRedcap(diag, sexo = "F") {
    if (!diag) {
        return {
            tumor: "Sem histórico",
            codigo: "SEM_HIST",
            code: "SEM_HIST",
            isStatus: true,
            idade: null,
            outro: "",
            outroTexto: ""
        };
    }

    const s = (sexo || "F").toUpperCase().trim();
    let rawTumor = String(diag.tumor || diag.nome || diag.label || "").trim();
    let rawCode = String(diag.codigo !== undefined && diag.codigo !== null ? diag.codigo : (diag.code !== undefined && diag.code !== null ? diag.code : "")).trim();
    let rawOutro = String(diag.outro || diag.outroTexto || "").trim();
    const idadeVal = (diag.idade !== null && diag.idade !== undefined && diag.idade !== "" && !isNaN(Number(diag.idade)))
        ? parseInt(diag.idade, 10)
        : null;

    const normTumor = _normTumorStr(rawTumor);
    const normCode = rawCode.toUpperCase();

    // 1. Status clínicos (Histórico desconhecido / Sem histórico)
    if (
        normCode === "HIST_DESC" || normCode === "0_DESC" ||
        normTumor === "historico desconhecido" || normTumor === "don't know" ||
        normTumor === "dont know" || normTumor === "desconhecido"
    ) {
        return {
            tumor: "Histórico desconhecido",
            codigo: "HIST_DESC",
            code: "HIST_DESC",
            isStatus: true,
            idade: null,
            outro: "",
            outroTexto: ""
        };
    }

    if (
        !rawTumor && !rawCode ||
        normCode === "SEM_HIST" || normCode === "1_NONE" ||
        normTumor === "sem historico" || normTumor === "none listed" ||
        normTumor === "sem neoplasias relatadas"
    ) {
        return {
            tumor: "Sem histórico",
            codigo: "SEM_HIST",
            code: "SEM_HIST",
            isStatus: true,
            idade: null,
            outro: "",
            outroTexto: ""
        };
    }

    // 2. Extração de texto embutido em "Outro: X" ou "Outro (X)"
    let isGenericOutro = (normTumor === "outro" || normTumor === "outros" || normTumor === "outro cancer");
    if (!rawOutro && rawTumor) {
        const mOutro = rawTumor.match(/^(?:outros?(?:\s+c[aâ]ncer)?)\s*(?::\s*|\((.+)\)$)(.*)$/i);
        if (mOutro) {
            rawOutro = (mOutro[1] || mOutro[2] || "").trim().replace(/\)$/, "").trim();
            isGenericOutro = true;
            rawTumor = "Outro";
        }
    }

    // 3. Correção defensiva de código legado incorreto para Próstata (code "0" em homens -> "6")
    if (s === "M" && rawCode === "0" && normTumor.includes("prostat")) {
        rawCode = "6";
    }

    // 4. Se explicitamente genérico "Outro", tenta primeiro ver se o texto especificado é um tumor oficial
    if (isGenericOutro) {
        return {
            tumor: "Outro",
            codigo: "10",
            code: "10",
            isStatus: false,
            idade: idadeVal,
            outro: rawOutro,
            outroTexto: rawOutro
        };
    }

    // 5. Matching exato contra o catálogo oficial REDCap do sexo
    const listaSexo = obterListaTumoresPorSexo(s);
    const nomeNormLegado = _normTumorStr(normalizarNomeTumor(rawTumor));

    let matchOficial = listaSexo.find(item => !item.isStatus && item.code !== "10" && (
        _normTumorStr(item.label) === normTumor ||
        _normTumorStr(item.label) === nomeNormLegado ||
        (item.en && _normTumorStr(item.en) === normTumor)
    ));

    if (matchOficial) {
        return {
            tumor: rawTumor,
            codigo: matchOficial.code,
            code: matchOficial.code,
            isStatus: false,
            idade: idadeVal,
            outro: "",
            outroTexto: ""
        };
    }

    // 6. Matching por sinônimos clínicos e subtipos (ex: "Câncer de Intestino", "Câncer de Bexiga", "Câncer de Rim (Células Claras)")
    let codigoDeduzido = "";

    if (normTumor.includes("cowden")) codigoDeduzido = "11";
    else if (normTumor.includes("bannayan")) codigoDeduzido = "12";
    else if (normTumor.includes("polipose juvenil")) codigoDeduzido = "19";
    else if (normTumor.includes("peutz")) codigoDeduzido = "20";
    else if (normTumor.includes("hippel") || /\bvhl\b/.test(normTumor)) codigoDeduzido = "21";
    else if (normTumor.includes("periton") || /\btuba\b/.test(normTumor) || normTumor.includes("trompa")) codigoDeduzido = "13";
    else if (normTumor.includes("osteossarcoma") || normTumor === "osteo") codigoDeduzido = "14";
    else if (normTumor.includes("sarcoma")) codigoDeduzido = "15";
    else if (/\bsnc\b/.test(normTumor) || normTumor.includes("sistema nervoso") || normTumor.includes("cerebr") || normTumor.includes("glioblast") || normTumor.includes("astrocit") || normTumor.includes("meduloblast") || normTumor.includes("plexo coroide")) codigoDeduzido = "16";
    else if ((normTumor.includes("adrenocortical") || normTumor.includes("suprarrenal") || normTumor.includes("adrenal")) && !normTumor.includes("feocromocitoma")) codigoDeduzido = "17";
    else if (normTumor.includes("gastric") || normTumor.includes("estomago")) codigoDeduzido = "18";
    else if (normTumor.includes("intestino delgado") || normTumor.includes("int. delgado") || normTumor.includes("duodeno") || normTumor.includes("jejuno") || /\bileo\b/.test(normTumor)) codigoDeduzido = "22";
    else if (normTumor.includes("urotelial") || normTumor.includes("bexiga") || normTumor.includes("ureter") || normTumor.includes("pelve renal")) codigoDeduzido = "23";
    else if (normTumor.includes("sebaceo")) codigoDeduzido = "24";
    else if (normTumor.includes("vias biliares") || normTumor.includes("colangiocarcinoma") || normTumor.includes("vesicula biliar")) codigoDeduzido = "25";
    else if (normTumor.includes("queratoacantoma") || normTumor.includes("ceratoacantoma")) codigoDeduzido = "26";
    else if (normTumor.includes("mama")) codigoDeduzido = "5";
    else if (normTumor.includes("ovario")) codigoDeduzido = (s === "M") ? "10" : "6";
    else if (normTumor.includes("prostat")) codigoDeduzido = (s === "F") ? "10" : "6";
    else if (normTumor.includes("colon") || /\breto\b/.test(normTumor) || normTumor.includes("retossigmoide") || normTumor.includes("colorretal") || normTumor.includes("intestino") || /\bceco\b/.test(normTumor) || normTumor.includes("sigmoide")) codigoDeduzido = "7";
    else if (normTumor.includes("pancrea")) codigoDeduzido = "8";
    else if (normTumor.includes("linfoma") || normTumor.includes("leucemia")) codigoDeduzido = "9";
    else if (normTumor.includes("pulmao") || normTumor.includes("pulmonar")) codigoDeduzido = "1";
    else if (normTumor.includes("melanoma") && !normTumor.includes("nao melanoma") && !normTumor.includes("nao-melanoma") && !normTumor.includes("n-mel")) codigoDeduzido = "2";
    else if (/\brim\b/.test(normTumor) || normTumor.includes("renal")) codigoDeduzido = "4";
    else if ((normTumor.includes("endometrio") || (/\butero\b/.test(normTumor) && !normTumor.includes("colo"))) && s !== "M") codigoDeduzido = "0";

    // Se ainda não achou pelo texto, verifica se rawCode já é um código REDCap numérico válido para o sexo
    if (!codigoDeduzido && rawCode && /^\d+$/.test(rawCode) && rawCode !== "10") {
        const existeParaSexo = listaSexo.some(item => !item.isStatus && item.code === rawCode);
        if (existeParaSexo) {
            codigoDeduzido = rawCode;
        }
    }

    if (codigoDeduzido && codigoDeduzido !== "10") {
        return {
            tumor: rawTumor,
            codigo: codigoDeduzido,
            code: codigoDeduzido,
            isStatus: false,
            idade: idadeVal,
            outro: "",
            outroTexto: ""
        };
    }

    // 7. Fallback oficial REDCap: tumor específico fora dos 25 códigos -> codigo "10" + outro com o nome específico
    // Preserva `tumor` com o nome específico para cores/legendas do heredograma e envia `outro` para *_othercan no REDCap.
    return {
        tumor: rawTumor,
        codigo: "10",
        code: "10",
        isStatus: false,
        idade: idadeVal,
        outro: rawOutro || rawTumor,
        outroTexto: ""
    };
}

/**
 * Normaliza toda uma lista de parentes garantindo códigos REDCap, `history_code` e campos de compatibilidade.
 */
function normalizarParentesRedcap(parentes) {
    if (!Array.isArray(parentes)) return [];
    return parentes.map(p => {
        const clone = Object.assign({}, p);
        const sexo = (clone.sexo || "F").toUpperCase().trim();
        const diagsOrig = Array.isArray(clone.diags) ? clone.diags : [];
        let diagsResolvidos = diagsOrig.map(d => resolverDiagnosticoRedcap(d, sexo));

        const temTumorReal = diagsResolvidos.some(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC");
        if (temTumorReal) {
            diagsResolvidos = diagsResolvidos.filter(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC");
            clone.history_code = "2";
        } else if (diagsResolvidos.some(d => d.codigo === "HIST_DESC")) {
            diagsResolvidos = [resolverDiagnosticoRedcap({ codigo: "HIST_DESC", tumor: "Histórico desconhecido" }, sexo)];
            clone.history_code = "0";
        } else {
            diagsResolvidos = [resolverDiagnosticoRedcap({ codigo: "SEM_HIST", tumor: "Sem histórico" }, sexo)];
            clone.history_code = "1";
        }

        clone.diags = diagsResolvidos;
        return clone;
    });
}

/**
 * Normaliza abreviações legadas (ex: "CA de Mama") para os nomes oficiais da nova lista REDCap.
 */
function normalizarNomeTumor(nome) {
    if (!nome) return "";
    const mapa = {
        "CA de Mama": "Câncer de Mama",
        "CA de Ovário": "Câncer de Ovário",
        "CA de Cólon": "Câncer de Cólon",
        "CA de Reto": "Câncer de Cólon",
        "CA de Próstata": "Câncer de Próstata",
        "CA de Pâncreas": "Câncer de Pâncreas",
        "CA de Estômago": "Câncer Gástrico",
        "CA de Endométrio": "Câncer de Endométrio",
        "CA de Rim": "Câncer de Rim",
        "CA de Pulmão": "Câncer de Pulmão",
        "Tumor de SNC": "Tumor de SNC (Sistema Nervoso Central)",
        "Sarcoma": "Sarcoma de Partes Moles",
        "CA Adrenocortical": "Carcinoma Adrenocortical",
        "CA Urotelial": "Carcinoma Urotelial",
        "Linfoma / Leucemia": "Linfoma ou Leucemia",
        "CA Int. Delgado": "Câncer de Intestino Delgado",
        "CA Perit/Tuba": "Câncer Epitelial de Peritônio/Tuba Uterina Confirmado",
        "CA Sebáceo": "Carcinoma / Adenoma Sebáceo",
        "Ceratoacantoma": "Queratoacantoma",
        "Síndrome de Cowden": "Diagnóstico de Síndrome de Cowden",
        "Sínd. Bannayan-R-R": "Diagnóstico de Síndrome de Bannayan-Riley-Ruvalcaba",
        "Sínd. Peutz-Jeghers": "Diagnóstico de Síndrome de Peutz-Jeghers",
        "Sínd. Polipose Juvenil": "Diagnóstico de Síndrome de Polipose Juvenil",
        "Sínd. VHL": "Diagnóstico de Síndrome de von Hippel-Lindau (VHL)",
        "Outro Câncer": "Outro",
        "Outro câncer": "Outro",
        "Outro": "Outro"
    };
    return mapa[nome] || nome;
}

// Lista unificada para retrocompatibilidade
const LISTA_TUMORES_CLINICOS = [
    ...LISTA_TUMORES_REDCAP_FEMININO.filter(t => !t.isStatus).map(t => t.label),
    "Câncer de Próstata"
];

// Paleta de cores clínicas distintas para a diferenciação visual no SVG
// Cada diagnóstico oficial REDCap possui cor única com alta separação perceptual (Delta-E > 80)
const PALETA_CORES_TUMORES = {
    // Diagnósticos Oficiais REDCap com Cores de Máxima Distinção Perceptual
    "Câncer de Mama": "#0284c7",           // Azul Celeste / Sky Blue
    "Câncer de Cólon": "#d97706",          // Âmbar / Laranja Queimado
    "Câncer de Ovário": "#059669",         // Verde Esmeralda Profundo
    "Câncer de Endométrio": "#ec4899",      // Rosa Choque / Magenta Vivo
    "Câncer de Próstata": "#6366f1",       // Índigo / Violeta Azulado (Totalmente distinto de Sarcoma)
    "Câncer de Rim": "#06b6d4",            // Ciano / Aqua Brilhante (Totalmente distinto de Mama)
    "Câncer Gástrico": "#84cc16",          // Verde Limão / Lime (Totalmente distinto de Ovário)
    "Câncer de Pâncreas": "#f97316",       // Tangerina / Laranja Vibrante
    "Câncer de Pulmão": "#64748b",         // Cinza Aço / Slate
    "Melanoma": "#0f172a",                 // Preto Grafite / Carvão
    "Tumor de SNC (Sistema Nervoso Central)": "#dc2626", // Vermelho Puro (O único vermelho principal)
    "Sarcoma de Partes Moles": "#a855f7",  // Roxo / Púrpura Intenso (Totalmente distinto de Próstata)
    "Osteossarcoma": "#eab308",            // Amarelo Ouro / Dourado (Totalmente distinto de SNC)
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
    "Outro câncer": "#737373",             // Cinza Neutro

    // Neoplasias Adicionais Frequentes em Serviços de Oncogenética (Casos Reais)
    "Câncer de Pele Não Melanoma": "#ca8a04", // Mostarda Dourada
    "câncer de pele não melanoma": "#ca8a04",
    "Câncer de Pele": "#ca8a04",
    "Câncer de Garganta": "#e11d48",          // Vermelho Rosado / Cabeça e Pescoço
    "câncer de garganta": "#e11d48",
    "Tumor de Cabeça e Pescoço": "#e11d48",
    "Câncer de Colo de Útero": "#10b981",     // Verde Esmeralda
    "Câncer de colo de útero": "#10b981",
    "Câncer de Útero": "#ec4899",             // Rosa Magenta
    "Câncer de útero": "#ec4899",
    "Carcinoma Hepatocelular": "#ea580c",     // Laranja Escuro Queimado
    "Câncer Hepático": "#ea580c",
    "Câncer de Fígado": "#ea580c",
    "Sítio Primário Desconhecido": "#059669", // Verde Petróleo
    "Sítio primário desconhecido": "#059669",
    "Câncer de Adrenal": "#78350f",           // Castanho Escuro
    "Feocromocitoma": "#78350f",
    "Câncer de Bexiga": "#1d4ed8",            // Azul Cobalto
    "Câncer de Intestino": "#d97706",         // Âmbar
    "Câncer de Reto": "#d97706",

    // Aliases e Compatibilidade com Presets Didáticos Legados
    "CA de Mama": "#0284c7",
    "CA de Ovário": "#059669",
    "CA de Cólon": "#d97706",
    "CA de Reto": "#d97706",
    "CA de Próstata": "#6366f1",
    "CA de Pâncreas": "#f97316",
    "CA de Estômago": "#84cc16",
    "CA de Endométrio": "#ec4899",
    "CA de Rim": "#06b6d4",
    "CA de Pulmão": "#64748b",
    "Tumor de SNC": "#dc2626",
    "Sarcoma": "#a855f7",
    "Osteo": "#eab308",
    "CA Adrenocortical": "#78350f",
    "CA Urotelial": "#1d4ed8",
    "CA de Tireoide": "#475569",
    "Linfoma / Leucemia": "#14b8a6",
    "CA Int. Delgado": "#fb923c",
    "CA de Colo Uterino": "#f43f5e",
    "CA de Vias Biliares": "#ca8a04",
    "CA de Esôfago": "#854d0e",
    "CA de Fígado": "#a16207",
    "CA Perit/Tuba": "#166534",
    "CA de Pele ñ-mel": "#94a3b8",
    "CA Sebáceo": "#f43f5e",
    "Ceratoacantoma": "#fda4af",
    "Tumor Neuroendócrino": "#4f46e5",
    "Paraganglioma": "#4338ca",
    "CA de Timo": "#6b7280",
    "CA de Testículo": "#2563eb",
    "CA de Pênis": "#1e3a8a",
    "CA de Ânus": "#713f12",
    "CA de Cab/Pesc": "#be123c",
    "Síndrome de Cowden": "#0e7490",
    "Sínd. Peutz-Jeghers": "#3f6212",
    "Sínd. Polipose Juvenil": "#9a3412",
    "Sínd. VHL": "#312e81",
    "Sínd. Lynch (Não esp.)": "#b91c1c",
    "Outro Câncer": "#737373"
};

if (typeof window !== 'undefined') {
    window.PALETA_CORES_TUMORES = PALETA_CORES_TUMORES;
    window.normalizarNomeTumor = normalizarNomeTumor;
    window.resolverDiagnosticoRedcap = resolverDiagnosticoRedcap;
    window.normalizarParentesRedcap = normalizarParentesRedcap;
}

// Lista Padronizada de Parentescos para o Dropdown com Grau de Parentesco e Sexo
const DICIONARIO_PARENTESCOS = [
    { label: "Probando (Paciente)", categoria: "probando", sexo: "F", grau: "P", codA: "A1", codB: 0, codC: 0 },
    
    // 1º Grau (50% de compartilhamento genético)
    { label: "Pai", categoria: "pai", sexo: "M", grau: "1°", codA: "B1", codB: 0, codC: 0 },
    { label: "Mãe", categoria: "mae", sexo: "F", grau: "1°", codA: "C1", codB: 0, codC: 0 },
    { label: "Irmão", categoria: "irmao", sexo: "M", grau: "1°", codA: "A2", codB: 0, codC: 0 },
    { label: "Irmã", categoria: "irmao", sexo: "F", grau: "1°", codA: "A2", codB: 0, codC: 0 },
    { label: "Filho", categoria: "filho", sexo: "M", grau: "1°", codA: "A1", codB: 1, codC: 0 },
    { label: "Filha", categoria: "filho", sexo: "F", grau: "1°", codA: "A1", codB: 1, codC: 0 },
    { label: "Cônjuge do Filho", categoria: "conjuge_filho", sexo: "F", grau: "N", codA: "Z1.A1", codB: 1, codC: 0 },
    { label: "Cônjuge da Filha", categoria: "conjuge_filho", sexo: "M", grau: "N", codA: "Z1.A1", codB: 1, codC: 0 },
    { label: "Cônjuge do Neto", categoria: "conjuge_neto", sexo: "F", grau: "N", codA: "Z1.A1", codB: 1, codC: 1 },
    { label: "Cônjuge da Neta", categoria: "conjuge_neto", sexo: "M", grau: "N", codA: "Z1.A1", codB: 1, codC: 1 },
    { label: "Cônjuge do Sobrinho", categoria: "conjuge_sobrinho", sexo: "F", grau: "N", codA: "Z1.A2", codB: 1, codC: 0 },
    { label: "Cônjuge da Sobrinha", categoria: "conjuge_sobrinho", sexo: "M", grau: "N", codA: "Z1.A2", codB: 1, codC: 0 },
    { label: "Cônjuge do Sobrinho-Neto", categoria: "conjuge_sobrinho_neto", sexo: "F", grau: "N", codA: "Z1.A2", codB: 1, codC: 1 },
    { label: "Cônjuge da Sobrinha-Neta", categoria: "conjuge_sobrinho_neto", sexo: "M", grau: "N", codA: "Z1.A2", codB: 1, codC: 1 },
    { label: "Cônjuge do Primo Paterno", categoria: "conjuge_primo_pat", sexo: "F", grau: "N", codA: "Z1.B2", codB: 1, codC: 0 },
    { label: "Cônjuge da Prima Paterna", categoria: "conjuge_primo_pat", sexo: "M", grau: "N", codA: "Z1.B2", codB: 1, codC: 0 },
    { label: "Cônjuge do Primo Materno", categoria: "conjuge_primo_mat", sexo: "F", grau: "N", codA: "Z1.C2", codB: 1, codC: 0 },
    { label: "Cônjuge da Prima Materna", categoria: "conjuge_primo_mat", sexo: "M", grau: "N", codA: "Z1.C2", codB: 1, codC: 0 },
    { label: "Cônjuge do Avô Paterno", categoria: "conjuge_avo_pat", sexo: "F", grau: "N", codA: "Z1.D1", codB: 0, codC: 0 },
    { label: "Cônjuge da Avó Paterna", categoria: "conjuge_avoa_pat", sexo: "M", grau: "N", codA: "Z1.E1", codB: 0, codC: 0 },
    { label: "Cônjuge do Avô Materno", categoria: "conjuge_avo_mat", sexo: "F", grau: "N", codA: "Z1.F1", codB: 0, codC: 0 },
    { label: "Cônjuge da Avó Materna", categoria: "conjuge_avoa_mat", sexo: "M", grau: "N", codA: "Z1.G1", codB: 0, codC: 0 },

    // 2º Grau (25% de compartilhamento genético)
    { label: "Avô Paterno", categoria: "avo_pat", sexo: "M", grau: "2°", codA: "D1", codB: 0, codC: 0 },
    { label: "Avó Paterna", categoria: "avoa_pat", sexo: "F", grau: "2°", codA: "E1", codB: 0, codC: 0 },
    { label: "Avô Materno", categoria: "avo_mat", sexo: "M", grau: "2°", codA: "F1", codB: 0, codC: 0 },
    { label: "Avó Materna", categoria: "avoa_mat", sexo: "F", grau: "2°", codA: "G1", codB: 0, codC: 0 },
    { label: "Tio Paterno", categoria: "tio_pat", sexo: "M", grau: "2°", codA: "B2", codB: 0, codC: 0 },
    { label: "Tia Paterna", categoria: "tio_pat", sexo: "F", grau: "2°", codA: "B2", codB: 0, codC: 0 },
    { label: "Tio Materno", categoria: "tio_mat", sexo: "M", grau: "2°", codA: "C2", codB: 0, codC: 0 },
    { label: "Tia Materna", categoria: "tio_mat", sexo: "F", grau: "2°", codA: "C2", codB: 0, codC: 0 },
    { label: "Sobrinho", categoria: "sobrinho", sexo: "M", grau: "2°", codA: "A2", codB: 1, codC: 0 },
    { label: "Sobrinha", categoria: "sobrinho", sexo: "F", grau: "2°", codA: "A2", codB: 1, codC: 0 },
    { label: "Neto", categoria: "neto", sexo: "M", grau: "2°", codA: "A1", codB: 1, codC: 1 },
    { label: "Neta", categoria: "neto", sexo: "F", grau: "2°", codA: "A1", codB: 1, codC: 1 },
    { label: "Meio-Irmão Paterno", categoria: "meio_pat", sexo: "M", grau: "2°", codA: "B1", codB: 1, codC: 0 },
    { label: "Meia-Irmã Paterna", categoria: "meio_pat", sexo: "F", grau: "2°", codA: "B1", codB: 1, codC: 0 },
    { label: "Meio-Irmão Materno", categoria: "meio_mat", sexo: "M", grau: "2°", codA: "C1", codB: 1, codC: 0 },
    { label: "Meia-Irmã Materna", categoria: "meio_mat", sexo: "F", grau: "2°", codA: "C1", codB: 1, codC: 0 },

    // 3º Grau (12.5% de compartilhamento genético)
    { label: "Bisavô (pai do avô paterno)", categoria: "bisavo_pp", sexo: "M", grau: "3°", codA: "H1", codB: 0, codC: 0 },
    { label: "Bisavó (mãe do avô paterno)", categoria: "bisavo_pp", sexo: "F", grau: "3°", codA: "I1", codB: 0, codC: 0 },
    { label: "Bisavô (pai da avó paterna)", categoria: "bisavo_pm", sexo: "M", grau: "3°", codA: "J1", codB: 0, codC: 0 },
    { label: "Bisavó (mãe da avó paterna)", categoria: "bisavo_pm", sexo: "F", grau: "3°", codA: "K1", codB: 0, codC: 0 },
    { label: "Bisavô (pai do avô materno)", categoria: "bisavo_mp", sexo: "M", grau: "3°", codA: "L1", codB: 0, codC: 0 },
    { label: "Bisavó (mãe do avô materno)", categoria: "bisavo_mp", sexo: "F", grau: "3°", codA: "M1", codB: 0, codC: 0 },
    { label: "Bisavô (pai da avó materna)", categoria: "bisavo_mm", sexo: "M", grau: "3°", codA: "N1", codB: 0, codC: 0 },
    { label: "Bisavó (mãe da avó materna)", categoria: "bisavo_mm", sexo: "F", grau: "3°", codA: "O1", codB: 0, codC: 0 },
    { label: "Tio-Avô Paterno", categoria: "tio_avo_pat", sexo: "M", grau: "3°", codA: "D2", codB: 0, codC: 0 },
    { label: "Tia-Avó Paterna", categoria: "tio_avo_pat", sexo: "F", grau: "3°", codA: "D2", codB: 0, codC: 0 },
    { label: "Tio-Avô Materno", categoria: "tio_avo_mat", sexo: "M", grau: "3°", codA: "F2", codB: 0, codC: 0 },
    { label: "Tia-Avó Materna", categoria: "tio_avo_mat", sexo: "F", grau: "3°", codA: "F2", codB: 0, codC: 0 },
    { label: "Primo Paterno", categoria: "primo_pat", sexo: "M", grau: "3°", codA: "B2", codB: 1, codC: 0 },
    { label: "Prima Paterna", categoria: "primo_pat", sexo: "F", grau: "3°", codA: "B2", codB: 1, codC: 0 },
    { label: "Primo Materno", categoria: "primo_mat", sexo: "M", grau: "3°", codA: "C2", codB: 1, codC: 0 },
    { label: "Prima Materna", categoria: "primo_mat", sexo: "F", grau: "3°", codA: "C2", codB: 1, codC: 0 },
    { label: "Sobrinho-Neto", categoria: "sobrinho_neto", sexo: "M", grau: "3°", codA: "A2", codB: 1, codC: 1 },
    { label: "Sobrinha-Neta", categoria: "sobrinho_neto", sexo: "F", grau: "3°", codA: "A2", codB: 1, codC: 1 },
    { label: "Bisneto", categoria: "bisneto", sexo: "M", grau: "3°", codA: "A1", codB: 1, codC: "1.1" },
    { label: "Bisneta", categoria: "bisneto", sexo: "F", grau: "3°", codA: "A1", codB: 1, codC: "1.1" },
    { label: "Cônjuge do Bisneto", categoria: "conjuge_bisneto", sexo: "F", grau: "N", codA: "Z1.A1", codB: 1, codC: "1.1" },
    { label: "Cônjuge da Bisneta", categoria: "conjuge_bisneto", sexo: "M", grau: "N", codA: "Z1.A1", codB: 1, codC: "1.1" },
    { label: "Meio-Tio (filho do avô paterno)", categoria: "meio_tio_avo_pat", sexo: "M", grau: "3°", codA: "D1", codB: 1, codC: 0 },
    { label: "Meia-Tia (filha do avô paterno)", categoria: "meio_tio_avo_pat", sexo: "F", grau: "3°", codA: "D1", codB: 1, codC: 0 },
    { label: "Meio-Tio (filho da avó paterna)", categoria: "meio_tio_avoa_pat", sexo: "M", grau: "3°", codA: "E1", codB: 1, codC: 0 },
    { label: "Meia-Tia (filha da avó paterna)", categoria: "meio_tio_avoa_pat", sexo: "F", grau: "3°", codA: "E1", codB: 1, codC: 0 },
    { label: "Meio-Tio (filho do avô materno)", categoria: "meio_tio_avo_mat", sexo: "M", grau: "3°", codA: "F1", codB: 1, codC: 0 },
    { label: "Meia-Tia (filha do avô materno)", categoria: "meio_tio_avo_mat", sexo: "F", grau: "3°", codA: "F1", codB: 1, codC: 0 },
    { label: "Meio-Tio (filho da avó materna)", categoria: "meio_tio_avoa_mat", sexo: "M", grau: "3°", codA: "G1", codB: 1, codC: 0 },
    { label: "Meia-Tia (filha da avó materna)", categoria: "meio_tio_avoa_mat", sexo: "F", grau: "3°", codA: "G1", codB: 1, codC: 0 },
    { label: "Meio-Sobrinho Paterno", categoria: "meio_sobrinho_pat", sexo: "M", grau: "3°", codA: "B1", codB: 1, codC: 1 },
    { label: "Meia-Sobrinha Paterna", categoria: "meio_sobrinho_pat", sexo: "F", grau: "3°", codA: "B1", codB: 1, codC: 1 },
    { label: "Meio-Sobrinho Materno", categoria: "meio_sobrinho_mat", sexo: "M", grau: "3°", codA: "C1", codB: 1, codC: 1 },
    { label: "Meia-Sobrinha Materna", categoria: "meio_sobrinho_mat", sexo: "F", grau: "3°", codA: "C1", codB: 1, codC: 1 },

    // 4º Grau
    { label: "Filho de Tio-Avô Mat. (Primo da Mãe)", categoria: "primo_mae_mat", sexo: "M", grau: "4°", codA: "F2", codB: 1, codC: 0 },
    { label: "Filha de Tio-Avô Mat. (Prima da Mãe)", categoria: "primo_mae_mat", sexo: "F", grau: "4°", codA: "F2", codB: 1, codC: 0 }
];

// Pares canônicos de flexão de gênero para garantir consistência gramatical bidirecional
const PARES_GENERO_PARENTESCO = [
    { m: "Irmão", f: "Irmã", categoria: "irmao" },
    { m: "Filho", f: "Filha", categoria: "filho" },
    { m: "Cônjuge da Filha", f: "Cônjuge do Filho", categoria: "conjuge_filho" },
    { m: "Cônjuge da Neta", f: "Cônjuge do Neto", categoria: "conjuge_neto" },
    { m: "Cônjuge da Sobrinha", f: "Cônjuge do Sobrinho", categoria: "conjuge_sobrinho" },
    { m: "Cônjuge da Sobrinha-Neta", f: "Cônjuge do Sobrinho-Neto", categoria: "conjuge_sobrinho_neto" },
    { m: "Cônjuge da Prima Paterna", f: "Cônjuge do Primo Paterno", categoria: "conjuge_primo_pat" },
    { m: "Cônjuge da Prima Materna", f: "Cônjuge do Primo Materno", categoria: "conjuge_primo_mat" },
    { m: "Cônjuge do Avô Paterno", f: "Cônjuge da Avó Paterna", categoria: "conjuge_avo_pat" },
    { m: "Cônjuge do Avô Materno", f: "Cônjuge da Avó Materna", categoria: "conjuge_avo_mat" },
    { m: "Neto", f: "Neta", categoria: "neto" },
    { m: "Bisneto", f: "Bisneta", categoria: "bisneto" },
    { m: "Cônjuge da Bisneta", f: "Cônjuge do Bisneto", categoria: "conjuge_bisneto" },
    { m: "Sobrinho", f: "Sobrinha", categoria: "sobrinho" },
    { m: "Sobrinho-Neto", f: "Sobrinha-Neta", categoria: "sobrinho_neto" },
    { m: "Pai", f: "Mãe", categoria: "parental" },
    { m: "Tio Paterno", f: "Tia Paterna", categoria: "tio_pat" },
    { m: "Tio Materno", f: "Tia Materna", categoria: "tio_mat" },
    { m: "Meio-Tio (filho do avô paterno)", f: "Meia-Tia (filha do avô paterno)", categoria: "meio_tio_avo_pat" },
    { m: "Meio-Tio (filho da avó paterna)", f: "Meia-Tia (filha da avó paterna)", categoria: "meio_tio_avoa_pat" },
    { m: "Meio-Tio (filho do avô materno)", f: "Meia-Tia (filha do avô materno)", categoria: "meio_tio_avo_mat" },
    { m: "Meio-Tio (filho da avó materna)", f: "Meia-Tia (filha da avó materna)", categoria: "meio_tio_avoa_mat" },
    { m: "Primo Paterno", f: "Prima Paterna", categoria: "primo_pat" },
    { m: "Primo Materno", f: "Prima Materna", categoria: "primo_mat" },
    { m: "Meio-Irmão Paterno", f: "Meia-Irmã Paterna", categoria: "meio_pat" },
    { m: "Meio-Irmão Materno", f: "Meia-Irmã Materna", categoria: "meio_mat" },
    { m: "Meio-Sobrinho Paterno", f: "Meia-Sobrinha Paterna", categoria: "meio_sobrinho_pat" },
    { m: "Meio-Sobrinho Materno", f: "Meia-Sobrinha Materna", categoria: "meio_sobrinho_mat" },
    { m: "Avô Paterno", f: "Avó Paterna", categoria: "avo_pat" },
    { m: "Avô Materno", f: "Avó Materna", categoria: "avo_mat" },
    { m: "Tio-Avô Paterno", f: "Tia-Avó Paterna", categoria: "tio_avo_pat" },
    { m: "Tio-Avô Materno", f: "Tia-Avó Materna", categoria: "tio_avo_mat" },
    { m: "Filho de Tio-Avô Mat. (Primo da Mãe)", f: "Filha de Tio-Avô Mat. (Prima da Mãe)", categoria: "primo_mae_mat" },
    { m: "Bisavô (pai do avô paterno)", f: "Bisavó (mãe do avô paterno)", categoria: "bisavo_pp" },
    { m: "Bisavô (pai da avó paterna)", f: "Bisavó (mãe da avó paterna)", categoria: "bisavo_pm" },
    { m: "Bisavô (pai do avô materno)", f: "Bisavó (mãe do avô materno)", categoria: "bisavo_mp" },
    { m: "Bisavô (pai da avó materna)", f: "Bisavó (mãe da avó materna)", categoria: "bisavo_mm" },
    // Compatibilidade reversa com termos legados
    { m: "Bisavô Paterno-Paterno", f: "Bisavó Paterno-Paterna", categoria: "bisavo_pp" },
    { m: "Bisavô Paterno-Materno", f: "Bisavó Paterno-Materna", categoria: "bisavo_pm" },
    { m: "Bisavô Materno-Paterno", f: "Bisavó Materno-Paterna", categoria: "bisavo_mp" },
    { m: "Bisavô Materno-Materno", f: "Bisavó Materno-Materna", categoria: "bisavo_mm" },
    { m: "Meio-Tio Paterno", f: "Meia-Tia Paterna", categoria: "meio_tio_avo_pat" },
    { m: "Meio-Tio Materno", f: "Meia-Tia Materna", categoria: "meio_tio_avo_mat" },
    { m: "Meio-Tio", f: "Meia-Tia", categoria: "meio_tio_avo_pat" },
    { m: "Meio-Sobrinho", f: "Meia-Sobrinha", categoria: "meio_sobrinho_pat" },
    { m: "Padrasto (Cônjuge da Mãe)", f: "Madrasta (Cônjuge do Pai)", categoria: "conjuge" },
    { m: "Padrasto", f: "Madrasta", categoria: "conjuge" }
];

/**
 * Função Algorítmica de Dedução de Parentesco pelo Código e Sexo
 * O código genealógico define estritamente a posição topológica na árvore;
 * o Sexo define a forma gramatical (ex: A2.1 com M = Sobrinho; A2.1 com F = Sobrinha).
 */
function deduzirParentescoPorCodigo(codA, codB, codC, sexo) {
    const a = (codA || "").toUpperCase().trim();
    const b = parseInt(codB, 10) || 0;
    const strC = String(codC !== null && codC !== undefined ? codC : "").trim();
    const hasDotInC = strC.includes(".");
    const cNum = hasDotInC ? 0 : (parseInt(strC, 10) || 0);
    const c = hasDotInC ? strC : cNum;
    const isFem = (sexo === "F");

    if (!a) return "";

    // 1. Probando
    if (a === "A1" && b === 0 && (strC === "" || strC === "0")) {
        return "Probando (Paciente)";
    }

    // 2. Cônjuges (Z1.A1, Z2.A1, Z1.B1, etc.)
    if (a.startsWith("Z")) {
        const valZ = validarCodigoCodA(a);
        if (valZ.valido && valZ.isConjuge) {
            const idxPrefix = valZ.indiceConjuge > 1 ? `${valZ.indiceConjuge}º ` : "";
            const idxPrefixFem = valZ.indiceConjuge > 1 ? `${valZ.indiceConjuge}ª ` : "";
            const bVal = b || (valZ.codB || 0);

            if (valZ.parceiro === "A1" || valZ.parceiro.startsWith("A1.")) {
                if (bVal === 0 && (strC === "" || strC === "0")) {
                    return `${idxPrefix}Cônjuge do Probando`;
                }
                if (bVal > 0 && (strC === "" || strC === "0")) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Filho` : `${idxPrefix}Cônjuge da Filha`;
                }
                if (bVal > 0 && hasDotInC) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Bisneto` : `${idxPrefix}Cônjuge da Bisneta`;
                }
                if (bVal > 0 && cNum > 0) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Neto` : `${idxPrefix}Cônjuge da Neta`;
                }
                if (bVal === 0 && (hasDotInC || cNum > 0)) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Bisneto` : `${idxPrefix}Cônjuge da Bisneta`;
                }
            }
            if (valZ.parceiro === "B1") {
                if (bVal === 0) {
                    return isFem ? `${idxPrefixFem}Madrasta (Cônjuge do Pai)` : `${idxPrefix}Cônjuge do Pai`;
                }
                return isFem ? `${idxPrefixFem}Cônjuge do Meio-Irmão Paterno` : `${idxPrefix}Cônjuge da Meia-Irmã Paterna`;
            }
            if (valZ.parceiro === "C1") {
                if (bVal === 0) {
                    return !isFem ? `${idxPrefix}Padrasto (Cônjuge da Mãe)` : `${idxPrefixFem}Cônjuge da Mãe`;
                }
                return isFem ? `${idxPrefixFem}Cônjuge do Meio-Irmão Materno` : `${idxPrefix}Cônjuge da Meia-Irmã Materna`;
            }
            if (valZ.parceiro.startsWith("B2") && bVal > 0) {
                return isFem ? `${idxPrefixFem}Cônjuge do Primo Paterno` : `${idxPrefix}Cônjuge da Prima Paterna`;
            }
            if (valZ.parceiro.startsWith("C2") && bVal > 0) {
                return isFem ? `${idxPrefixFem}Cônjuge do Primo Materno` : `${idxPrefix}Cônjuge da Prima Materna`;
            }
            if (valZ.parceiro.startsWith("A") && valZ.parceiro !== "A1") {
                if (bVal === 0) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Irmão` : `${idxPrefix}Cônjuge da Irmã`;
                }
                if (bVal > 0 && (strC === "" || strC === "0")) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Sobrinho` : `${idxPrefix}Cônjuge da Sobrinha`;
                }
                if (bVal > 0 && (hasDotInC || cNum > 0)) {
                    return isFem ? `${idxPrefixFem}Cônjuge do Sobrinho-Neto` : `${idxPrefix}Cônjuge da Sobrinha-Neta`;
                }
            }
            if (valZ.parceiro === "D1") {
                return isFem ? `${idxPrefixFem}Cônjuge do Avô Paterno` : `${idxPrefix}Cônjuge do Avô Paterno`;
            }
            if (valZ.parceiro === "E1") {
                return !isFem ? `${idxPrefix}Cônjuge da Avó Paterna` : `${idxPrefixFem}Cônjuge da Avó Paterna`;
            }
            if (valZ.parceiro === "F1") {
                return isFem ? `${idxPrefixFem}Cônjuge do Avô Materno` : `${idxPrefix}Cônjuge do Avô Materno`;
            }
            if (valZ.parceiro === "G1") {
                return !isFem ? `${idxPrefix}Cônjuge da Avó Materna` : `${idxPrefixFem}Cônjuge da Avó Materna`;
            }
            if (typeof TabelaParentes !== "undefined" && Array.isArray(TabelaParentes.parentes)) {
                const parceiroNode = TabelaParentes.parentes.find(p => p.codA === valZ.parceiro && (parseInt(p.codB, 10) || 0) === bVal);
                if (parceiroNode && parceiroNode.parentesco) {
                    const rotulo = parceiroNode.parentesco;
                    if (rotulo.startsWith("Irmão")) return `${idxPrefix}Cônjuge do Irmão (${valZ.parceiro})`;
                    if (rotulo.startsWith("Irmã")) return `${idxPrefix}Cônjuge da Irmã (${valZ.parceiro})`;
                    if (rotulo.startsWith("Tio")) return `${idxPrefix}Cônjuge do ${rotulo} (${valZ.parceiro})`;
                    if (rotulo.startsWith("Tia")) return `${idxPrefix}Cônjuge da ${rotulo} (${valZ.parceiro})`;
                    if (rotulo.startsWith("Filho")) return isFem ? `${idxPrefixFem}Cônjuge do Filho` : `${idxPrefix}Cônjuge da Filha`;
                    if (rotulo.startsWith("Filha")) return !isFem ? `${idxPrefix}Cônjuge da Filha` : `${idxPrefixFem}Cônjuge do Filho`;
                    return `${idxPrefix}Cônjuge de ${rotulo} (${valZ.parceiro})`;
                }
            }
            return `${idxPrefix}Cônjuge de ${valZ.parceiro}${bVal > 0 ? '.' + bVal : ''}`;
        }
        return "Cônjuge";
    }

    const letra = a.charAt(0);
    const num = parseInt(a.substring(1), 10) || 1;

    // 3. Ramo A: Probando, Irmãos, Filhos, Netos, Bisnetos, Sobrinhos, Sobrinhos-Netos
    if (letra === "A") {
        if (num === 1) {
            // Descendência direta do Probando
            if (b > 0 && (strC === "" || strC === "0")) return isFem ? "Filha" : "Filho";
            if (b > 0 && hasDotInC) return isFem ? "Bisneta" : "Bisneto";
            if (b > 0 && cNum > 0) return isFem ? "Neta" : "Neto";
            if (b === 0 && (hasDotInC || cNum > 0)) return isFem ? "Bisneta" : "Bisneto";
        } else {
            // Fratria de Irmãos do Probando (A2, A3, A4...)
            if (b === 0 && (strC === "" || strC === "0")) return isFem ? "Irmã" : "Irmão";
            if (b > 0 && (strC === "" || strC === "0")) return isFem ? "Sobrinha" : "Sobrinho";
            if (b > 0 && (hasDotInC || cNum > 0)) return isFem ? "Sobrinha-Neta" : "Sobrinho-Neto";
            if (b === 0 && (hasDotInC || cNum > 0)) return isFem ? "Sobrinha-Neta" : "Sobrinho-Neto";
        }
    }

    // 4. Ramo B: Pai, Tios Paternos, Primos Paternos, Meios-Irmãos, Meios-Sobrinhos
    if (letra === "B") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Pai";
            if (b > 0 && c === 0) return isFem ? "Meia-Irmã Paterna" : "Meio-Irmão Paterno";
            if (b > 0 && c > 0) return isFem ? "Meia-Sobrinha Paterna" : "Meio-Sobrinho Paterno";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia Paterna" : "Tio Paterno";
            return isFem ? "Prima Paterna" : "Primo Paterno";
        }
    }

    // 5. Ramo C: Mãe, Tias Maternas, Primos Maternos, Meios-Irmãos, Meios-Sobrinhos
    if (letra === "C") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Mãe";
            if (b > 0 && c === 0) return isFem ? "Meia-Irmã Materna" : "Meio-Irmão Materno";
            if (b > 0 && c > 0) return isFem ? "Meia-Sobrinha Materna" : "Meio-Sobrinho Materno";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia Materna" : "Tio Materno";
            return isFem ? "Prima Materna" : "Primo Materno";
        }
    }

    // 6. Ramo D: Avô Paterno, Meios-Tios (filhos do avô paterno), Tios-Avós Paternos
    if (letra === "D") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Avô Paterno";
            if (b > 0 && c === 0) return isFem ? "Meia-Tia (filha do avô paterno)" : "Meio-Tio (filho do avô paterno)";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia-Avó Paterna" : "Tio-Avô Paterno";
            return isFem ? "Prima Paterna" : "Primo Paterno";
        }
    }

    // 7. Ramo E: Avó Paterna, Meias-Tias (filhas da avó paterna), Tias-Avós Paternas
    if (letra === "E") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Avó Paterna";
            if (b > 0 && c === 0) return isFem ? "Meia-Tia (filha da avó paterna)" : "Meio-Tio (filho da avó paterna)";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia-Avó Paterna" : "Tio-Avô Paterno";
            return isFem ? "Prima Paterna" : "Primo Paterno";
        }
    }

    // 8. Ramo F: Avô Materno, Meios-Tios (filhos do avô materno), Tios-Avós Maternos
    if (letra === "F") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Avô Materno";
            if (b > 0 && c === 0) return isFem ? "Meia-Tia (filha do avô materno)" : "Meio-Tio (filho do avô materno)";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia-Avó Materna" : "Tio-Avô Materno";
            return isFem ? "Filha de Tio-Avô Mat. (Prima da Mãe)" : "Filho de Tio-Avô Mat. (Primo da Mãe)";
        }
    }

    // 9. Ramo G: Avó Materna, Meias-Tias (filhas da avó materna), Tias-Avós Maternas
    if (letra === "G") {
        if (num === 1) {
            if (b === 0 && c === 0) return "Avó Materna";
            if (b > 0 && c === 0) return isFem ? "Meia-Tia (filha da avó materna)" : "Meio-Tio (filho da avó materna)";
        } else {
            if (b === 0 && c === 0) return isFem ? "Tia-Avó Materna" : "Tio-Avô Materno";
            return isFem ? "Prima Materna" : "Primo Materno";
        }
    }

    // 10. Bisavós (Opção A: Formato Descritivo)
    if (letra === "H" && b === 0) return "Bisavô (pai do avô paterno)";
    if (letra === "I" && b === 0) return "Bisavó (mãe do avô paterno)";
    if (letra === "J" && b === 0) return "Bisavô (pai da avó paterna)";
    if (letra === "K" && b === 0) return "Bisavó (mãe da avó paterna)";
    if (letra === "L" && b === 0) return "Bisavô (pai do avô materno)";
    if (letra === "M" && b === 0) return "Bisavó (mãe do avô materno)";
    if (letra === "N" && b === 0) return "Bisavô (pai da avó materna)";
    if (letra === "O" && b === 0) return "Bisavó (mãe da avó materna)";

    return `Familiar (${a}.${b}.${c})`;
}

/**
 * Validação rigorosa do campo codA
 * Padrão aceito: ^Z?[A-O][1-9]\d*$
/**
 * Validação rigorosa e normalização do campo codA
 * Suporta consanguíneos (A1, B1, C2) e cônjuges múltiplos/canônicos (Z1.A1, Z2.A1, Z1.A2)
 * Também aceita e normaliza formatos legados/rápidos (ZA1, ZA2, Z.A1, Z2A1)
 */
function validarCodigoCodA(codA) {
    if (!codA || typeof codA !== 'string') {
        return { valido: false, mensagem: "Código obrigatório" };
    }
    const limpo = codA.toUpperCase().trim();
    // Regex suporta:
    // 1. Canônico pontuado: Z1.A1, Z2.A1, Z1.B2, Z.A1
    // 2. Rápido / legado sem ponto: ZA1, ZA2, Z1A1, Z2B1
    // 3. Consanguíneo: A1, A2, B1, C1, D2, etc.
    // 4. Consanguíneo ou cônjuge com sub-ramo em codA (ex: Z1.A1.1, A1.1.1, A1.1.1.1)
    const regex = /^(?:Z([1-9]\d*)?\.?)?([A-O])([1-9]\d*)(?:\.([1-9]\d*))?(?:\.([1-9]\d*(?:\.[1-9]\d*)?))?$/;
    const match = limpo.match(regex);
    if (!match) {
        return { 
            valido: false, 
            mensagem: "Código inválido. Formato esperado: Letra A-O (ex: A1, B1) ou Cônjuge Z[n].Letra+Num (ex: Z1.A1, Z1.A2, Z2.A1)" 
        };
    }

    const isConjuge = limpo.startsWith("Z");
    const indiceConjuge = isConjuge ? (parseInt(match[1], 10) || 1) : 0;
    const temIndiceExplicito = isConjuge && Boolean(match[1]);
    const ramo = match[2];
    const numero = parseInt(match[3], 10);
    const codBExtra = match[4] ? parseInt(match[4], 10) : null;
    const codCExtra = match[5] || null;
    const parceiroBase = `${ramo}${numero}`;
    let parceiro = parceiroBase;
    if (isConjuge) {
        if (codBExtra !== null && codCExtra !== null) {
            parceiro = `${parceiroBase}.${codBExtra}.${codCExtra}`;
        } else if (codBExtra !== null) {
            parceiro = `${parceiroBase}.${codBExtra}`;
        }
    }
    const codigoCanico = isConjuge ? `Z${indiceConjuge}.${parceiroBase}` : parceiroBase;

    return {
        valido: true,
        codigoLimpo: limpo,
        codigoCanico: codigoCanico,
        ramo: ramo,
        numero: numero,
        codB: codBExtra,
        codC: codCExtra,
        isConjuge: isConjuge,
        indiceConjuge: indiceConjuge,
        temIndiceExplicito: temIndiceExplicito,
        parceiro: parceiro
    };
}

/**
 * Flexão dinâmica e canônica de gênero do parentesco
 * Utiliza o mapa de pares PARES_GENERO_PARENTESCO para garantir consistência gramatical
 * total e perfeita correspondência com o select de parentescos.
 */
function flexionarGeneroParentesco(parentesco, novoSexo) {
    if (!parentesco) return parentesco;
    const par = PARES_GENERO_PARENTESCO.find(p => p.m === parentesco || p.f === parentesco);
    if (par) {
        if (novoSexo === "F") return par.f;
        if (novoSexo === "M") return par.m;
    }
    return parentesco;
}

// Casos Clínicos Emblemáticos para Demonstrações em Aula (Presets Didáticos)

// Garantia de exposição global em window para todos os módulos do ecossistema AGC
if (typeof window !== 'undefined') {
    window.LISTA_TUMORES_REDCAP_FEMININO = LISTA_TUMORES_REDCAP_FEMININO;
    window.LISTA_TUMORES_REDCAP_MASCULINO = LISTA_TUMORES_REDCAP_MASCULINO;
    window.LISTA_TUMORES_REDCAP_INDETERMINADO = LISTA_TUMORES_REDCAP_INDETERMINADO;
    window.obterListaTumoresPorSexo = obterListaTumoresPorSexo;
    window.resolverDiagnosticoRedcap = resolverDiagnosticoRedcap;
    window.normalizarParentesRedcap = normalizarParentesRedcap;
    window.LISTA_TUMORES_CLINICOS = LISTA_TUMORES_CLINICOS;
    window.normalizarNomeTumor = normalizarNomeTumor;
    window.PALETA_CORES_TUMORES = PALETA_CORES_TUMORES;
    window.DICIONARIO_PARENTESCOS = DICIONARIO_PARENTESCOS;
    window.PARES_GENERO_PARENTESCO = PARES_GENERO_PARENTESCO;
    window.deduzirParentescoPorCodigo = deduzirParentescoPorCodigo;
    window.validarCodigoCodA = validarCodigoCodA;
    window.flexionarGeneroParentesco = flexionarGeneroParentesco;
}
