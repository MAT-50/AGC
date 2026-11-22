/**
 * Presets Didáticos e Dicionário Clínico
 * FMRP-USP - Ambulatório de Aconselhamento Genético do Câncer (AGC)
 */

// ============================================================================
// DICIONÁRIO DE DIAGNÓSTICOS E TUMORES (PADRÃO REDCAP ONCOGENÉTICA)
// ============================================================================

// Lista oficial REDCap para pessoas do sexo Feminino
const LISTA_TUMORES_REDCAP_FEMININO = [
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

// Lista oficial REDCap para pessoas do sexo Masculino (substitui Câncer de Endométrio por Câncer de Próstata)
const LISTA_TUMORES_REDCAP_MASCULINO = LISTA_TUMORES_REDCAP_FEMININO.map(item => {
    if (item.code === "0" || item.label === "Câncer de Endométrio") {
        return { code: "0", label: "Câncer de Próstata", en: "Prostate cancer" };
    }
    return { ...item };
});

/**
 * Retorna a lista oficial de diagnósticos REDCap de acordo com o sexo da pessoa.
 * Se sexo for "M", retorna a lista masculina (com Próstata no lugar de Endométrio).
 * Caso contrário, retorna a lista feminina.
 */
function obterListaTumoresPorSexo(sexo) {
    return (sexo === "M") ? LISTA_TUMORES_REDCAP_MASCULINO : LISTA_TUMORES_REDCAP_FEMININO;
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
const CASOS_DIDATICOS = {
    hboc: {
        nome: "Caso 1 • Síndrome HBOC Clássica (BRCA1/2)",
        descricao: "Probando com Câncer de Mama jovem, mãe com Câncer de Mama bilateral e tia com Câncer de Ovário.",
        parentes: [
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "F", idade: 42, anoNasc: 1984, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Mama", idade: 40 }], exameGenetico: { status: "positivo", gene: "BRCA1", variante: "c.68_69delAG" } },
            { codA: "Z1.A1", codB: 0, codC: 0, parentesco: "Cônjuge do Probando", sexo: "M", idade: 44, anoNasc: 1982, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "A1", codB: 1, codC: 0, parentesco: "Filha", sexo: "F", idade: 16, anoNasc: 2010, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "A1", codB: 2, codC: 0, parentesco: "Filho", sexo: "M", idade: 12, anoNasc: 2014, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "A2", codB: 0, codC: 0, parentesco: "Irmã", sexo: "F", idade: 38, anoNasc: 1988, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "negativo", gene: "BRCA1", variante: "c.68_69delAG" } },
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", idade: 70, anoNasc: 1956, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", idade: 52, anoNasc: 1958, estadoVital: "Falecido", idadeMorte: 52, diags: [{ tumor: "Câncer de Mama", idade: 45 }, { tumor: "Câncer de Mama", idade: 48 }], exameGenetico: { status: "positivo", gene: "BRCA1", variante: "c.68_69delAG" } },
            { codA: "C2", codB: 0, codC: 0, parentesco: "Tia Materna 1", sexo: "F", idade: 60, anoNasc: 1966, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Ovário", idade: 54 }], exameGenetico: { status: "positivo", gene: "BRCA1", variante: "c.68_69delAG" } },
            { codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M", idade: 78, anoNasc: 1932, estadoVital: "Falecido", idadeMorte: 78, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "G1", codB: 0, codC: 0, parentesco: "Avó Materna", sexo: "F", idade: 72, anoNasc: 1935, estadoVital: "Falecido", idadeMorte: 72, diags: [{ tumor: "Câncer de Mama", idade: 65 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } }
        ]
    },
    lynch: {
        nome: "Caso 2 • Síndrome de Lynch (Critérios de Amsterdam)",
        descricao: "Três familiares em 2 gerações consecutivas com Câncer de Cólon e Câncer de Endométrio (um deles com < 50 anos).",
        parentes: [
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "M", idade: 44, anoNasc: 1982, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Cólon", idade: 41 }], exameGenetico: { status: "positivo", gene: "MSH2", variante: "" } },
            { codA: "A2", codB: 0, codC: 0, parentesco: "Irmão", sexo: "M", idade: 40, anoNasc: 1986, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", idade: 48, anoNasc: 1954, estadoVital: "Falecido", idadeMorte: 48, diags: [{ tumor: "Câncer de Cólon", idade: 45 }], exameGenetico: { status: "positivo", gene: "MSH2", variante: "" } },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", idade: 68, anoNasc: 1958, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "B2", codB: 0, codC: 0, parentesco: "Tio Paterno 1", sexo: "M", idade: 58, anoNasc: 1968, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Cólon", idade: 50 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "B3", codB: 0, codC: 0, parentesco: "Tia Paterna 1", sexo: "F", idade: 55, anoNasc: 1971, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Endométrio", idade: 46 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "B2", codB: 1, codC: 0, parentesco: "Primo Paterno 1", sexo: "M", idade: 28, anoNasc: 1998, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "D1", codB: 0, codC: 0, parentesco: "Avô Paterno", sexo: "M", idade: 66, anoNasc: 1928, estadoVital: "Falecido", idadeMorte: 66, diags: [{ tumor: "Câncer de Cólon", idade: 60 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } }
        ]
    },
    lfs: {
        nome: "Caso 3 • Síndrome de Li-Fraumeni (Chompret)",
        descricao: "Probando com sarcoma e múltiplos tumores primários em idade jovem.",
        parentes: [
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "F", idade: 24, anoNasc: 2002, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Osteossarcoma", idade: 18 }, { tumor: "Câncer de Mama", idade: 23 }], exameGenetico: { status: "positivo", gene: "TP53", variante: "p.Arg337His" } },
            { codA: "A2", codB: 0, codC: 0, parentesco: "Irmão", sexo: "M", idade: 20, anoNasc: 2006, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", idade: 52, anoNasc: 1974, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", idade: 36, anoNasc: 1970, estadoVital: "Falecido", idadeMorte: 36, diags: [{ tumor: "Câncer de Mama", idade: 31 }, { tumor: "Tumor de SNC (Sistema Nervoso Central)", idade: 35 }], exameGenetico: { status: "positivo", gene: "TP53", variante: "p.Arg337His" } },
            { codA: "C2", codB: 0, codC: 0, parentesco: "Tia Materna 1", sexo: "F", idade: 20, anoNasc: 1978, estadoVital: "Falecido", idadeMorte: 20, diags: [{ tumor: "Sarcoma de Partes Moles", idade: 19 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } },
            { codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M", idade: 45, anoNasc: 1945, estadoVital: "Falecido", idadeMorte: 45, diags: [{ tumor: "Carcinoma Adrenocortical", idade: 42 }], exameGenetico: { status: "nao_realizado", gene: "", variante: "" } }
        ]
    },
    avalia_tio_avo: {
        nome: "Caso 4 • Ramo Estendido (Tio-Avô e Primo da Mãe)",
        descricao: "Demonstração do exemplo clínico de codificação estendida com F2 e F2.1.",
        parentes: [
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "F", idade: 35, anoNasc: 1991, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }] },
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", idade: 64, anoNasc: 1962, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }] },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", idade: 62, anoNasc: 1964, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }] },
            { codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M", idade: 75, anoNasc: 1935, estadoVital: "Falecido", idadeMorte: 75, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }] },
            { codA: "F2", codB: 0, codC: 0, parentesco: "Tia-Avó Materna", sexo: "F", idade: 68, anoNasc: 1938, estadoVital: "Falecido", idadeMorte: 68, diags: [{ tumor: "Câncer de Cólon", idade: 60 }] },
            { codA: "F2", codB: 1, codC: 0, parentesco: "Filho de Tio-Avô Mat. (Primo da Mãe)", sexo: "M", idade: 50, anoNasc: 1976, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Câncer de Próstata", idade: 48 }] }
        ]
    },
    complexo_reconstituido: {
        nome: "Caso 5 • Família Reconstituída (Stress Test Fixo)",
        descricao: "Estrutura abrangente de 4 gerações com múltiplos casamentos: Bisavós, Avós paternos/maternos, Tio-Avô, Pais, Madrasta com 3 Meios-Irmãos, Padrasto com 2 Meios-Irmãos, Tios com Cônjuges e Primos, Probando com Cônjuge e Filhos, Irmãos com Sobrinhos e Neto.",
        parentes: [
            // Geração I: Bisavós (Linha 1)
            { codA: "H1", codB: 0, codC: 0, parentesco: "Bisavô Paterno", sexo: "M", idade: 92, anoNasc: 1908, estadoVital: "Falecido", idadeMorte: 82, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "I1", codB: 0, codC: 0, parentesco: "Bisavó Paterna", sexo: "F", idade: 90, anoNasc: 1910, estadoVital: "Falecido", idadeMorte: 75, diags: [{ tumor: "Câncer Gástrico", idade: 70 }] },

            // Geração II: Avós e Tios-Avós (Linha 3)
            { codA: "D1", codB: 0, codC: 0, parentesco: "Avô Paterno", sexo: "M", idade: 72, anoNasc: 1932, estadoVital: "Falecido", idadeMorte: 68, diags: [{ tumor: "Câncer de Cólon", idade: 62 }] },
            { codA: "E1", codB: 0, codC: 0, parentesco: "Avó Paterna", sexo: "F", idade: 70, anoNasc: 1934, estadoVital: "Falecido", idadeMorte: 70, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M", idade: 75, anoNasc: 1935, estadoVital: "Falecido", idadeMorte: 75, diags: [{ tumor: "Câncer de Próstata", idade: 70 }] },
            { codA: "G1", codB: 0, codC: 0, parentesco: "Avó Materna", sexo: "F", idade: 73, anoNasc: 1937, estadoVital: "Falecido", idadeMorte: 58, diags: [{ tumor: "Câncer de Mama", idade: 52 }] },
            { codA: "F2", codB: 0, codC: 0, parentesco: "Tia-Avó Materna", sexo: "F", idade: 68, anoNasc: 1940, estadoVital: "Falecido", idadeMorte: 65, diags: [{ tumor: "Câncer de Ovário", idade: 60 }] },
            { codA: "F2", codB: 1, codC: 0, parentesco: "Filho de Tio-Avô Mat. (Primo da Mãe)", sexo: "M", idade: 54, anoNasc: 1972, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },

            // Geração III: Pais, Madrasta, Padrasto, Tios Paternos e Maternos (Linha 5)
            { codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M", idade: 56, anoNasc: 1958, estadoVital: "Falecido", idadeMorte: 54, diags: [{ tumor: "Câncer de Cólon", idade: 49 }] },
            { codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F", idade: 66, anoNasc: 1960, estadoVital: "Vivo", diags: [{ tumor: "Câncer de Mama", idade: 58 }] },
            { codA: "Z1.B1", codB: 0, codC: 0, isConjuge: true, parceiro: "B1", parentesco: "Madrasta", sexo: "F", idade: 60, anoNasc: 1966, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "Z1.C1", codB: 0, codC: 0, isConjuge: true, parceiro: "C1", parentesco: "Padrasto", sexo: "M", idade: 68, anoNasc: 1958, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B2", codB: 0, codC: 0, parentesco: "Tio Paterno 1", sexo: "M", idade: 62, anoNasc: 1964, estadoVital: "Vivo", diags: [{ tumor: "Câncer de Cólon", idade: 55 }] },
            { codA: "Z1.B2", codB: 0, codC: 0, isConjuge: true, parceiro: "B2", parentesco: "Cônjuge do Tio Paterno 1", sexo: "F", idade: 60, anoNasc: 1966, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "C2", codB: 0, codC: 0, parentesco: "Tia Materna 1", sexo: "F", idade: 58, anoNasc: 1968, estadoVital: "Vivo", diags: [{ tumor: "Câncer de Endométrio", idade: 50 }] },
            { codA: "Z1.C2", codB: 0, codC: 0, isConjuge: true, parceiro: "C2", parentesco: "Cônjuge da Tia Materna 1", sexo: "M", idade: 60, anoNasc: 1966, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },

            // Geração IV: Probando, Irmãos, Meios-Irmãos, Primos (Linha 9)
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "F", idade: 42, anoNasc: 1984, estadoVital: "Vivo", diags: [{ tumor: "Câncer de Mama", idade: 38 }, { tumor: "Câncer de Ovário", idade: 41 }] },
            { codA: "Z1.A1", codB: 0, codC: 0, isConjuge: true, parceiro: "A1", parentesco: "Cônjuge do Probando", sexo: "M", idade: 44, anoNasc: 1982, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "A2", codB: 0, codC: 0, parentesco: "Irmão", sexo: "M", idade: 39, anoNasc: 1987, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "Z1.A2", codB: 0, codC: 0, isConjuge: true, parceiro: "A2", parentesco: "Esposa do Irmão", sexo: "F", idade: 37, anoNasc: 1989, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B1", codB: 1, codC: 0, parentesco: "Meio-Irmão Paterno", sexo: "M", idade: 32, anoNasc: 1994, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B1", codB: 2, codC: 0, parentesco: "Meio-Irmão Paterno", sexo: "F", idade: 30, anoNasc: 1996, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B1", codB: 3, codC: 0, parentesco: "Meio-Irmão Paterno", sexo: "M", idade: 28, anoNasc: 1998, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "C1", codB: 1, codC: 0, parentesco: "Meio-Irmão Materno", sexo: "F", idade: 26, anoNasc: 2000, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "C1", codB: 2, codC: 0, parentesco: "Meio-Irmão Materno", sexo: "M", idade: 24, anoNasc: 2002, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B2", codB: 1, codC: 0, parentesco: "Primo Paterno 1", sexo: "M", idade: 33, anoNasc: 1993, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "B2", codB: 2, codC: 0, parentesco: "Primo Paterno 2", sexo: "F", idade: 31, anoNasc: 1995, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "C2", codB: 1, codC: 0, parentesco: "Primo Materno 1", sexo: "F", idade: 29, anoNasc: 1997, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },

            // Geração V: Filhos e Sobrinhos (Linha 11)
            { codA: "A1", codB: 1, codC: 0, parentesco: "Filho", sexo: "M", idade: 20, anoNasc: 2006, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "Z1.A1", codB: 1, codC: 0, isConjuge: true, parceiro: "A1.1", parentesco: "Cônjuge do Filho", sexo: "F", idade: 20, anoNasc: 2006, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "A1", codB: 2, codC: 0, parentesco: "Filha", sexo: "F", idade: 15, anoNasc: 2011, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "A2", codB: 1, codC: 0, parentesco: "Sobrinho", sexo: "M", idade: 12, anoNasc: 2014, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },
            { codA: "A2", codB: 2, codC: 0, parentesco: "Sobrinha", sexo: "F", idade: 9, anoNasc: 2017, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] },

            // Geração VI: Netos do Probando (Linha 13)
            { codA: "A1", codB: 1, codC: 1, parentesco: "Neto", sexo: "M", idade: 1, anoNasc: 2025, estadoVital: "Vivo", diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true }] }
        ]
    },
    branco: {
        nome: "Caso 6 • Tabela Limpa (Apenas Probando)",
        descricao: "Inicia com uma folha em branco contendo apenas o indivíduo probando.",
        parentes: [
            { codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)", sexo: "F", idade: 40, anoNasc: 1986, estadoVital: "Vivo", idadeMorte: null, diags: [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }] }
        ]
    }
};

// ============================================================================
// GERADOR DINÂMICO DE CASOS COMPLEXOS (STRESS TEST ALEATÓRIO)
// ============================================================================
const GeradorCasosAleatorios = {
    nomesTumoresFemininos: [
        "Câncer de Mama", "Câncer de Ovário", "Câncer de Endométrio", 
        "Câncer de Cólon", "Câncer Gástrico", "Câncer de Pâncreas", 
        "Melanoma", "Câncer de Rim", "Tumor de SNC (Sistema Nervoso Central)", 
        "Osteossarcoma", "Sarcoma de Partes Moles"
    ],
    nomesTumoresMasculinos: [
        "Câncer de Próstata", "Câncer de Cólon", "Câncer Gástrico", 
        "Câncer de Pâncreas", "Melanoma", "Câncer de Rim", 
        "Câncer de Mama", "Tumor de SNC (Sistema Nervoso Central)", 
        "Osteossarcoma", "Sarcoma de Partes Moles"
    ],

    sortearElemento: function(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    },

    sortearInteiro: function(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    gerarDiagnosticosAleatorios: function(sexo, idadeAtualOuMorte, forcarAfetado = false) {
        // ~45% de chance de ser afetado (ou forçado)
        const chanceAfetado = forcarAfetado || (Math.random() < 0.45);
        if (!chanceAfetado) {
            return [{ tumor: "Sem histórico", code: "SEM_HIST", isStatus: true, idade: null }];
        }

        const pool = (sexo === "M") ? this.nomesTumoresMasculinos : this.nomesTumoresFemininos;
        // 70% chance de 1 tumor, 24% chance de 2 tumores, 6% chance de 3 tumores (para fatiamento)
        const rMulti = Math.random();
        const numTumores = rMulti < 0.70 ? 1 : (rMulti < 0.94 ? 2 : 3);
        const tumoresUsados = [];
        const diags = [];

        for (let i = 0; i < numTumores; i++) {
            let tumor = this.sortearElemento(pool);
            if (tumoresUsados.includes(tumor) && pool.length > 2) {
                const restante = pool.filter(t => !tumoresUsados.includes(t));
                if (restante.length > 0) tumor = this.sortearElemento(restante);
            }
            tumoresUsados.push(tumor);

            const idadeMax = Math.max(18, (idadeAtualOuMorte || 50) - 2);
            const idadeMin = Math.max(16, idadeMax - 25);
            const idadeDiag = this.sortearInteiro(idadeMin, idadeMax);
            diags.push({ tumor: tumor, idade: idadeDiag });
        }

        return diags;
    },

    gerarCasoExtremo: function() {
        const anoAtual = new Date().getFullYear();
        const parentes = [];

        // Idades base coerentes biologicamente
        const idadeProbando = this.sortearInteiro(35, 48);
        const anoNascProbando = anoAtual - idadeProbando;
        const idadePai = idadeProbando + this.sortearInteiro(22, 28);
        const anoNascPai = anoAtual - idadePai;
        const idadeAvo = idadePai + this.sortearInteiro(22, 28);
        const anoNascAvo = anoAtual - idadeAvo;
        const idadeBisavo = idadeAvo + this.sortearInteiro(20, 25);
        const anoNascBisavo = anoAtual - idadeBisavo;

        const sexoProbando = Math.random() < 0.5 ? "F" : "M";
        const sexoConjugeProbando = (sexoProbando === "F") ? "M" : "F";

        // Helper para criar parente com integridade de dados
        const criarParente = (codA, codB, codC, parentesco, sexo, anoNasc, opts = {}) => {
            const isFalecido = opts.forcarFalecido !== undefined 
                ? opts.forcarFalecido 
                : (anoAtual - anoNasc > 70 ? Math.random() < 0.75 : Math.random() < 0.25);
            
            const idadeCalculada = anoAtual - anoNasc;
            let idadeMorte = null;
            let idadeFinal = idadeCalculada;

            if (isFalecido) {
                idadeMorte = Math.min(idadeCalculada, this.sortearInteiro(Math.max(30, idadeCalculada - 30), idadeCalculada - 2));
                idadeFinal = idadeMorte;
            }

            const diags = opts.diags || this.gerarDiagnosticosAleatorios(sexo, idadeFinal, opts.forcarAfetado);

            const item = {
                codA: codA,
                codB: codB || 0,
                codC: codC || 0,
                parentesco: parentesco,
                sexo: sexo,
                idade: isFalecido ? null : idadeFinal,
                anoNasc: anoNasc,
                estadoVital: isFalecido ? "Falecido" : "Vivo",
                idadeMorte: idadeMorte,
                diags: diags,
                exameGenetico: opts.exameGenetico || { status: "nao_realizado", gene: "", variante: "" }
            };

            if (opts.isConjuge) {
                item.isConjuge = true;
                item.parceiro = opts.parceiro;
            }

            return item;
        };

        // --- 1. GERAÇÃO I: BISAVÓS (Linha 1) ---
        parentes.push(criarParente("H1", 0, 0, "Bisavô Paterno", "M", anoNascBisavo, { forcarFalecido: true }));
        parentes.push(criarParente("I1", 0, 0, "Bisavó Paterna", "F", anoNascBisavo + 2, { forcarFalecido: true, forcarAfetado: true }));

        // --- 2. GERAÇÃO II: AVÓS E TIOS-AVÓS (Linha 3) ---
        parentes.push(criarParente("D1", 0, 0, "Avô Paterno", "M", anoNascAvo, { forcarFalecido: true, forcarAfetado: true }));
        parentes.push(criarParente("E1", 0, 0, "Avó Paterna", "F", anoNascAvo + 2, { forcarFalecido: Math.random() < 0.8 }));
        parentes.push(criarParente("F1", 0, 0, "Avô Materno", "M", anoNascAvo - 1, { forcarFalecido: true }));
        parentes.push(criarParente("G1", 0, 0, "Avó Materna", "F", anoNascAvo + 1, { forcarFalecido: true, forcarAfetado: true }));
        
        // Tia-Avó Materna e Primo da Mãe
        parentes.push(criarParente("F2", 0, 0, "Tia-Avó Materna", "F", anoNascAvo + 4, { forcarFalecido: true }));
        parentes.push(criarParente("F2", 1, 0, "Filho de Tio-Avô Mat. (Primo da Mãe)", "M", anoNascPai + 3));

        // --- 3. GERAÇÃO III: PAIS, MADRASTA, PADRASTO, TIOS E CÔNJUGES (Linha 5) ---
        parentes.push(criarParente("B1", 0, 0, "Pai", "M", anoNascPai, { forcarAfetado: true }));
        parentes.push(criarParente("C1", 0, 0, "Mãe", "F", anoNascPai + 2, { forcarAfetado: true }));
        
        // Madrasta (Cônjuge de B1)
        parentes.push(criarParente("Z1.B1", 0, 0, "Madrasta", "F", anoNascPai + 4, { isConjuge: true, parceiro: "B1" }));
        
        // Padrasto (Cônjuge de C1)
        parentes.push(criarParente("Z1.C1", 0, 0, "Padrasto", "M", anoNascPai - 2, { isConjuge: true, parceiro: "C1" }));

        // Tio Paterno 1 e Esposa
        parentes.push(criarParente("B2", 0, 0, "Tio Paterno 1", "M", anoNascPai + 3, { forcarAfetado: true }));
        parentes.push(criarParente("Z1.B2", 0, 0, "Cônjuge do Tio Paterno 1", "F", anoNascPai + 5, { isConjuge: true, parceiro: "B2" }));

        // Tia Materna 1 e Esposo
        parentes.push(criarParente("C2", 0, 0, "Tia Materna 1", "F", anoNascPai + 5, { forcarAfetado: true }));
        parentes.push(criarParente("Z1.C2", 0, 0, "Cônjuge da Tia Materna 1", "M", anoNascPai + 3, { isConjuge: true, parceiro: "C2" }));

        // --- 4. GERAÇÃO IV: PROBANDO, CÔNJUGE, IRMÃOS, MEIOS-IRMÃOS, PRIMOS (Linha 9) ---
        parentes.push(criarParente("A1", 0, 0, "Probando (Paciente)", sexoProbando, anoNascProbando, { forcarAfetado: true }));
        parentes.push(criarParente("Z1.A1", 0, 0, "Cônjuge do Probando", sexoConjugeProbando, anoNascProbando - 2, { isConjuge: true, parceiro: "A1" }));

        // Irmão biológico e Esposa
        parentes.push(criarParente("A2", 0, 0, "Irmão", "M", anoNascProbando + 3));
        parentes.push(criarParente("Z1.A2", 0, 0, "Esposa do Irmão", "F", anoNascProbando + 4, { isConjuge: true, parceiro: "A2" }));

        // Irmã biológica
        parentes.push(criarParente("A3", 0, 0, "Irmã", "F", anoNascProbando + 5));

        // 3 a 5 Meios-Irmãos Paternos (Madrasta + Pai)
        const qtdMeiosPat = this.sortearInteiro(3, 5);
        for (let i = 1; i <= qtdMeiosPat; i++) {
            const sexMP = (i % 2 === 1) ? "M" : "F";
            parentes.push(criarParente("B1", i, 0, `Meio-Irmão Paterno ${i}`, sexMP, anoNascProbando + 7 + i));
        }

        // 2 a 4 Meios-Irmãos Maternos (Padrasto + Mãe)
        const qtdMeiosMat = this.sortearInteiro(2, 4);
        for (let i = 1; i <= qtdMeiosMat; i++) {
            const sexMM = (i % 2 === 1) ? "F" : "M";
            parentes.push(criarParente("C1", i, 0, `Meio-Irmão Materno ${i}`, sexMM, anoNascProbando + 8 + i));
        }

        // Primos Paternos (Filhos de B2)
        parentes.push(criarParente("B2", 1, 0, "Primo Paterno 1", "M", anoNascProbando + 4));
        parentes.push(criarParente("B2", 2, 0, "Prima Paterna 2", "F", anoNascProbando + 6));

        // Primos Maternos (Filhos de C2)
        parentes.push(criarParente("C2", 1, 0, "Primo Materno 1", "M", anoNascProbando + 5));

        // --- 5. GERAÇÃO V: FILHOS E SOBRINHOS (Linha 11) ---
        const anoNascFilho1 = anoNascProbando + this.sortearInteiro(22, 26);
        parentes.push(criarParente("A1", 1, 0, "Filho", "M", anoNascFilho1));
        parentes.push(criarParente("Z1.A1", 1, 0, "Cônjuge do Filho", "F", anoNascFilho1, { isConjuge: true, parceiro: "A1.1" }));

        parentes.push(criarParente("A1", 2, 0, "Filha", "F", anoNascFilho1 + 4));

        // Sobrinhos (Filhos do Irmão A2)
        const anoNascSob1 = (anoNascProbando + 3) + this.sortearInteiro(24, 28);
        parentes.push(criarParente("A2", 1, 0, "Sobrinho", "M", anoNascSob1));
        parentes.push(criarParente("A2", 2, 0, "Sobrinha", "F", anoNascSob1 + 3));

        // --- 6. GERAÇÃO VI: NETOS DO PROBANDO (Linha 13) ---
        const anoNascNeto = anoNascFilho1 + this.sortearInteiro(20, 24);
        parentes.push(criarParente("A1", 1, 1, "Neto", "M", anoNascNeto));

        const totalAfetados = parentes.filter(p => p.diags && p.diags.some(d => !d.isStatus)).length;

        return {
            nome: "Caso Aleatório • Stress Test Máximo",
            descricao: `Árvore de Estresse Máximo gerada dinamicamente: ${parentes.length} indivíduos em 4 gerações ativas (Bisavós a Netos), múltiplos casamentos (Madrasta e Padrasto), ${totalAfetados} afetados com fatiamento clínico e status vitais variados.`,
            parentes: parentes
        };
    }
};

window.GeradorCasosAleatorios = GeradorCasosAleatorios;
window.CASOS_DIDATICOS = CASOS_DIDATICOS;
