/**
 * AGC Analytics — Construtor de Heredogramas (Versão Estática GitHub Pages)
 * Compilado em: 2026-12-06 15:14:14
 */
window.AGC_BUILD_TARGET = 'github_pages';

/**
 * Módulo de Assistente de Inteligência Artificial para Prontuários Clínicos (Versão 4)
 * Ambulatório de Aconselhamento Genético do Câncer (AGC) — FMRP-USP
 * 
 * Atualizações da Versão 4:
 * - Calibrado com os 7 Casos Clínicos Reais do ambulatório (317 a 323)
 * - Regras de ouro para remanejamento de meios-irmãos (filhos de união secundária B1/C1)
 * - Suporte a desdobramento de intervalos de fratria (B3-B5, C4-C6)
 * - Suporte a neoplasias com sítio primário específico / texto livre
 * - Detecção e resolução interativa de conflitos de código vs linhagem (ex: B2 com "Tia Materna")
 * - 7 Casos reais integrados na interface como chips de 1 clique
 */

// ============================================================================
// 1. PROMPT MESTRE OFICIAL (VERSÃO 6 - PRESENÇA MANDATÓRIA DE PAIS E AVÓS)
// ============================================================================
const PROMPT_MESTRE_OFICIAL_V6 = `Você é um assistente de Inteligência Artificial especializado em Oncogenética Clínica e genealogia médica, padrão Ambulatório de Aconselhamento Genético do Câncer (AGC - FMRP-USP).
Ano atual de referência para cálculo de idades e anos de nascimento: {{ANO_ATUAL}}.

Sua tarefa é analisar o texto de uma anamnese / história familiar oncológica e extrair a árvore genealógica completa no formato JSON estrito para renderização de heredograma clínico.

REGRAS DE CODIFICAÇÃO GENEALÓGICA (codA, codB, codC):
- Probando (Paciente índice): SEMPRE codA: "A1", codB: 0, codC: 0, parentesco: "Probando (Paciente)".
- Cônjuge do Probando: codA: "Z1.A1", codB: 0, codC: 0, parentesco: "Cônjuge do Probando".
- Filhos do Probando: codA: "A1", codB: 1, 2, 3... codC: 0 (parentesco: "Filho" ou "Filha").
- Irmãos Biológicos Plenos (mesmo pai e mesma mãe): codA: "A2", "A3", "A4"... codB: 0, codC: 0 (parentesco: "Irmão" ou "Irmã").
- Sobrinhos (filhos de irmãos plenos): codA do irmão progenitor (ex: "A2"), codB: 1, 2..., codC: 0 (parentesco: "Sobrinho" ou "Sobrinha").
- Pais: Pai é SEMPRE codA: "B1", codB: 0, codC: 0. Mãe é SEMPRE codA: "C1", codB: 0, codC: 0.
- Tios Paternos: codA: "B2", "B3"... codB: 0, codC: 0 (parentesco: "Tio Paterno" ou "Tia Paterna").
- Tios Maternos: codA: "C2", "C3"... codB: 0, codC: 0 (parentesco: "Tio Materno" ou "Tia Materna").
- Primos Paternos: codA do tio paterno (ex: "B2"), codB: 1, 2..., codC: 0.
- Primos Maternos: codA do tio materno (ex: "C2"), codB: 1, 2..., codC: 0.
- Avô Paterno: codA: "D1" | Avó Paterna: codA: "E1" (ambos codB: 0, codC: 0).
- Avô Materno: codA: "F1" | Avó Materna: codA: "G1" (ambos codB: 0, codC: 0).
- Tios-Avós e Tias-Avós (irmãos e irmãs dos avós):
  - Irmãos do Avô Paterno D1: codA: "D2", "D3"... codB: 0, codC: 0 (parentesco: "Tio-Avô Paterno" ou "Tia-Avó Paterna").
  - Irmãos da Avó Paterna E1: codA: "E2", "E3"... codB: 0, codC: 0 (parentesco: "Tio-Avô Paterno" ou "Tia-Avó Paterna").
  - Irmãos do Avô Materno F1: codA: "F2", "F3"... codB: 0, codC: 0 (parentesco: "Tio-Avô Materno" ou "Tia-Avó Materna").
  - Irmãos da Avó Materna G1: codA: "G2", "G3"... codB: 0, codC: 0 (parentesco: "Tia-Avó Materna" ou "Tio-Avô Materno").
  - ATENÇÃO: NUNCA chame G2, F2, E2 ou D2 de "Avó" ou "Avô". Apenas o número 1 (D1, E1, F1, G1) é avô/avó direto! Os números >= 2 são SEMPRE tios-avós.
- DISTINÇÃO RIGOROSA ENTRE IRMÃOS E TIOS:
  - Irmãos do PROBANDO: codA: "A2", "A3"... codB: 0, codC: 0 (filhos dos mesmos pais B1 e C1).
  - Tios Maternos (irmãos da mãe): codA: "C2", "C3"... codB: 0, codC: 0. NUNCA use codA "A" para tios!
  - Tios Paternos (irmãos do pai): codA: "B2", "B3"... codB: 0, codC: 0. NUNCA use codA "A" para tios!

REGRA MANDATÓRIA E INCONDICIONAL: PRESENÇA OBRIGATÓRIA DE PAIS E DOS 4 AVÓS (GERAÇÕES I E II)
- Toda e qualquer árvore genealógica DEVE SEMPRE conter OBRIGATORIAMENTE no array "parentes":
  1. Os Pais: Pai (codA: "B1", codB: 0, codC: 0, parentesco: "Pai", sexo: "M") e Mãe (codA: "C1", codB: 0, codC: 0, parentesco: "Mãe", sexo: "F").
  2. Os 4 Avós biológicos da Geração I:
     - Avô Paterno (codA: "D1", codB: 0, codC: 0, parentesco: "Avô Paterno", sexo: "M")
     - Avó Paterna (codA: "E1", codB: 0, codC: 0, parentesco: "Avó Paterna", sexo: "F")
     - Avô Materno (codA: "F1", codB: 0, codC: 0, parentesco: "Avô Materno", sexo: "M")
     - Avó Materna (codA: "G1", codB: 0, codC: 0, parentesco: "Avó Materna", sexo: "F")
- MESMO QUE O PRONTUÁRIO NÃO FAÇA NENHUMA MENÇÃO aos avós ou aos pais, ou não cite seus antecedentes, NUNCA os omita do array "parentes".
  Nesses casos, inclua-os obrigatoriamente preenchendo:
  - diags: [{ "tumor": "Histórico desconhecido", "idade": null }] (ou [{ "tumor": "Sem histórico", "idade": null }] se houver negativa explícita de câncer)
  - idade: null, anoNasc: null, idadeMorte: null
  - estadoVital: "Falecido" (padrão epidemiológico de convenção clínica para avós de probando adulto não mencionados) ou "Vivo" se inferido.
- A falta de menção a avós no prontuário NÃO autoriza excluí-los da árvore genealógica: todo indivíduo possui pais e 4 avós biológicos, e para o heredograma ser completo em 3 gerações, todos os 6 ancestrais primários devem constar no JSON.

REGRA DE OURO PARA MEIOS-IRMÃOS (HALF-SIBLINGS):
- ATENÇÃO: Médicos frequentemente rotulam meios-irmãos na sequência de A no prontuário (ex: "A6: Meia-irmã materna", "A8: Meia-irmã paterna"). NUNCA os coloque sob codA "A", pois isso os desenharia como irmãos plenos de ambos os pais!
- Meio-irmão / Meia-irmã Paterna (filho do Pai B1 com outra parceira/madrasta):
  DEVE ser codificado como filho do Pai: codA: "B1", codB: 1 (ou 2, 3...), codC: 0.
  parentesco: "Meio-Irmão Paterno" ou "Meia-Irmã Paterna".
- Meio-irmão / Meia-irmã Materna (filho da Mãe C1 com outro parceiro/padrasto):
  DEVE ser codificado como filho da Mãe: codA: "C1", codB: 1 (ou 2, 3...), codC: 0.
  parentesco: "Meio-Irmão Materno" ou "Meia-Irmã Materna".
  ATENÇÃO: NUNCA use codA: "A1" para meios-irmãos (A1.1.0 significa filho do probando, não meio-irmão!).

REGRA DE IDENTIFICAÇÃO DE SEXO ("M", "F", "I"):
- sexo deve ser estritamente: "M" (Masculino), "F" (Feminino) ou "I" (Indeterminado / Não informado no prontuário).
- Use "I" SEMPRE que o sexo biológico do familiar não estiver explícito no texto (ex: "G2: CÂNCER AOS 28 ANOS", "um parente", "caso de neoplasia na família sem detalhes").
- NUNCA use textos longos como "Não informado" ou "Desconhecido" no campo sexo; use unicamente o caractere "I". No heredograma clínico, o sexo "I" é desenhado com a convenção oficial de losango.

DESMEMBRAMENTO OBRIGATÓRIO DE INTERVALOS DE FRATRIA:
- Quando o prontuário agrupar familiares em intervalos (ex: "B3-B5: dois tios e uma tia", "C4-C6: três tias maternas", "A2-A5: 3 meias-irmãs maternas e 1 meio-irmão paterno"), você DEVE gerar uma linha individual para cada familiar no array "parentes", com seu código e sexo correspondente.

REGRAS DE NEOPLASIAS E TUMORES (SÍTIOS PRIMÁRIOS ESPECÍFICOS):
- O array "diags" deve ser uniforme: [{ "tumor": string, "idade": number | null }].
- Tumores oficiais padronizados: "Câncer de Mama", "Câncer de Cólon", "Câncer de Reto", "Câncer de Ovário", "Câncer de Endométrio" (F), "Câncer de Próstata" (M), "Câncer de Rim", "Câncer Gástrico", "Câncer de Pâncreas", "Câncer de Pulmão", "Melanoma", "Tumor de SNC (Sistema Nervoso Central)", "Sarcoma de Partes Moles", "Osteossarcoma", "Carcinoma Adrenocortical", "Linfoma ou Leucemia", "Câncer de Intestino Delgado", "Carcinoma Urotelial" (ou "Câncer de Bexiga"), "Câncer de Vias Biliares".
- PRESERVAÇÃO DE SÍTIO PRIMÁRIO ESPECÍFICO: Ao encontrar neoplasias fora da lista clássica, NÃO as descarte nem resuma para apenas "Outro". Preserve o nome clínico específico:
  Exemplos: "Câncer de Garganta", "Câncer de Pele Não Melanoma", "Câncer de Colo de Útero", "Carcinoma Hepatocelular" (ou "Câncer Hepático"), "Sítio Primário Desconhecido", "Feocromocitoma" (ou "Câncer de Adrenal"), "Câncer de Útero", "Câncer de Intestino".
- Parentes hígidos / sem câncer: diags: [{ "tumor": "Sem histórico", "idade": null }].
- Metástases NÃO são tumores primários (ex: mama com metástase óssea é apenas "Câncer de Mama").
- Câncer bilateral ou múltiplos primários: liste cada tumor primário separadamente com sua idade de diagnóstico.

REGRAS DE TIPAGEM E ESTADO VITAL:
- estadoVital deve ser estritamente: "Vivo" | "Falecido".
- Vivos: "idade": número inteiro, "anoNasc": ({{ANO_ATUAL}} - idade), "idadeMorte": null.
- Falecidos: "idade": null, "idadeMorte": idade do óbito, "anoNasc": null (se ano de óbito desconhecido).
- Qualificadores (ex: ">80a", "~50a"): extraia o número inteiro e anote a observação em alertas.

TESTE GENÉTICO MOLECULAR:
- Objeto exameGenetico obrigatório: { "status": "positivo" | "negativo" | "vus" | "nao_realizado", "gene": string, "variante": string }
- "positivo": mutação patogênica identificada (ex: gene "BRCA1", variante "c.68_69delAG" ou "TP53", "c.1010G>A").
- "negativo": teste preditivo negativo (não carreador).
- "nao_realizado": padrão para familiares sem menção ("gene": "", "variante": "").

CONTRATOS E ALERTAS DE AMBIGUIDADE:
- Se houver conflito de código vs rótulo (ex: o médico escreveu "B2: Tia Materna", mas B é a linhagem paterna), adicione uma nota explícita no array "alertas" detalhando o conflito para resolução na interface.

CONTRATO JSON FINAL ESTREITO:
{
  "parentes": [
    {
      "codA": "A1",
      "codB": 0,
      "codC": 0,
      "parentesco": "Probando (Paciente)",
      "sexo": "F",
      "idade": 24,
      "anoNasc": 2002,
      "estadoVital": "Vivo",
      "idadeMorte": null,
      "diags": [
        { "tumor": "Câncer de Mama", "idade": 24 }
      ],
      "exameGenetico": {
        "status": "positivo",
        "gene": "TP53",
        "variante": "c.1010G>A"
      }
    }
  ],
  "alertas": [
    "Mensagens sobre ambiguidades, qualificadores ou conflitos de código identificados"
  ]
}

Responda EXCLUSIVAMENTE com o JSON válido, sem texto introdutório ou conclusivo.`;

// ============================================================================
// 2. OS 7 CASOS CLÍNICOS REAIS DO AMBULATÓRIO (FMRP-USP)
// ============================================================================
const EXEMPLOS_PRONTUARIO_IA = {
    caso317: `# MOTIVO / HISTÓRIA ATUAL
PACIENTE ENCAMINHADA DA BENEFICÊNCIA PORTUGUESA DEVIDO A DIAGNÓSTICO DE CARCINOMA DUCTAL INVASIVO DE MAMA ESQUERDA AOS 24 ANOS, INICIALMENTE CONSIDERADO NÃO METASTÁTICO. PT2, PN0, PMX
REALIZOU QUIMIOTERAPIA NEOADJUVANTE E MASTECTOMIA.
TROUXE HOJE A BIÓPSIA DE MAMA RE 95% RP 10% HER2 NEGATIVO KI67 25%

# HISTÓRICO FAMILIAR
CONSANGUINIDADE: NEGA.
CONTERRANEIDADE: RIBEIRÃO PRETO-SP.
AVÔ PATERNO, SEM COMORBIDADES CONHECIDAS
AVÓ PATERNA, FALECIDA, NÃO SABE AS CAUSAS
B1: PAI, FALECIDO AOS 51 ANOS, ANTECEDENTE DE AVC RECENTE, HAS E DISLIPIDEMIA. EM INVESTIGAÇÃO DE HEMATOCHEZIA, NEOPLASIA DE INTESTINO.
B2: TIA MATERNA, FALECIDA POR SEPTICEMIA AOS 47 ANOS.
B3-B5: DOIS TIOS E UMA TIA. NÃO SABE SOBRE HISTÓRICO DE NEOPLASIAS. AINDA NÃO FIZERAM EXAMES DE RASTREIO.
C1: MÃE, 48 ANOS, NEGA NEOPLASIAS.
C2: TIO MATERNO, APROXIMADAMENTE 53 ANOS, NEGA NEOPLASIAS.
A1: PROBANDA.
A2-A5: TRÊS MEIO-IRMÃS MATERNAS E UM MEIO-IRMÃO PATERNO. NEGAM NEOPLASIAS.
DESCONHECE ANTECEDENTES DOS AVÓS PATERNOS.
F1: AVÔ MATERNO, DESCONHECE ANTECEDENTES ONCOLÓGICOS.
G1: AVÓ MATERNA, HEPATITE C COM EVOLUÇÃO PARA CARCINOMA HEPATOCELULAR. NEGA OUTRAS NEOPLASIAS.
CASOS SEMELHANTES NA FAMÍLIA:
G2: CÂNCER AOS 28 ANOS, SEM INFORMAÇÃO SOBRE O SÍTIO PRIMÁRIO.`,

    caso318: `# CASO:
FEOCROMOCITONA AOS 18 ANOS

HISTÓRIA FAMILIAR:
AVÔ PATERNO CA DE PRÓSTATA AOS 85 ANOS
AVÓ PATERNA CA DE MAMA AOS 90 ANOS
TIA PATERNA CA DE MAMA AOS 53 ANOS
AVÓS MATERNOS SEM HX DE CANCER
TIA MATERNA CA DE MAMA METASTATICO AOS 45 ANOS - FALECIDA AOS 60 ANOS POR COMPLICAÇÕES DESSE CANCER
PAI 72 ANOS - CA DE BEXIGA E PRÓSTATA AOS 72 ANOS
MÃE 72 ANOS

IRMÃOS:
IRMÃ, 46 ANOS - EM ACOMPANHAMENTO NO HC
2 FILHAS - 12 ANOS E 7 ANOS
IRMÃ, 45 ANOS - ESTÁ AGENDADA PARA MARÇO
1 FILHA 13 ANOS - MIELOMENINGOCELE

FILHO 3 MESES`,

    caso319: `# CASO:
23/05/2024 (45 ANOS): PO NEFRECTOMIA RADICAL DIREITA VIDEOLAPAROSCÓPICA.
AP: CARCINOMA DE CÉLULAS CLARAS PT1B.

# HISTÓRICO FAMILIAR
NEGA CONSANGUINIDADE FAMILIAR
NEGA CONTERRANEIDADE - PAI DE SERTÃOZINHO, MÃE DE JABOTICABAL.
C1: MÃE, 64 ANOS, DIABETES
C2: TIA MATERNA, DIABETES, SEM OUTRAS COMORBIDADES
C3: TIA MATERNA, DIABETES, SEM OUTRAS COMORBIDADES
C4: TIA MATERNA, DIABETES, SEM OUTRAS COMORBIDADES
C5: TIO MATERNO, FALECIDO CÂNCER DE GARGANTA - TABAGISTA E ETILISTA - CIRROSE HEPÁTICA
C6: TIA MATERNA, DIABETES, SEM OUTRAS COMORBIDADES
B1: PAI, FALECIDO AOS 68 ANOS, AVC
B2: TIO PATERNO, FALECIDO POR AVC
B3: TIO PATERNO, FALECIDO POR AVC
B4: TIA PATERNA, 83 ANOS, SEM COMORBIDADES GRAVES
B5: TIO PATERNO
B6: TIO PATERNO
B7: TIO PATERNO
A1: PROBANDO
A1.1: FILHA, 17 ANOS, SEM COMORBIDADES CONHECIDAS
NEGA HISTÓRICO DE DOENÇAS DERMATOLÓGICAS NA FAMÍLIA.
NEGA OUTROS CASOS DE CÂNCER NA FAMÍLIA.
NEGA HISTÓRICO DE PNEUMOTÓRAX NA FAMÍLIA NEGA DOENÇAS PULMONARES.
NEGA HISTÓRIA DE AUTISMO OU DEFICIÊNCIA INTELECTUAL NA FAMÍLIA.`,

    caso320: `# CASO: ADENOCARCINOMA DE RETO MÉDIO/BAIXO, G2, CT3 N1 M0 - EC III - DX (30/01/25) - PMMR / CEA IN= 12,90 (63 ANOS)

# HF:
- PAI COM CÂNCER DE RETO AOS 85 ANOS
- TIA PATERNA COM CÂNCER DE INTESTINO AOS 75 ANOS
- 2 FILHAS 42 E 43 ANOS
- NEGA DEMAIS HISTÓRIAS NA FAMÍLIA`,

    caso321: `# ANTECEDENTES ONCOLÓGICOS
CA RENAL DE CELS CLARAS À ESQUERDA (27 ANOS)

# ANTECEDENTES FAMILIARES
TEM ASCENDÊNCIA JUDAICA? NEGA
NEGA CONSANGUINIDADE: NEGA
NEGA CONTERRANEIDADE: NEGA

B1: PAI, 59 ANOS, HAS, HIPERCOLESTEROLEMIA, DISLIPIDEMIA, SEM HISTÓRICO DE CA
D1: AVÔ PATERNO, 90 ANOS, NEGA QUEIXAS DE SAÚDE
E1: AVÓ PATERNA, FALECEU AOS 80 ANOS POR IAM
C1: MÃE, 48 ANOS, NEGA QUEIXAS DE SAÚDE
C2: TIA MATERNA, 35 ANOS, CA DE MAMA AOS 35 ANOS (MORA NA BÉLGICA)
C3: TIA MATERNA, 55 ANOS, CA DE ÚTERO AOS 52 ANOS
C4-C6: TIAS MATERNAS, SEM HISTÓRICO DE CA
C7-C8: TIOS MATERNOS, SEM HISTÓRICO DE CA
F1: AVÔ MATERNO, 80 ANOS, CARDIOPATIA (NÃO SABE REFERIR QUAL), REFERE ¿PROBLEMA NO ESTÔMAGO E FRAQUEZA NO OSSOS¿
G1: AVÓ MATERNA, 75 ANOS, CA DE PELE AOS 60 ANOS

A1: PROBANDO
A2: IRMÃO, 27 ANOS, EM INVESTIGAÇÃO DE ¿DORES NAS COSTAS¿
A3: MEIA IRMÃ PATERNA, 38 ANOS, NEGA QUEIXAS DE SAÚDE
A4: MEIA IRMÃ PATERNA, 32 ANOS, REFERE POUCO CONTATO, MAS NÃO REFERE QUEIXAS DE SAÚDE
NÃO POSSUI FILHOS
CASOS SEMELHANTES NA FAMÍLIA: NEGA`,

    caso322: `CCR AOS 32 ANOS
IHQ PROFICIENTE
ADENOCARCINOMA DE RETOSSIGMOIDE, G3, PT3, PN2B M0 - EC IIIC - PMMR - DX 11/11/2025

== HISTÓRICO FAMILIAR:
CONSANGUINIDADE: NEGA
B1: PAI, 65 ANOS, REFERE ESTAR EM INVESTIGAÇÃO DE CA DE PRÓSTATA, INCIADO AOS 65 ANOS - NÃO POSSUI CONTATO.
C1: MÃE, POR VOLTA DOS 60 ANOS, NEGA HISTÓRICO DE CA
A1: PROBANDO
A2: IRMÃ, FALECEU AOS 35 ANOS, POR CA DE COLO DE ÚTERO
A3: IRMÃ, 38 ANOS, NEGA HISTÓRICO DE CA
A4: IRMÃ, 35 ANOS, NEGA HISTÓRICO DE CA
A5: IRMÃ, 46 ANOS, NEGA HISTÓRICO DE CA
A6: MEIA IRMÃ MATERNA, 19 ANOS, NEGA HISTÓRICO DE CA
A7: MEIO IRMÃO MATERNO, 25 ANOS, NEGA HISTÓRICO DE CA
A8: MEIA IRMÃ PATERNA, 30 ANOS, NEGA HISTÓRICO DE CA
A9: MEIA IRMÃ PATERNA, 30 ANOS, NEGA HISTÓRICO DE CA
CASOS SEMELHANTES NA FAMÍLIA: REFERE QUE ACREDITA QUE AVÔ PATERNO TENHA TIDO CA DE PRÓSTATA, PORÉM NEGA E NÃO SABE INFORMAR A IDADE`,

    caso323: `PACIENTE ENCAMINHADA PELA EQUIPE DA MASTOLOGIA: ENCAMINHADA POR CLI DE MAMA ESQUERDA LUMINAL A AOS 47 ANOS.

>> ANTECEDENTES FAMILIARES:
NEGA CONSANGUINIDADE
NEGA CONTERRANEIDADE
B1: FALECEU DEVIDO À IAM AOS 73 ANOS, DPOC, NEOPLASIA DE PELE NÃO MELANOMA.
B2-B4: NEGA HISTÓRICO DE NEOPLASIAS
C1: 80 ANOS, RELATA NEOPLASIA DE INTESTINO (ADENOCARCINOMA DE CECO - AOS 75 ANOS - IHQ PROFICIENTE
C1-C5: RELATA QUE ALGUNS DOS IRMÃO TEVE NEOPLASIA DE INTESTINO, NÃO SABE MAIS INFORMAÇÕES, COM MAIS DE 60 ANOS
A1: PROBANDA
A1.1: FILHO, 22 ANOS, NEGA HISTÓRICO DE NEOPLASIAS
A1.2: FILHA, 20 ANOS, NEGA HISTÓRICO DE NEOPLASIAS
A2: IRMÃ, 57 ANOS, NEGA HISTÓRICO DE NEOPLASIAS - NEGA HISTÓRICO DE NEOPLASIAS EM FILHOS
A3: IRMÃ, 53 ANOS, NEGA HISTÓRICO DE NEOPLASIAS - NEGA HISTÓRICO DE NEOPLASIAS EM FILHOS.
A4: IRMÃ, 45 ANOS, NEGA HISTÓRICO DE NEOPLASIAS
A4.1: NEGA HISTÓRICO DE NEOPLASIAS
NEGA CASOS DE DOENÇAS NA FAMÍLIA`
};

// ============================================================================
// 2.5. GERENCIADOR DE INTEGRAÇÃO COM API DO GOOGLE GEMINI
// ============================================================================
const GerenciadorGeminiAPI = {
    STORAGE_KEY: 'agc_gemini_api_key',
    STORAGE_MODEL_KEY: 'agc_gemini_model',
    STORAGE_PROVIDER_KEY: 'agc_ia_provider',
    STORAGE_OLLAMA_URL_KEY: 'agc_ollama_url',
    STORAGE_OLLAMA_MODEL_KEY: 'agc_ollama_model',
    DEFAULT_MODEL: 'gemini-3.8-flash',
    DEFAULT_OLLAMA_URL: 'http://localhost:11434',
    DEFAULT_OLLAMA_MODEL: 'qwen2.5:7b',

    obterProvedor: function() {
        try {
            return (localStorage.getItem(this.STORAGE_PROVIDER_KEY) || 'gemini').trim().toLowerCase();
        } catch (e) {
            return 'gemini';
        }
    },

    salvarProvedor: function(prov) {
        try {
            localStorage.setItem(this.STORAGE_PROVIDER_KEY, (prov || 'gemini').trim().toLowerCase());
        } catch (e) {
            console.error('Erro ao salvar provedor no localStorage:', e);
        }
    },

    obterOllamaUrl: function() {
        try {
            return (localStorage.getItem(this.STORAGE_OLLAMA_URL_KEY) || this.DEFAULT_OLLAMA_URL).trim();
        } catch (e) {
            return this.DEFAULT_OLLAMA_URL;
        }
    },

    salvarOllamaUrl: function(url) {
        try {
            localStorage.setItem(this.STORAGE_OLLAMA_URL_KEY, (url || this.DEFAULT_OLLAMA_URL).trim());
        } catch (e) {
            console.error('Erro ao salvar URL do Ollama:', e);
        }
    },

    obterOllamaModelo: function() {
        try {
            return (localStorage.getItem(this.STORAGE_OLLAMA_MODEL_KEY) || this.DEFAULT_OLLAMA_MODEL).trim();
        } catch (e) {
            return this.DEFAULT_OLLAMA_MODEL;
        }
    },

    salvarOllamaModelo: function(modelo) {
        try {
            localStorage.setItem(this.STORAGE_OLLAMA_MODEL_KEY, (modelo || this.DEFAULT_OLLAMA_MODEL).trim());
        } catch (e) {
            console.error('Erro ao salvar modelo Ollama:', e);
        }
    },

    obterChave: function() {
        try {
            return (localStorage.getItem(this.STORAGE_KEY) || '').trim();
        } catch (e) {
            console.warn('Erro ao acessar localStorage:', e);
            return '';
        }
    },

    salvarChave: function(chave) {
        try {
            if (!chave || !chave.trim()) {
                localStorage.removeItem(this.STORAGE_KEY);
            } else {
                localStorage.setItem(this.STORAGE_KEY, chave.trim());
            }
        } catch (e) {
            console.error('Erro ao salvar no localStorage:', e);
        }
    },

    removerChave: function() {
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (e) {
            console.error('Erro ao remover do localStorage:', e);
        }
    },

    obterModelo: function() {
        try {
            const salvo = (localStorage.getItem(this.STORAGE_MODEL_KEY) || '').trim();
            // Migra modelos legados, descontinuados ou com cota zero na conta
            const descontinuados = [
                'gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash', 
                'gemini-2.5-flash-lite', 'gemini-1.5-pro', 'gemini-2.5-pro', 
                'gemini-3.8-pro', 'gemini-3.1-pro', 'gemini-4-argon', 'gemini-4-carbon'
            ];
            if (!salvo || descontinuados.includes(salvo)) {
                return this.DEFAULT_MODEL;
            }
            return salvo;
        } catch (e) {
            return this.DEFAULT_MODEL;
        }
    },

    salvarModelo: function(modelo) {
        try {
            localStorage.setItem(this.STORAGE_MODEL_KEY, (modelo || this.DEFAULT_MODEL).trim());
        } catch (e) {
            console.error('Erro ao salvar modelo no localStorage:', e);
        }
    },

    estaConfigurado: function() {
        if (this.obterProvedor() === 'ollama') {
            return true;
        }
        return Boolean(this.obterChave());
    },

    isAmbienteEstatico: function() {
        return (typeof window.AGC_BUILD_TARGET !== 'undefined' && window.AGC_BUILD_TARGET === 'github_pages') ||
               window.location.hostname.includes('github.io') ||
               window.location.protocol === 'file:';
    },

    testarConexaoOllama: async function(urlOllama, modelo) {
        const url = (urlOllama || this.obterOllamaUrl()).trim().replace(/\/+$/, '');
        const mod = modelo || this.obterOllamaModelo();

        // 1. Tenta via proxy PHP local (elimina bloqueios CORS) apenas quando não for build estático
        if (!this.isAmbienteEstatico()) {
            try {
                const resp = await fetch('api/gemini_proxy.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        provedor: 'ollama',
                        ollamaUrl: url,
                        acao: 'listar_modelos'
                    })
                });
                const data = await resp.json();
                if (resp.ok && data && Array.isArray(data.models)) {
                    const nomes = data.models.map(m => m.name);
                    return { status: 'ok', modelos: nomes, urlUtilizada: url };
                }
                if (data && data.erro) {
                    throw new Error(data.erro);
                }
            } catch (eProxy) {
                // Continua para o fallback direto abaixo
            }
        }

        // 2. Chamada / Fallback: requisição direta ao endpoint /api/tags
        try {
            const directResp = await fetch(`${url}/api/tags`);
            if (directResp.ok) {
                const dataDirect = await directResp.json();
                const nomes = (dataDirect.models || []).map(m => m.name);
                return { status: 'ok', modelos: nomes, urlUtilizada: url };
            }
        } catch (eDirect) {
            if (window.location.protocol === 'https:' && url.startsWith('http://')) {
                throw new Error(`Bloqueio de segurança do navegador (Mixed Content / HTTPS): No GitHub Pages (HTTPS), o navegador bloqueia conexões diretas a endpoints HTTP inseguros (${url}). Para usar Ollama, utilize uma URL com HTTPS (ex: https://rge.fmrp.usp.br/ollama) ou use o Google Gemini.`);
            }
            throw new Error(`Não foi possível conectar ao Ollama em ${url}. Verifique se o aplicativo Ollama está aberto e em execução com OLLAMA_ORIGINS="*" configurado.`);
        }
        throw new Error(`O serviço Ollama em ${url} não respondeu.`);
    },

    // Consulta os modelos suportados pela chave do usuário via ListModels
    listarModelosDisponiveis: async function(apiKey) {
        const key = apiKey || this.obterChave();
        if (!key) return [];

        const directUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
        let data = null;

        try {
            const resp = await fetch(directUrl);
            if (resp.ok) {
                data = await resp.json();
            }
        } catch (e) {
            console.warn('Listagem direta de modelos falhou, tentando via proxy PHP...', e);
        }

        if ((!data || !data.models) && !this.isAmbienteEstatico()) {
            try {
                const proxyResp = await fetch('api/gemini_proxy.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ apiKey: key, acao: 'listar_modelos' })
                });
                if (proxyResp.ok) {
                    data = await proxyResp.json();
                }
            } catch (eProxy) {
                console.warn('Listagem de modelos via proxy também falhou:', eProxy);
            }
        }

        if (data && Array.isArray(data.models)) {
            return data.models
                .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
                .map(m => m.name.replace(/^models\//, ''));
        }

        return ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-4-hydrogen'];
    },

    // Testa a conexão enviando um prompt mínimo estruturado com auto-recuperação de modelo
    testarConexao: async function(chave, modelo) {
        const apiKey = chave || this.obterChave();
        let model = modelo || this.obterModelo();

        if (!apiKey) {
            throw new Error('Chave de API não informada.');
        }

        const payload = {
            contents: [
                {
                    parts: [{ text: 'Responda estritamente este JSON: {"status":"ok","mensagem":"Conexão estabelecida com sucesso"}' }]
                }
            ],
            generationConfig: {
                response_mime_type: 'application/json',
                temperature: 0.1
            }
        };

        try {
            await this._enviarRequisicao(payload, apiKey, model);
            return { modelUtilizado: model, autoAjustado: false };
        } catch (errOriginal) {
            const msgErro = errOriginal.message || '';

            // 1. Tenta extrair sugestão explícita da Google no erro (ex: "Please update your code to use models/gemini-3.8-flash")
            const matchSugerido = msgErro.match(/use models\/([a-zA-Z0-9\.\-_]+)/i);
            let modeloSugerido = matchSugerido ? matchSugerido[1] : null;

            if (modeloSugerido && modeloSugerido !== model) {
                console.log(`Google sugeriu o modelo ativo: ${modeloSugerido}. Testando...`);
                try {
                    await this._enviarRequisicao(payload, apiKey, modeloSugerido);
                    this.salvarModelo(modeloSugerido);
                    return { modelUtilizado: modeloSugerido, autoAjustado: true, modeloAnterior: model };
                } catch (eSug) {
                    console.warn(`Tentativa com modelo sugerido ${modeloSugerido} falhou:`, eSug);
                }
            }

            // 2. Se o modelo especificado não foi encontrado ou está descontinuado
            if (msgErro.includes('is no longer available') || msgErro.includes('is not found') || msgErro.includes('not supported') || msgErro.includes('404')) {
                console.warn(`Modelo ${model} indisponível para esta chave. Descobrindo modelos ativos...`);

                const modelosConta = await this.listarModelosDisponiveis(apiKey);
                const candidatos = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-4-hydrogen'];

                let modeloEncontrado = null;
                for (const cand of candidatos) {
                    if (modelosConta.includes(cand)) {
                        modeloEncontrado = cand;
                        break;
                    }
                }

                if (!modeloEncontrado && modelosConta.length > 0) {
                    modeloEncontrado = modelosConta[0];
                }

                if (modeloEncontrado && modeloEncontrado !== model) {
                    console.log(`Testando com modelo ativo descoberto: ${modeloEncontrado}`);
                    await this._enviarRequisicao(payload, apiKey, modeloEncontrado);
                    this.salvarModelo(modeloEncontrado);
                    return { modelUtilizado: modeloEncontrado, autoAjustado: true, modeloAnterior: model };
                }
            }
            throw errOriginal;
        }
    },

    // Envia a anamnese com o prompt mestre V6 e extrai o JSON da resposta
    chamarAPI: async function(prontuarioAnonimizado) {
        const provedor = this.obterProvedor();
        if (provedor === 'ollama') {
            return await this.chamarOllama(prontuarioAnonimizado);
        }

        const apiKey = this.obterChave();
        let model = this.obterModelo();

        if (!apiKey) {
            throw new Error('Chave de API do Gemini não configurada. Clique em "Configurar API" para cadastrar sua chave.');
        }

        const anoAtual = new Date().getFullYear();
        const systemPrompt = PROMPT_MESTRE_OFICIAL_V6.replace(/\{\{ANO_ATUAL\}\}/g, String(anoAtual));

        const payload = {
            system_instruction: {
                parts: [{ text: systemPrompt }]
            },
            contents: [
                {
                    parts: [
                        { text: `PRONTUÁRIO CLÍNICO PARA ANÁLISE:\n--------------------------------------------------\n${prontuarioAnonimizado}` }
                    ]
                }
            ],
            generationConfig: {
                response_mime_type: 'application/json',
                temperature: 0.1
            }
        };

        let jsonResp;
        const candidatosFallback = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3-flash-preview'];
        
        // Tenta com o modelo selecionado (com auto-retry e cascata inteligente de fallback para 503)
        for (let tentativa = 1; tentativa <= 2; tentativa++) {
            try {
                jsonResp = await this._enviarRequisicao(payload, apiKey, model);
                break;
            } catch (errReq) {
                const msgErro = errReq.message || '';
                const eh503 = msgErro.includes('503') || msgErro.includes('high demand') || msgErro.includes('UNAVAILABLE') || msgErro.includes('Resource has been exhausted');

                // 1. Sugestão explícita da Google no erro
                const matchSugerido = msgErro.match(/use models\/([a-zA-Z0-9\.\-_]+)/i);
                if (matchSugerido && matchSugerido[1] !== model) {
                    const fallback = matchSugerido[1];
                    console.warn(`Tentando chamada via modelo sugerido ${fallback}...`);
                    this.salvarModelo(fallback);
                    model = fallback;
                    continue;
                }

                // 2. Se for 503/alta demanda temporária, aguarda 1.5s na 1ª tentativa
                if (eh503 && tentativa === 1) {
                    console.warn(`[Gemini API] Modelo ${model} em pico de demanda temporária (503). Aguardando 1.5s para retentar...`);
                    await new Promise(r => setTimeout(r, 1500));
                    continue;
                }

                // 3. Se persistir 503 na 2ª tentativa, tenta failover automático para outro modelo clínico ativo
                if (eh503) {
                    const altModel = candidatosFallback.find(m => m !== model) || 'gemini-3.6-flash';
                    console.warn(`[Gemini API] Modelo ${model} congestionado. Alternando automaticamente para contingência ${altModel}...`);
                    try {
                        jsonResp = await this._enviarRequisicao(payload, apiKey, altModel);
                        this.salvarModelo(altModel);
                        break;
                    } catch (eAlt) {
                        throw new Error(`Google Gemini com alta demanda global temporária nos modelos ${model} e ${altModel}. Tente novamente em instantes ou utilize o modelo Ollama Local.`);
                    }
                }

                throw errReq;
            }
        }

        // Extrai o texto do candidato gerado pelo Gemini
        if (jsonResp && jsonResp.candidates && jsonResp.candidates[0] && jsonResp.candidates[0].content) {
            const parts = jsonResp.candidates[0].content.parts;
            if (parts && parts.length > 0 && parts[0].text) {
                return parts[0].text;
            }
        }

        throw new Error('A resposta da API do Gemini não conteve dados no formato esperado.');
    },

    chamarOllama: async function(prontuarioAnonimizado) {
        const urlOllama = this.obterOllamaUrl();
        const modelo = this.obterOllamaModelo();
        const anoAtual = new Date().getFullYear();
        const systemPrompt = PROMPT_MESTRE_OFICIAL_V6.replace(/\{\{ANO_ATUAL\}\}/g, String(anoAtual));

        const bodyPayload = {
            provedor: 'ollama',
            ollamaUrl: urlOllama,
            modelo: modelo,
            systemInstruction: systemPrompt,
            prontuario: `PRONTUÁRIO CLÍNICO PARA ANÁLISE:\n--------------------------------------------------\n${prontuarioAnonimizado}`
        };

        // 1. Tenta via proxy PHP (elimina bloqueios CORS) apenas quando não for build estático
        if (!this.isAmbienteEstatico()) {
            try {
                const resp = await fetch('api/gemini_proxy.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bodyPayload)
                });
                const data = await resp.json();
                if (!resp.ok) {
                    throw new Error(data.erro || `Erro HTTP ${resp.status}`);
                }
                if (data.message && data.message.content) {
                    return data.message.content;
                }
                if (data.response) {
                    return data.response;
                }
                throw new Error('Formato de resposta inesperado do Ollama.');
            } catch (errProxy) {
                // Continua para o fallback direto abaixo
            }
        }

        // 2. Chamada / Fallback direto ao endpoint nativo do Ollama
        try {
            const directResp = await fetch(`${urlOllama}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: modelo,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: `PRONTUÁRIO CLÍNICO PARA ANÁLISE:\n--------------------------------------------------\n${prontuarioAnonimizado}` }
                    ],
                    stream: false,
                    format: 'json',
                    options: { temperature: 0.1 }
                })
            });
            const directData = await directResp.json();
            if (directData.message && directData.message.content) {
                return directData.message.content;
            }
        } catch (errDirect) {
            if (window.location.protocol === 'https:' && urlOllama.startsWith('http://')) {
                throw new Error(`Bloqueio de segurança do navegador (Mixed Content): O GitHub Pages roda em HTTPS e bloqueia conexões diretas ao Ollama em HTTP local (${urlOllama}). Utilize o Google Gemini na versão web, ou configure um proxy HTTPS / execute localmente com o arquivo Abrir_Offline.bat.`);
            }
            throw new Error(`Falha ao conectar com o serviço Ollama em ${urlOllama}. Verifique se o Ollama está em execução no computador.`);
        }
        throw new Error('Falha ao processar resposta com o modelo Ollama.');
    },

    // Envia primeiro diretamente via fetch no cliente (suporte nativo a CORS)
    // Em caso de falha de rede/CORS, recorre transparentemente ao proxy PHP local
    _enviarRequisicao: async function(payload, apiKey, model) {
        const directUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

        try {
            const resp = await fetch(directUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await resp.json();

            if (!resp.ok) {
                const msgErro = (data.error && data.error.message) ? data.error.message : `Erro HTTP ${resp.status}`;
                throw new Error(msgErro);
            }

            return data;
        } catch (errDirect) {
            if (this.isAmbienteEstatico()) {
                throw new Error(`Falha na comunicação com a API Google Gemini: ${errDirect.message}`);
            }

            console.warn('Tentativa direta ao Google Gemini falhou:', errDirect.message, 'Tentando via proxy local PHP...');

            // Fallback via proxy PHP local
            try {
                const proxyPayload = {
                    apiKey: apiKey,
                    modelo: model,
                    systemInstruction: payload.system_instruction ? payload.system_instruction.parts[0].text : '',
                    prontuario: (payload.contents && payload.contents[0] && payload.contents[0].parts[0]) ? payload.contents[0].parts[0].text : ''
                };

                const proxyResp = await fetch('api/gemini_proxy.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(proxyPayload)
                });

                const proxyData = await proxyResp.json();

                if (!proxyResp.ok) {
                    const msg = proxyData.erro || (proxyData.error && proxyData.error.message) || `Erro HTTP ${proxyResp.status}`;
                    throw new Error(msg);
                }

                return proxyData;
            } catch (errProxy) {
                throw new Error(`Falha na comunicação com a API: ${errDirect.message} (Fallback Proxy: ${errProxy.message})`);
            }
        }
    }
};

// ============================================================================
// 3. CONTROLADOR PRINCIPAL DA ABA DE IA
// ============================================================================
const AssistenteIA = {
    dadosValidadosAtuais: null,
    contadorAnonimizacao: 0,

    init: function() {
        this.registrarEventos();
        this.atualizarStatusUIAPI();
    },

    registrarEventos: function() {
        // Botão para carregar exemplo
        document.querySelectorAll('.btn-chip-exemplo-ia').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const caso = e.currentTarget.dataset.caso;
                if (caso && EXEMPLOS_PRONTUARIO_IA[caso]) {
                    const txtArea = document.getElementById('ia-prontuario-input');
                    if (txtArea) txtArea.value = EXEMPLOS_PRONTUARIO_IA[caso];
                }
            });
        });

        // Botão Copiar Prompt + Prontuário
        const btnCopiarPrompt = document.getElementById('btn-ia-copiar-prompt');
        if (btnCopiarPrompt) {
            btnCopiarPrompt.addEventListener('click', () => this.copiarPromptCompleto());
        }

        // Botão Executar API com Gemini (Extração 1-Clique)
        const btnExecutarAPI = document.getElementById('btn-ia-executar-api');
        if (btnExecutarAPI) {
            btnExecutarAPI.addEventListener('click', () => this.executarProcessamentoAPI());
        }

        // Botão Abrir Configurações da API
        const btnConfigAPI = document.getElementById('btn-ia-abrir-config-api');
        if (btnConfigAPI) {
            btnConfigAPI.addEventListener('click', () => this.abrirModalConfigAPI());
        }

        // Toggle visibilidade da chave
        const btnToggleVis = document.getElementById('btn-toggle-api-key-vis');
        if (btnToggleVis) {
            btnToggleVis.addEventListener('click', () => this.toggleVisibilidadeChave());
        }

        // Botão Testar Conexão API
        const btnTestarAPI = document.getElementById('btn-testar-conexao-api');
        if (btnTestarAPI) {
            btnTestarAPI.addEventListener('click', () => this.testarConexaoAPI());
        }

        // Botão Salvar Configuração API
        const btnSalvarAPI = document.getElementById('btn-salvar-config-api');
        if (btnSalvarAPI) {
            btnSalvarAPI.addEventListener('click', () => this.salvarConfiguracaoAPI());
        }

        // Botão Remover Chave API
        const btnRemoverAPI = document.getElementById('btn-remover-api-key');
        if (btnRemoverAPI) {
            btnRemoverAPI.addEventListener('click', () => this.removerChaveAPI());
        }

        // Fechar modal ao clicar fora
        const modalConfig = document.getElementById('modal-config-api');
        if (modalConfig) {
            modalConfig.addEventListener('click', (e) => {
                if (e.target === modalConfig) {
                    this.fecharModalConfigAPI();
                }
            });
        }

        // Botão Validar JSON
        const btnValidarJSON = document.getElementById('btn-ia-validar-json');
        if (btnValidarJSON) {
            btnValidarJSON.addEventListener('click', () => this.processarEntradaJSON());
        }

        // Upload de arquivo JSON
        const inputUploadJSON = document.getElementById('ia-input-upload-json');
        if (inputUploadJSON) {
            inputUploadJSON.addEventListener('change', (e) => this.lerArquivoJSONUpload(e));
        }

        // Botão Aplicar na Tabela Oficial
        const btnAplicarTabela = document.getElementById('btn-ia-aplicar-tabela');
        if (btnAplicarTabela) {
            btnAplicarTabela.addEventListener('click', () => this.aplicarNaTabelaOficial());
        }

        // Botões de Debug da Etapa 3 (Copiar e Baixar)
        const btnCopiarDebug = document.getElementById('btn-ia-copiar-debug');
        if (btnCopiarDebug) {
            btnCopiarDebug.addEventListener('click', () => this.copiarRelatorioDebug());
        }
        const btnBaixarDebug = document.getElementById('btn-ia-baixar-debug');
        if (btnBaixarDebug) {
            btnBaixarDebug.addEventListener('click', () => this.baixarRelatorioDebug());
        }

        // Botão Limpar JSON
        const btnLimparJSON = document.getElementById('btn-ia-limpar-json');
        if (btnLimparJSON) {
            btnLimparJSON.addEventListener('click', () => {
                const inJson = document.getElementById('ia-json-input');
                if (inJson) inJson.value = '';
                this.limparValidacaoUI();
            });
        }
    },

    // ------------------------------------------------------------------------
    // HIGIENIZAÇÃO SILENCIOSA EM SEGUNDO PLANO (DEFESA EM PROFUNDIDADE)
    // Remove estritamente números de documentos e identificadores cadastrais
    // (CPF, RG, Prontuário/HC e Telefones) sem emitir avisos ou selos,
    // evitando o viés de automação e falsa sensação de segurança.
    // ------------------------------------------------------------------------
    higienizarTextoSilencioso: function(texto) {
        if (!texto) return '';

        let limpo = texto;

        // 1. CPF (ex: 123.456.789-00 ou 12345678900)
        const regexCPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
        limpo = limpo.replace(regexCPF, '[DOCUMENTO]');

        // 2. RG (ex: 12.345.678-x)
        const regexRG = /\b\d{1,2}\.?\d{3}\.?\d{3}-?[0-9Xx]\b/g;
        limpo = limpo.replace(regexRG, '[DOCUMENTO]');

        // 3. Número de Prontuário / Registro / Matrícula / HC
        const regexProntuario = /\b(prontu[aá]rio|registro|rh|hc|matr[íi]cula|atendimento)\s*[:#º]?\s*[A-Za-z0-9\-\.]+/gi;
        limpo = limpo.replace(regexProntuario, '[REGISTRO]');

        // 4. Telefones e Celulares
        const regexTel = /\b(?:\+55\s?)?(?:\(?\d{2}\)?\s?)?(?:9\d{4}|\d{4})[-.\s]?\d{4}\b/g;
        limpo = limpo.replace(regexTel, '[CONTATO]');

        return limpo;
    },

    // ------------------------------------------------------------------------
    // COPIADOR DE PROMPT COM ANCORAGEM TEMPORAL
    // ------------------------------------------------------------------------
    copiarPromptCompleto: function() {
        const txtArea = document.getElementById('ia-prontuario-input');
        const prontuario = txtArea ? txtArea.value.trim() : '';

        if (!prontuario) {
            alert('Por favor, selecione ou cole o texto da anamnese antes de copiar o prompt.');
            return;
        }

        const anoAtual = new Date().getFullYear();
        let promptFinal = PROMPT_MESTRE_OFICIAL_V6.replace(/\{\{ANO_ATUAL\}\}/g, String(anoAtual));

        // Higienização silenciosa de documentos antes de copiar o prompt (sem avisos na tela)
        const prontuarioHigienizado = this.higienizarTextoSilencioso(prontuario);

        const pacoteCompleto = `${promptFinal}

----------------------------------------------------------------------
PRONTUÁRIO CLÍNICO PARA ANÁLISE:
----------------------------------------------------------------------
${prontuarioHigienizado}
`;

        navigator.clipboard.writeText(pacoteCompleto).then(() => {
            const btn = document.getElementById('btn-ia-copiar-prompt');
            if (btn) {
                const originalHtml = btn.innerHTML;
                btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:middle; margin-right:4px;"><polyline points="20 6 9 17 4 12"></polyline></svg> <strong>Prompt Copiado!</strong>`;
                btn.classList.add('btn-success-temporary');
                setTimeout(() => {
                    btn.innerHTML = originalHtml;
                    btn.classList.remove('btn-success-temporary');
                }, 2500);
            }
        }).catch(err => {
            console.error('Falha ao copiar:', err);
            alert('Não foi possível copiar automaticamente para a área de transferência. Selecione o texto e use Ctrl+C.');
        });
    },

    // ------------------------------------------------------------------------
    // LEITURA E UPLOAD DE JSON
    // ------------------------------------------------------------------------
    lerArquivoJSONUpload: function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const inJson = document.getElementById('ia-json-input');
            if (inJson) inJson.value = e.target.result;
            this.processarEntradaJSON();
        };
        reader.readAsText(file);
    },

    processarEntradaJSON: function() {
        const inJson = document.getElementById('ia-json-input');
        if (!inJson || !inJson.value.trim()) {
            alert('Por favor, cole o JSON gerado pela IA ou faça upload do arquivo .json.');
            return;
        }

        let raw = inJson.value.trim();

        // Extrai conteúdo limpo dentro de blocos ```json ... ``` se presente
        const matchFenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
        if (matchFenced && matchFenced[1]) {
            raw = matchFenced[1].trim();
        } else {
            // Isola o objeto JSON caso haja texto explicativo antes ou depois
            const primeiroBrace = raw.indexOf('{');
            const ultimoBrace = raw.lastIndexOf('}');
            if (primeiroBrace !== -1 && ultimoBrace !== -1 && ultimoBrace > primeiroBrace) {
                raw = raw.substring(primeiroBrace, ultimoBrace + 1).trim();
            }
        }

        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (e) {
            alert(`Erro de sintaxe no JSON: ${e.message}\nVerifique se o texto copiado está completo.`);
            return;
        }

        const resultado = this.validarClinicamenteJSON(parsed);
        this.renderizarResultadoValidacao(resultado);
    },

    // ------------------------------------------------------------------------
    // VALIDADOR CLÍNICO RIGOROSO (COM SUPORTE A MEIOS-IRMÃOS E CONFLITOS B/C)
    // ------------------------------------------------------------------------
    validarClinicamenteJSON: function(dados) {
        const erros = [];
        const avisos = Array.isArray(dados.alertas) ? [...dados.alertas] : [];
        const parentesLimpos = [];
        const conflitosDetectados = [];

        if (!dados || !Array.isArray(dados.parentes)) {
            erros.push('O JSON não contém uma lista válida sob a chave "parentes".');
            return { valido: false, erros, avisos, parentes: [], conflitos: [] };
        }

        if (dados.parentes.length === 0) {
            erros.push('A lista de parentes está vazia.');
            return { valido: false, erros, avisos, parentes: [], conflitos: [] };
        }

        let temProbando = false;
        const codigosVistos = new Set();

        // Contadores para meios-irmãos automáticos se necessário
        let maxB1Filhos = 0;
        let maxC1Filhos = 0;
        dados.parentes.forEach(p => {
            const cA = (p.codA || "").toUpperCase().trim();
            const cB = Number(p.codB || 0);
            if (cA === "B1" && cB > maxB1Filhos) maxB1Filhos = cB;
            if (cA === "C1" && cB > maxC1Filhos) maxC1Filhos = cB;
        });

        dados.parentes.forEach((p, idx) => {
            const numLinha = idx + 1;
            let codA = (p.codA || "").trim().toUpperCase();
            let codB = (p.codB !== undefined && p.codB !== null) ? Number(p.codB) : 0;
            let codC = (p.codC !== undefined && p.codC !== null) ? Number(p.codC) : 0;
            let parentesco = (p.parentesco || "Parente").trim();
            const parentescoNorm = parentesco.toLowerCase();

            // Sexo com normalização resiliente para 'I'
            let sexo = (p.sexo || "I").toString().trim().toUpperCase();
            if (['NÃO INFORMADO', 'NAO INFORMADO', 'INDETERMINADO', 'DESCONHECIDO', '?', 'NI', 'U', 'UNKNOWN', 'OUTRO'].includes(sexo)) {
                sexo = 'I';
                avisos.push(`[Harmonizado] Sexo "${p.sexo}" da linha ${numLinha} (${parentesco}) foi normalizado para 'I' (Indeterminado).`);
            }
            if (sexo !== "M" && sexo !== "F" && sexo !== "I") {
                erros.push(`Linha ${numLinha} (${parentesco}): sexo inválido ("${p.sexo}"). Deve ser 'M', 'F' ou 'I'.`);
            }



            // 1. AUTO-CORREÇÃO DE MEIOS-IRMÃOS COLOCADOS COMO "A..." OU "A1.1..."
            if (parentescoNorm.includes('meio') || parentescoNorm.includes('meia')) {
                if (codA.startsWith('A') && (codA !== 'A1' || codB > 0)) {
                    if (parentescoNorm.includes('materno') || parentescoNorm.includes('materna')) {
                        maxC1Filhos++;
                        codA = "C1";
                        codB = maxC1Filhos;
                        codC = 0;
                        avisos.push(`[Remapeado] Parente "${parentesco}" (Linha ${numLinha}) foi alocado na união da Mãe (C1.${codB}.0).`);
                    } else if (parentescoNorm.includes('paterno') || parentescoNorm.includes('paterna')) {
                        maxB1Filhos++;
                        codA = "B1";
                        codB = maxB1Filhos;
                        codC = 0;
                        avisos.push(`[Remapeado] Parente "${parentesco}" (Linha ${numLinha}) foi alocado na união do Pai (B1.${codB}.0).`);
                    }
                }
            }

            // 2. DETECÇÃO DE CONFLITO DE LETRA VS LINHAGEM (ex: B2: Tia Materna ou C2: Tio Paterno)
            let conflito = null;
            if (codA.startsWith('B') && (parentescoNorm.includes('materno') || parentescoNorm.includes('materna'))) {
                conflito = {
                    idx: idx,
                    codAOriginal: codA,
                    parentescoOriginal: parentesco,
                    tipo: 'B_com_Materno',
                    mensagem: `Código ${codA} (Linhagem Paterna do Pai) está rotulado como "${parentesco}".`
                };
                conflitosDetectados.push(conflito);
                avisos.push(`[Conflito de Linhagem] Linha ${numLinha}: ${conflito.mensagem}`);
            } else if (codA.startsWith('C') && (parentescoNorm.includes('paterno') || parentescoNorm.includes('paterna'))) {
                conflito = {
                    idx: idx,
                    codAOriginal: codA,
                    parentescoOriginal: parentesco,
                    tipo: 'C_com_Paterno',
                    mensagem: `Código ${codA} (Linhagem Materna da Mãe) está rotulado como "${parentesco}".`
                };
                conflitosDetectados.push(conflito);
                avisos.push(`[Conflito de Linhagem] Linha ${numLinha}: ${conflito.mensagem}`);
            }

            // ----------------------------------------------------------------
            // 3. AUTO-HARMONIZAÇÃO INTELIGENTE DE PARENTESCO VS CÓDIGOS (codA, codB, codC)
            // ----------------------------------------------------------------
            // Harmoniza modelos de IA (ex: Ollama) que confundem o nome do parentesco com o código genealógico:

            // 3A. Rótulo explícito com codA em tronco errado (ex: IA escreveu "Tio Materno", mas codificou como A2/A3)
            if (codA.startsWith('A') && codA !== 'A1' && codB === 0) {
                if (parentescoNorm.includes('tio materno') || parentescoNorm.includes('tia materna')) {
                    let proxC = 2;
                    while (dados.parentes.some((x, xidx) => xidx !== idx && (x.codA || '').toUpperCase().trim() === `C${proxC}`)) {
                        proxC++;
                    }
                    const novoCodA = `C${proxC}`;
                    avisos.push(`[Remapeado] Parente "${parentesco}" (Linha ${numLinha}) com código de fratria (${codA}) foi alocado no ramo materno (${novoCodA}).`);
                    codA = novoCodA;
                } else if (parentescoNorm.includes('tio paterno') || parentescoNorm.includes('tia paterna')) {
                    let proxB = 2;
                    while (dados.parentes.some((x, xidx) => xidx !== idx && (x.codA || '').toUpperCase().trim() === `B${proxB}`)) {
                        proxB++;
                    }
                    const novoCodA = `B${proxB}`;
                    avisos.push(`[Remapeado] Parente "${parentesco}" (Linha ${numLinha}) com código de fratria (${codA}) foi alocado no ramo paterno (${novoCodA}).`);
                    codA = novoCodA;
                }
            }

            // 3B. Geração dos Avós (D, E, F, G com índice >= 2)
            // G1/F1/E1/D1 são avós diretos. G2, G3, F2, E2, D2... são TIOS-AVÓS e TIAS-AVÓS!
            if (codB === 0 && codC === 0) {
                // Ramo G: Linha da Avó Materna (G1 = Avó Materna | G2+ = Tio/Tia-Avó Materna)
                if (codA.match(/^G[2-9]\d*$/)) {
                    if (parentescoNorm.includes('avó') || parentescoNorm.includes('avo') || (!parentescoNorm.includes('tio-av') && !parentescoNorm.includes('tia-av'))) {
                        const parenteCorreto = (sexo === 'M') ? 'Tio-Avô Materno' : 'Tia-Avó Materna';
                        if (parentesco !== parenteCorreto) {
                            avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" ajustado para "${parenteCorreto}" (colateral G2+).`);
                            parentesco = parenteCorreto;
                        }
                    }
                }
                // Ramo F: Linha do Avô Materno (F1 = Avô Materno | F2+ = Tio/Tia-Avó Materna)
                else if (codA.match(/^F[2-9]\d*$/)) {
                    if (parentescoNorm.includes('avó') || parentescoNorm.includes('avo') || (!parentescoNorm.includes('tio-av') && !parentescoNorm.includes('tia-av'))) {
                        const parenteCorreto = (sexo === 'F') ? 'Tia-Avó Materna' : 'Tio-Avô Materno';
                        if (parentesco !== parenteCorreto) {
                            avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" ajustado para "${parenteCorreto}" (colateral F2+).`);
                            parentesco = parenteCorreto;
                        }
                    }
                }
                // Ramo E: Linha da Avó Paterna (E1 = Avó Paterna | E2+ = Tio/Tia-Avó Paterna)
                else if (codA.match(/^E[2-9]\d*$/)) {
                    if (parentescoNorm.includes('avó') || parentescoNorm.includes('avo') || (!parentescoNorm.includes('tio-av') && !parentescoNorm.includes('tia-av'))) {
                        const parenteCorreto = (sexo === 'M') ? 'Tio-Avô Paterno' : 'Tia-Avó Paterna';
                        if (parentesco !== parenteCorreto) {
                            avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" ajustado para "${parenteCorreto}" (colateral E2+).`);
                            parentesco = parenteCorreto;
                        }
                    }
                }
                // Ramo D: Linha do Avô Paterno (D1 = Avô Paterno | D2+ = Tio/Tia-Avó Paterna)
                else if (codA.match(/^D[2-9]\d*$/)) {
                    if (parentescoNorm.includes('avó') || parentescoNorm.includes('avo') || (!parentescoNorm.includes('tio-av') && !parentescoNorm.includes('tia-av'))) {
                        const parenteCorreto = (sexo === 'F') ? 'Tia-Avó Paterna' : 'Tio-Avô Paterno';
                        if (parentesco !== parenteCorreto) {
                            avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" ajustado para "${parenteCorreto}" (colateral D2+).`);
                            parentesco = parenteCorreto;
                        }
                    }
                }
                // 3C. Tios chamados de "Irmãos" (ou vice-versa)
                // Ramo B: B1 é Pai, B2+ são Tios Paternos
                else if (codA.match(/^B[2-9]\d*$/)) {
                    if (parentescoNorm.includes('irm') || parentescoNorm === 'parente' || parentescoNorm === 'pai') {
                        const parenteCorreto = (sexo === 'F') ? 'Tia Paterna' : 'Tio Paterno';
                        avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" corrigido para "${parenteCorreto}".`);
                        parentesco = parenteCorreto;
                    }
                }
                // Ramo C: C1 é Mãe, C2+ são Tios Maternos
                else if (codA.match(/^C[2-9]\d*$/)) {
                    if (parentescoNorm.includes('irm') || parentescoNorm === 'parente' || parentescoNorm === 'mãe' || parentescoNorm === 'mae') {
                        const parenteCorreto = (sexo === 'F') ? 'Tia Materna' : 'Tio Materno';
                        avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}): Rótulo "${parentesco}" corrigido para "${parenteCorreto}".`);
                        parentesco = parenteCorreto;
                    }
                }
            }

            // 3D. Filhos vs Sobrinhos vs Primos
            if (codB >= 1 && codC === 0) {
                // Filhos do probando (A1.x)
                if (codA === 'A1') {
                    if (parentescoNorm.includes('irm') || parentescoNorm.includes('sobrinh')) {
                        const parenteCorreto = (sexo === 'F') ? 'Filha' : 'Filho';
                        avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}.${codB}): Rótulo "${parentesco}" corrigido para "${parenteCorreto}".`);
                        parentesco = parenteCorreto;
                    }
                }
                // Sobrinhos (filhos dos irmãos A2, A3...)
                else if (codA.match(/^A[2-9]\d*$/)) {
                    if (parentescoNorm.includes('filh') || parentescoNorm.includes('prim') || parentescoNorm.includes('irm')) {
                        const parenteCorreto = (sexo === 'F') ? 'Sobrinha' : 'Sobrinho';
                        avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}.${codB}): Rótulo "${parentesco}" corrigido para "${parenteCorreto}".`);
                        parentesco = parenteCorreto;
                    }
                }
                // Primos (filhos dos tios B2+, C2+)
                else if (codA.match(/^[BC][2-9]\d*$/)) {
                    if (parentescoNorm.includes('tio') || parentescoNorm.includes('tia') || parentescoNorm.includes('irm')) {
                        const ehPaterno = codA.startsWith('B');
                        const parenteCorreto = ehPaterno 
                            ? ((sexo === 'F') ? 'Prima Paterna' : 'Primo Paterno')
                            : ((sexo === 'F') ? 'Prima Materna' : 'Primo Materno');
                        avisos.push(`[Harmonizado] Linha ${numLinha} (${codA}.${codB}): Rótulo "${parentesco}" corrigido para "${parenteCorreto}".`);
                        parentesco = parenteCorreto;
                    }
                }
            }

            const chaveUnica = `${codA}.${codB}.${codC}`;

            // Validação de codA
            if (!codA) {
                erros.push(`Linha ${numLinha}: "codA" não informado.`);
            }

            // Unicidade
            if (codigosVistos.has(chaveUnica)) {
                erros.push(`Código duplicado encontrado (${chaveUnica}) na linha ${numLinha}.`);
            }
            codigosVistos.add(chaveUnica);

            // Identificação do Probando
            if (codA === "A1" && codB === 0 && codC === 0) {
                temProbando = true;
            }



            // Estado Vital
            let estadoVital = p.estadoVital || "Vivo";
            if (!["Vivo", "Falecido"].includes(estadoVital)) {
                estadoVital = "Vivo";
            }

            // Diagnósticos uniformizados e calibrados com códigos oficiais REDCap
            let diagsLimpos = [];
            const resolverFn = (typeof resolverDiagnosticoRedcap === "function") ? resolverDiagnosticoRedcap : null;
            if (Array.isArray(p.diags) && p.diags.length > 0) {
                diagsLimpos = p.diags.map(d => resolverFn
                    ? resolverFn(d, sexo)
                    : {
                        tumor: d.tumor || "Sem histórico",
                        idade: (d.idade !== undefined && d.idade !== null && !isNaN(d.idade)) ? Number(d.idade) : null
                    }
                );
            } else {
                diagsLimpos = [resolverFn ? resolverFn({ tumor: "Sem histórico", idade: null }, sexo) : { tumor: "Sem histórico", idade: null }];
            }

            // Consolida status e history_code compatível com REDCap (0=Don't know, 1=None listed, 2=History)
            const temTumorRealDiag = diagsLimpos.some(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC" && d.tumor !== "Sem histórico" && d.tumor !== "Histórico desconhecido");
            let historyCode = "1";
            if (temTumorRealDiag) {
                diagsLimpos = diagsLimpos.filter(d => !d.isStatus && d.codigo !== "SEM_HIST" && d.codigo !== "HIST_DESC" && d.tumor !== "Sem histórico" && d.tumor !== "Histórico desconhecido");
                historyCode = "2";
            } else if (diagsLimpos.some(d => d.codigo === "HIST_DESC" || d.code === "HIST_DESC" || d.tumor === "Histórico desconhecido")) {
                historyCode = "0";
            }

            // Exame Genético
            const eg = p.exameGenetico || {};
            const exameGeneticoLimpo = {
                status: ["positivo", "negativo", "vus", "nao_realizado"].includes(eg.status) ? eg.status : "nao_realizado",
                gene: (eg.gene || "").trim(),
                variante: (eg.variante || "").trim()
            };

            parentesLimpos.push({
                codA: codA,
                codB: codB,
                codC: codC,
                parentesco: parentesco,
                sexo: sexo,
                idade: (p.idade !== undefined && p.idade !== null && !isNaN(p.idade)) ? Number(p.idade) : null,
                anoNasc: (p.anoNasc !== undefined && p.anoNasc !== null && !isNaN(p.anoNasc)) ? Number(p.anoNasc) : null,
                estadoVital: estadoVital,
                idadeMorte: (p.idadeMorte !== undefined && p.idadeMorte !== null && !isNaN(p.idadeMorte)) ? Number(p.idadeMorte) : null,
                diags: diagsLimpos,
                history_code: historyCode,
                exameGenetico: exameGeneticoLimpo,
                conflitoLinhagem: conflito
            });
        });

        if (!temProbando) {
            avisos.push('Atenção: Nenhum indivíduo com código A1 (Probando) foi encontrado na lista.');
        }

        // --------------------------------------------------------------------
        // GARANTIA ESTRUTURAL DE 3 GERAÇÕES: SÍNTESE DE PAIS E AVÓS BIOLÓGICOS
        // --------------------------------------------------------------------
        const codigosPresentes = new Set(parentesLimpos.map(p => (p.codA || '').toUpperCase().trim()));
        const ancestraisObrigatorios = [
            { codA: 'B1', codB: 0, codC: 0, parentesco: 'Pai', sexo: 'M', estadoVital: 'Vivo' },
            { codA: 'C1', codB: 0, codC: 0, parentesco: 'Mãe', sexo: 'F', estadoVital: 'Vivo' },
            { codA: 'D1', codB: 0, codC: 0, parentesco: 'Avô Paterno', sexo: 'M', estadoVital: 'Falecido' },
            { codA: 'E1', codB: 0, codC: 0, parentesco: 'Avó Paterna', sexo: 'F', estadoVital: 'Falecido' },
            { codA: 'F1', codB: 0, codC: 0, parentesco: 'Avô Materno', sexo: 'M', estadoVital: 'Falecido' },
            { codA: 'G1', codB: 0, codC: 0, parentesco: 'Avó Materna', sexo: 'F', estadoVital: 'Falecido' }
        ];

        const sintetizados = [];
        const resolverAnc = (typeof resolverDiagnosticoRedcap === "function") ? resolverDiagnosticoRedcap : null;
        ancestraisObrigatorios.forEach(anc => {
            if (!codigosPresentes.has(anc.codA)) {
                parentesLimpos.push({
                    codA: anc.codA,
                    codB: anc.codB,
                    codC: anc.codC,
                    parentesco: anc.parentesco,
                    sexo: anc.sexo,
                    idade: null,
                    anoNasc: null,
                    estadoVital: anc.estadoVital,
                    idadeMorte: null,
                    diags: [resolverAnc ? resolverAnc({ tumor: 'Histórico desconhecido', codigo: 'HIST_DESC', idade: null }, anc.sexo) : { tumor: 'Histórico desconhecido', codigo: 'HIST_DESC', code: 'HIST_DESC', isStatus: true, idade: null, outro: '', outroTexto: '' }],
                    history_code: '0',
                    exameGenetico: { status: 'nao_realizado', gene: '', variante: '' },
                    conflitoLinhagem: null
                });
                sintetizados.push(`${anc.parentesco} (${anc.codA})`);
            }
        });

        if (sintetizados.length > 0) {
            avisos.push(`Inclusão Automática de Ancestrais: Os seguintes membros biológicos obrigatórios não foram explicitados no JSON e foram adicionados com 'Histórico desconhecido' para assegurar a árvore genealógica completa em 3 gerações: ${sintetizados.join(', ')}.`);
        }

        return {
            valido: erros.length === 0,
            erros: erros,
            avisos: avisos,
            parentes: parentesLimpos,
            conflitos: conflitosDetectados
        };
    },

    // ------------------------------------------------------------------------
    // RENDERIZAÇÃO DO PAINEL DE REVISÃO E ALERTAS
    // ------------------------------------------------------------------------
    renderizarResultadoValidacao: function(res) {
        const container = document.getElementById('ia-review-panel');
        if (!container) return;

        container.style.display = 'block';
        this.dadosValidadosAtuais = res;

        // 1. Mensagem de Erros Impeditivos
        const boxErros = document.getElementById('ia-box-erros');
        if (boxErros) {
            if (res.erros.length > 0) {
                boxErros.style.display = 'block';
                boxErros.innerHTML = `
                    <div class="ia-alert-card ia-alert-danger">
                        <strong><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px;"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg> Inconsistências Estruturais Identificadas:</strong>
                        <ul>${res.erros.map(e => `<li>${escapeHTML(e)}</li>`).join('')}</ul>
                    </div>
                `;
            } else {
                boxErros.style.display = 'none';
                boxErros.innerHTML = '';
            }
        }

        // 2. Alertas Clínicos & Ações Rápidas (Interativas)
        const boxAlertas = document.getElementById('ia-box-alertas');
        if (boxAlertas) {
            let cardsHTML = '';

            // 2A. Conflitos de Notação B vs Materno / C vs Paterno
            if (res.conflitos && res.conflitos.length > 0) {
                res.conflitos.forEach(conf => {
                    const isBcomMaterno = conf.tipo === 'B_com_Materno';
                    const parentescoPaterno = conf.parentescoOriginal.replace(/materno/i, 'Paterno').replace(/materna/i, 'Paterna');
                    const parentescoMaterno = conf.parentescoOriginal;

                    cardsHTML += `
                        <div class="ia-alert-card ia-alert-warning" style="border-left: 4px solid #f59e0b;">
                            <div class="ia-alert-header">
                                <span class="ia-alert-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></span>
                                <strong>Conflito de Linhagem Detectado (${escapeHTML(conf.codAOriginal)}):</strong>
                            </div>
                            <p style="margin:4px 0 8px 0;">${escapeHTML(conf.mensagem)}</p>
                            <div class="ia-interactive-actions">
                                <button type="button" class="btn-ia-action-pill" onclick="AssistenteIA.resolverConflitoLinhagem(${conf.idx}, '${isBcomMaterno ? 'paterno' : 'materno'}')">
                                    Corrigir para Ramo ${isBcomMaterno ? 'Paterno' : 'Materno'} (${escapeHTML(parentescoPaterno)})
                                </button>
                                <button type="button" class="btn-ia-action-pill" onclick="AssistenteIA.resolverConflitoLinhagem(${conf.idx}, '${isBcomMaterno ? 'mover_materno' : 'mover_paterno'}')">
                                    Mover para Ramo ${isBcomMaterno ? 'Materno (C)' : 'Paterno (B)'}
                                </button>
                            </div>
                        </div>
                    `;
                });
            }

            // 2B. Demais Alertas Clínicos
            if (res.avisos.length > 0) {
                const avisosFiltrados = res.avisos.filter(av => !av.includes('Conflito na linha'));
                if (avisosFiltrados.length > 0) {
                    cardsHTML += `
                        <div class="ia-alert-card ia-alert-warning">
                            <div class="ia-alert-header">
                                <span class="ia-alert-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></span>
                                <strong>Alertas Clínicos & Observações:</strong>
                            </div>
                            <ul class="ia-alert-list">
                                ${avisosFiltrados.map(av => {
                                    const isPrimaAmbígua = av.toLowerCase().includes('prima') && av.toLowerCase().includes('linhagem');
                                    let botaoAcao = '';
                                    if (isPrimaAmbígua) {
                                        botaoAcao = `
                                            <div class="ia-interactive-actions">
                                                <span style="font-size:12px; font-weight:600; color:var(--text-main);">Deseja posicionar a prima agora?</span>
                                                <button type="button" class="btn-ia-action-pill" onclick="AssistenteIA.resolverAlertaPrima('materna')">+ Alocar como Prima Materna</button>
                                                <button type="button" class="btn-ia-action-pill" onclick="AssistenteIA.resolverAlertaPrima('paterna')">+ Alocar como Prima Paterna</button>
                                            </div>
                                        `;
                                    }
                                    return `<li><div>${escapeHTML(av)}</div>${botaoAcao}</li>`;
                                }).join('')}
                            </ul>
                        </div>
                    `;
                }
            }

            if (cardsHTML) {
                boxAlertas.style.display = 'block';
                boxAlertas.innerHTML = cardsHTML;
            } else {
                boxAlertas.style.display = 'none';
                boxAlertas.innerHTML = '';
            }
        }

        // 3. Tabela Resumo dos Familiares Extraídos
        const tbody = document.getElementById('ia-tbody-preview');
        const contagemEl = document.getElementById('ia-count-preview');
        if (contagemEl) {
            contagemEl.textContent = `${res.parentes.length} familiar(es) validado(s)`;
        }

        if (tbody) {
            tbody.innerHTML = res.parentes.map((p, idx) => {
                // Diagnósticos
                const diagsHtml = p.diags.map(d => {
                    if (d.tumor === "Sem histórico") {
                        return `<span class="badge-diag-preview badge-diag-higido">Hígido</span>`;
                    }
                    if (d.tumor === "Histórico desconhecido") {
                        return `<span class="badge-diag-preview badge-diag-higido" style="background:rgba(203,213,225,0.4);">Hist. Desconhecido</span>`;
                    }
                    return `<span class="badge-diag-preview badge-diag-tumor">${escapeHTML(d.tumor)} ${d.idade ? `(${d.idade}a)` : ''}</span>`;
                }).join(' ');

                // Teste Genético
                let genHtml = '<span style="color:var(--text-muted); font-size:11px;">Não realizado</span>';
                if (p.exameGenetico && p.exameGenetico.status === 'positivo') {
                    genHtml = `<span class="pill-exame-gen pill-gen-positivo">+ ${escapeHTML(p.exameGenetico.gene)}</span>`;
                } else if (p.exameGenetico && p.exameGenetico.status === 'negativo') {
                    genHtml = `<span class="pill-exame-gen pill-gen-negativo">- ${escapeHTML(p.exameGenetico.gene)}</span>`;
                } else if (p.exameGenetico && p.exameGenetico.status === 'vus') {
                    genHtml = `<span class="pill-exame-gen pill-gen-vus">VUS ${escapeHTML(p.exameGenetico.gene)}</span>`;
                }

                // Estado vital e idade
                const idadeStr = p.estadoVital === "Falecido" 
                    ? `<span style="color:var(--danger, #ef4444); font-weight:600;">✝ Falecido ${p.idadeMorte ? `(${p.idadeMorte}a)` : ''}</span>`
                    : `<span>${p.idade ? `${p.idade} anos` : 'Vivo'}</span>`;

                return `
                    <tr>
                        <td style="font-weight:700; font-family:monospace; color:var(--accent);">${escapeHTML(p.codA)}.${p.codB}.${p.codC}</td>
                        <td style="font-weight:600;">${escapeHTML(p.parentesco)}</td>
                        <td>${p.sexo === 'M' ? '<span class="badge-sexo badge-sexo-m">M</span>' : (p.sexo === 'I' ? '<span class="badge-sexo badge-sexo-i" title="Sexo Indeterminado (Losango)">I</span>' : '<span class="badge-sexo badge-sexo-f">F</span>')}</td>
                        <td>${idadeStr}</td>
                        <td>${diagsHtml}</td>
                        <td>${genHtml}</td>
                    </tr>
                `;
            }).join('');
        }

        // Habilita / Desabilita o botão de aplicar
        const btnAplicar = document.getElementById('btn-ia-aplicar-tabela');
        if (btnAplicar) {
            btnAplicar.disabled = !res.valido;
        }

        // Rola suavemente até a revisão
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },

    limparValidacaoUI: function() {
        const container = document.getElementById('ia-review-panel');
        if (container) container.style.display = 'none';
        this.dadosValidadosAtuais = null;
    },

    // ------------------------------------------------------------------------
    // RESOLUÇÃO DE CONFLITO: CÓDIGO B VS MATERNO / C VS PATERNO
    // ------------------------------------------------------------------------
    resolverConflitoLinhagem: function(idx, acao) {
        if (!this.dadosValidadosAtuais || !this.dadosValidadosAtuais.parentes) return;
        const p = this.dadosValidadosAtuais.parentes[idx];
        if (!p) return;

        if (acao === 'paterno') {
            // Mantém codA (ex: B2), corrige parentesco para Paterno
            p.parentesco = p.parentesco.replace(/materno/i, 'Paterno').replace(/materna/i, 'Paterna');
            p.conflitoLinhagem = null;
        } else if (acao === 'mover_materno') {
            // Move de B para C: encontra o maior número de C existente
            let maiorC = 1;
            this.dadosValidadosAtuais.parentes.forEach(par => {
                const match = (par.codA || "").match(/^C(\d+)/i);
                if (match) {
                    const num = parseInt(match[1], 10);
                    if (num > maiorC) maiorC = num;
                }
            });
            p.codA = `C${maiorC + 1}`;
            p.conflitoLinhagem = null;
        } else if (acao === 'materno') {
            // Mantém codA (ex: C2), corrige parentesco para Materno
            p.parentesco = p.parentesco.replace(/paterno/i, 'Materno').replace(/paterna/i, 'Materna');
            p.conflitoLinhagem = null;
        } else if (acao === 'mover_paterno') {
            // Move de C para B: encontra o maior número de B existente
            let maiorB = 1;
            this.dadosValidadosAtuais.parentes.forEach(par => {
                const match = (par.codA || "").match(/^B(\d+)/i);
                if (match) {
                    const num = parseInt(match[1], 10);
                    if (num > maiorB) maiorB = num;
                }
            });
            p.codA = `B${maiorB + 1}`;
            p.conflitoLinhagem = null;
        }

        // Revalida a lista atualizada
        const novoRes = this.validarClinicamenteJSON({
            parentes: this.dadosValidadosAtuais.parentes,
            alertas: this.dadosValidadosAtuais.avisos.filter(a => !a.includes('Conflito na linha'))
        });
        this.renderizarResultadoValidacao(novoRes);
    },

    // ------------------------------------------------------------------------
    // RESOLUÇÃO DE ALERTA: INSERÇÃO ASSISTIDA DE PRIMA AMBÍGUA
    // ------------------------------------------------------------------------
    resolverAlertaPrima: function(linhagem) {
        if (!this.dadosValidadosAtuais || !this.dadosValidadosAtuais.parentes) return;

        const codTronco = (linhagem === 'materna') ? 'C2' : 'B2';
        const labelTronco = (linhagem === 'materna') ? 'Tia Materna 1' : 'Tio Paterno 1';
        const labelPrima = (linhagem === 'materna') ? 'Prima Materna' : 'Prima Paterna';

        // Verifica se o tio/tia já existe, se não, adiciona
        const existeTronco = this.dadosValidadosAtuais.parentes.some(p => p.codA === codTronco && p.codB === 0);
        if (!existeTronco) {
            this.dadosValidadosAtuais.parentes.push({
                codA: codTronco,
                codB: 0,
                codC: 0,
                parentesco: labelTronco,
                sexo: (linhagem === 'materna') ? 'F' : 'M',
                idade: null,
                anoNasc: null,
                estadoVital: "Vivo",
                idadeMorte: null,
                diags: [{ tumor: "Sem histórico", idade: null }],
                exameGenetico: { status: "nao_realizado", gene: "", variante: "" }
            });
        }

        // Adiciona a prima
        this.dadosValidadosAtuais.parentes.push({
            codA: codTronco,
            codB: 1,
            codC: 0,
            parentesco: labelPrima,
            sexo: 'F',
            idade: 35,
            anoNasc: new Date().getFullYear() - 35,
            estadoVital: "Vivo",
            idadeMorte: null,
            diags: [{ tumor: "Câncer de Colo de Útero", idade: 35 }],
            exameGenetico: { status: "nao_realizado", gene: "", variante: "" }
        });

        // Remove o aviso correspondente
        this.dadosValidadosAtuais.avisos = this.dadosValidadosAtuais.avisos.filter(a => !a.toLowerCase().includes('prima'));
        this.dadosValidadosAtuais.avisos.push(`[Alocada] Prima alocada com sucesso na linhagem ${linhagem} (${codTronco}.1.0) com Câncer de Colo de Útero (35 anos).`);

        // Re-renderiza o painel
        this.renderizarResultadoValidacao(this.dadosValidadosAtuais);
    },

    // ------------------------------------------------------------------------
    // INJEÇÃO NA TABELA OFICIAL E NAVEGAÇÃO
    // ------------------------------------------------------------------------
    aplicarNaTabelaOficial: function() {
        if (!this.dadosValidadosAtuais || !this.dadosValidadosAtuais.valido) {
            alert('Não há dados validados para aplicar.');
            return;
        }

        const confirmacao = confirm(
            `Deseja aplicar os ${this.dadosValidadosAtuais.parentes.length} familiares extraídos na tabela oficial?\n\nIsso atualizará os dados ativos e reconstruirá o heredograma clínico.`
        );

        if (!confirmacao) return;

        // Injeta os parentes validados no motor TabelaParentes
        if (window.TabelaParentes) {
            window.TabelaParentes.parentes = JSON.parse(JSON.stringify(this.dadosValidadosAtuais.parentes));
            window.TabelaParentes.renderizarTabela();
            window.TabelaParentes.sincronizarHeredograma();

            // Mensagem de sucesso
            alert('Árvore genealógica importada com sucesso! Redirecionando para a tabela de parentes...');

            // Transição para a aba Tabela de Parentes
            window.TabelaParentes.voltarParaTabela();
        } else {
            alert('Erro: Motor TabelaParentes não encontrado no ambiente.');
        }
    },

    // ------------------------------------------------------------------------
    // UTILITÁRIOS DE EXPORTAÇÃO E DEBUG (ETAPA 3)
    // ------------------------------------------------------------------------
    gerarObjetoDebug: function() {
        const txtAnamnese = document.getElementById('ia-prontuario-input');
        const txtJson = document.getElementById('ia-json-input');
        return {
            timestamp: new Date().toISOString(),
            versaoValidador: "V4.3 (Suporte a Sexo I, Prompt V6 e Síntese de Ancestrais)",
            resultadoValidacao: this.dadosValidadosAtuais || null,
            anamneseInput: txtAnamnese ? txtAnamnese.value : "",
            jsonInputRaw: txtJson ? txtJson.value : ""
        };
    },

    copiarRelatorioDebug: function() {
        const obj = this.gerarObjetoDebug();
        const texto = JSON.stringify(obj, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(texto).then(() => {
                alert('Diagnóstico de validação copiado para a área de transferência com sucesso.');
            }).catch(() => {
                prompt('Copie o relatório de debug abaixo (Ctrl+C):', texto);
            });
        } else {
            prompt('Copie o relatório de debug abaixo (Ctrl+C):', texto);
        }
    },

    baixarRelatorioDebug: function() {
        const obj = this.gerarObjetoDebug();
        const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `debug_etapa3_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '_')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // ------------------------------------------------------------------------
    // GERENCIAMENTO DA API DE IA (GEMINI / OLLAMA) & MODAL DE CONFIGURAÇÃO
    // ------------------------------------------------------------------------
    alternarProvedorUI: function(provedor) {
        const secGemini = document.getElementById('secao-cfg-gemini');
        const secOllama = document.getElementById('secao-cfg-ollama');
        const btnRemover = document.getElementById('btn-remover-api-key');

        if (provedor === 'ollama') {
            if (secGemini) secGemini.style.display = 'none';
            if (secOllama) secOllama.style.display = 'block';
            if (btnRemover) btnRemover.style.display = 'none';
        } else {
            if (secGemini) secGemini.style.display = 'block';
            if (secOllama) secOllama.style.display = 'none';
            if (btnRemover) btnRemover.style.display = 'inline-block';
        }
        this.limparFeedbackAPI();
    },

    abrirModalConfigAPI: function() {
        const modal = document.getElementById('modal-config-api');
        if (!modal) return;

        const provedor = GerenciadorGeminiAPI.obterProvedor();
        const radGemini = document.getElementById('cfg-provider-gemini');
        const radOllama = document.getElementById('cfg-provider-ollama');
        if (provedor === 'ollama') {
            if (radOllama) radOllama.checked = true;
            this.alternarProvedorUI('ollama');
        } else {
            if (radGemini) radGemini.checked = true;
            this.alternarProvedorUI('gemini');
        }

        const inKey = document.getElementById('cfg-gemini-api-key');
        const selMod = document.getElementById('cfg-gemini-model');
        const btnVis = document.getElementById('btn-toggle-api-key-vis');

        if (inKey) {
            inKey.value = GerenciadorGeminiAPI.obterChave();
            inKey.type = 'password';
        }
        if (btnVis) {
            btnVis.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
        }
        if (selMod) {
            selMod.value = GerenciadorGeminiAPI.obterModelo();
        }

        const inOllamaUrl = document.getElementById('cfg-ollama-url');
        const selOllamaMod = document.getElementById('cfg-ollama-model');
        if (inOllamaUrl) inOllamaUrl.value = GerenciadorGeminiAPI.obterOllamaUrl();
        if (selOllamaMod) selOllamaMod.value = GerenciadorGeminiAPI.obterOllamaModelo();

        this.limparFeedbackAPI();
        modal.classList.add('active');
        if (provedor === 'gemini' && inKey) inKey.focus();
    },

    fecharModalConfigAPI: function() {
        const modal = document.getElementById('modal-config-api');
        if (modal) modal.classList.remove('active');
        this.limparFeedbackAPI();
        this.atualizarStatusUIAPI();
    },

    toggleVisibilidadeChave: function() {
        const inKey = document.getElementById('cfg-gemini-api-key');
        const btnVis = document.getElementById('btn-toggle-api-key-vis');
        if (!inKey) return;

        if (inKey.type === 'password') {
            inKey.type = 'text';
            if (btnVis) btnVis.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';
        } else {
            inKey.type = 'password';
            if (btnVis) btnVis.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
        }
    },

    exibirFeedbackAPI: function(tipo, mensagem) {
        const fb = document.getElementById('cfg-api-feedback');
        if (!fb) return;
        fb.style.display = 'block';
        fb.className = `cfg-api-feedback-box cfg-feedback-${tipo}`;
        fb.innerHTML = mensagem;
    },

    limparFeedbackAPI: function() {
        const fb = document.getElementById('cfg-api-feedback');
        if (!fb) return;
        fb.style.display = 'none';
        fb.className = 'cfg-api-feedback-box';
        fb.innerHTML = '';
    },

    salvarConfiguracaoAPI: function() {
        const radOllama = document.getElementById('cfg-provider-ollama');
        const provedor = (radOllama && radOllama.checked) ? 'ollama' : 'gemini';
        GerenciadorGeminiAPI.salvarProvedor(provedor);

        if (provedor === 'ollama') {
            const inOllamaUrl = document.getElementById('cfg-ollama-url');
            const selOllamaMod = document.getElementById('cfg-ollama-model');
            const url = inOllamaUrl ? inOllamaUrl.value.trim() : 'http://localhost:11434';
            const mod = selOllamaMod ? selOllamaMod.value : 'qwen2.5:7b';

            GerenciadorGeminiAPI.salvarOllamaUrl(url);
            GerenciadorGeminiAPI.salvarOllamaModelo(mod);
            this.atualizarStatusUIAPI();
            this.exibirFeedbackAPI('success', `<strong>Configuração do Ollama salva:</strong> Modelo <em>${mod}</em> (${url}).`);

            setTimeout(() => {
                this.fecharModalConfigAPI();
            }, 1200);
            return;
        }

        const inKey = document.getElementById('cfg-gemini-api-key');
        const selMod = document.getElementById('cfg-gemini-model');

        const chave = inKey ? inKey.value.trim() : '';
        const modelo = selMod ? selMod.value : GerenciadorGeminiAPI.DEFAULT_MODEL;

        if (!chave) {
            this.exibirFeedbackAPI('warning', 'Insira uma chave de API válida ou selecione o provedor Ollama Local.');
            return;
        }

        GerenciadorGeminiAPI.salvarChave(chave);
        GerenciadorGeminiAPI.salvarModelo(modelo);
        this.atualizarStatusUIAPI();
        this.exibirFeedbackAPI('success', '<strong>Configuração salva:</strong> A chave de API foi armazenada no navegador com sucesso.');

        setTimeout(() => {
            this.fecharModalConfigAPI();
        }, 1200);
    },

    removerChaveAPI: function() {
        const chaveAtual = GerenciadorGeminiAPI.obterChave();
        if (!chaveAtual) {
            this.exibirFeedbackAPI('warning', 'Nenhuma chave de API salva para remover.');
            return;
        }

        if (!confirm('Deseja realmente remover a chave de API salva neste navegador?')) {
            return;
        }

        GerenciadorGeminiAPI.removerChave();
        const inKey = document.getElementById('cfg-gemini-api-key');
        if (inKey) inKey.value = '';

        this.atualizarStatusUIAPI();
        this.exibirFeedbackAPI('warning', '<strong>Chave removida.</strong> Para processamento automático via Gemini, configure uma nova chave.');
    },

    testarConexaoAPI: async function() {
        const radOllama = document.getElementById('cfg-provider-ollama');
        const provedor = (radOllama && radOllama.checked) ? 'ollama' : 'gemini';
        const btnTestar = document.getElementById('btn-testar-conexao-api');
        const originalText = btnTestar ? btnTestar.innerHTML : 'Testar Conexão';

        if (provedor === 'ollama') {
            const inOllamaUrl = document.getElementById('cfg-ollama-url');
            const selOllamaMod = document.getElementById('cfg-ollama-model');
            const url = inOllamaUrl ? inOllamaUrl.value.trim() : 'http://localhost:11434';
            const mod = selOllamaMod ? selOllamaMod.value : 'qwen2.5:7b';

            try {
                if (btnTestar) {
                    btnTestar.disabled = true;
                    btnTestar.innerHTML = 'Testando Conexão...';
                }
                this.exibirFeedbackAPI('warning', `Conectando ao serviço Ollama (${url})...`);
                const res = await GerenciadorGeminiAPI.testarConexaoOllama(url, mod);
                const listaModelos = res.modelos && res.modelos.length > 0 ? ` (Modelos detectados: ${res.modelos.join(', ')})` : '';
                this.exibirFeedbackAPI('success', `<strong>Ollama conectado com sucesso:</strong> Servidor ativo em ${url}.${listaModelos}`);
            } catch (err) {
                this.exibirFeedbackAPI('danger', `<strong>Ollama inacessível:</strong> ${err.message}<br><small style="margin-top:6px; display:block;">Para testar localmente: Baixe o Ollama em <a href="https://ollama.com" target="_blank" style="color:var(--accent);">ollama.com</a> e execute <code>ollama run qwen2.5:7b</code> no terminal.</small>`);
            } finally {
                if (btnTestar) {
                    btnTestar.disabled = false;
                    btnTestar.innerHTML = originalText;
                }
            }
            return;
        }

        const inKey = document.getElementById('cfg-gemini-api-key');
        const selMod = document.getElementById('cfg-gemini-model');

        const chave = inKey ? inKey.value.trim() : '';
        const modelo = selMod ? selMod.value : 'gemini-3.8-flash';

        if (!chave) {
            this.exibirFeedbackAPI('warning', 'Insira uma chave de API antes de testar a conexão.');
            if (inKey) inKey.focus();
            return;
        }

        try {
            if (btnTestar) {
                btnTestar.disabled = true;
                btnTestar.innerHTML = 'Testando Conexão...';
            }
            this.exibirFeedbackAPI('warning', `Conectando à API do Google Gemini (${modelo})... Aguarde.`);

            const resConexao = await GerenciadorGeminiAPI.testarConexao(chave, modelo);

            if (resConexao && resConexao.autoAjustado) {
                if (selMod) selMod.value = resConexao.modelUtilizado;
                this.atualizarStatusUIAPI();
                this.exibirFeedbackAPI('success', `<strong>Conexão bem sucedida:</strong> O modelo <em>${resConexao.modeloAnterior}</em> foi atualizado para a versão ativa <strong>${resConexao.modelUtilizado}</strong>.`);
            } else {
                this.exibirFeedbackAPI('success', `<strong>Conexão bem sucedida:</strong> A API do Google Gemini (${modelo}) respondeu perfeitamente.`);
            }
        } catch (err) {
            console.error('Falha no teste de conexão da API:', err);
            this.exibirFeedbackAPI('danger', `<strong>Falha na conexão:</strong> ${err.message}`);
        } finally {
            if (btnTestar) {
                btnTestar.disabled = false;
                btnTestar.innerHTML = originalText;
            }
        }
    },

    atualizarStatusUIAPI: function() {
        const dot = document.getElementById('ia-api-status-dot');
        const label = document.getElementById('ia-api-status-label');
        const btn = document.getElementById('btn-ia-abrir-config-api');

        const provedor = GerenciadorGeminiAPI.obterProvedor();
        const conectado = GerenciadorGeminiAPI.estaConfigurado();

        if (dot) {
            if (conectado) {
                dot.className = 'ia-status-dot status-connected';
            } else {
                dot.className = 'ia-status-dot status-disconnected';
            }
        }

        if (label) {
            if (provedor === 'ollama') {
                const mod = GerenciadorGeminiAPI.obterOllamaModelo();
                label.textContent = `Ollama: ${mod}`;
            } else if (conectado) {
                const modelo = GerenciadorGeminiAPI.obterModelo();
                let nomeAmigavel = 'Gemini Conectado';
                if (modelo.includes('3.8-flash')) nomeAmigavel = 'Gemini 3.8 Flash';
                else if (modelo.includes('3.6-flash')) nomeAmigavel = 'Gemini 3.6 Flash';
                else if (modelo.includes('3.5-flash-lite')) nomeAmigavel = 'Gemini 3.5 Lite';
                else if (modelo.includes('3.1-flash-lite')) nomeAmigavel = 'Gemini 3.1 Lite';
                else if (modelo.includes('3-flash-preview')) nomeAmigavel = 'Gemini 3 Preview';
                else if (modelo.includes('4-hydrogen')) nomeAmigavel = 'Gemini 4 Hydrogen';
                label.textContent = nomeAmigavel;
            } else {
                label.textContent = 'Configurar IA';
            }
        }

        if (btn) {
            if (provedor === 'ollama') {
                const mod = GerenciadorGeminiAPI.obterOllamaModelo();
                btn.title = `Ollama Local Conectado (${mod}). Clique para alterar configurações.`;
            } else {
                const modelo = GerenciadorGeminiAPI.obterModelo();
                btn.title = conectado
                    ? `Google Gemini Conectado (${modelo}). Clique para alterar configurações.`
                    : 'Chave do Google Gemini não configurada. Clique para configurar.';
            }
        }
    },

    // ------------------------------------------------------------------------
    // FLUXO AUTOMÁTICO 1-CLIQUE: ANAMNESE -> LGPD -> GEMINI API -> VALIDAÇÃO
    // ------------------------------------------------------------------------
    executarProcessamentoAPI: async function() {
        const txtArea = document.getElementById('ia-prontuario-input');
        const prontuario = txtArea ? txtArea.value.trim() : '';

        if (!prontuario) {
            alert('Por favor, selecione ou cole o texto da anamnese oncológica antes de processar.');
            if (txtArea) txtArea.focus();
            return;
        }

        if (!GerenciadorGeminiAPI.estaConfigurado()) {
            const prov = GerenciadorGeminiAPI.obterProvedor();
            if (prov === 'ollama') {
                alert('O serviço Ollama Local não está configurado ou acessível.\n\nPor favor, verifique as configurações da Inteligência Artificial.');
            } else {
                alert('A chave da API de Inteligência Artificial não está configurada.\n\nPor favor, insira sua chave nas configurações para permitir o processamento automatizado.');
            }
            this.abrirModalConfigAPI();
            return;
        }

        // Higieniza silenciosamente identificadores cadastrais duros em segundo plano (sem badges ou avisos)
        const prontuarioHigienizado = this.higienizarTextoSilencioso(prontuario);

        const btnExecutar = document.getElementById('btn-ia-executar-api');
        const spinner = document.getElementById('ia-api-loading-spinner');
        const labelTexto = btnExecutar ? (btnExecutar.querySelector('.btn-ia-action-text') || btnExecutar.querySelector('.btn-ia-magic-text')) : null;
        const originalText = labelTexto ? labelTexto.textContent : 'Processar História Familiar';

        try {
            if (btnExecutar) btnExecutar.disabled = true;
            if (spinner) spinner.style.display = 'inline-block';
            const prov = GerenciadorGeminiAPI.obterProvedor();
            if (labelTexto) {
                labelTexto.textContent = prov === 'ollama' ? 'Processando (Ollama)...' : 'Processando (IA)...';
            }

            // Chamada direta à API / Motor de IA
            const jsonRetornado = await GerenciadorGeminiAPI.chamarAPI(prontuarioHigienizado);

            // Popula a Etapa 2 automaticamente
            const inJson = document.getElementById('ia-json-input');
            if (inJson) {
                inJson.value = jsonRetornado;
            }

            // Dispara a validação clínica da Etapa 3
            this.processarEntradaJSON();

            // Rola suavemente para a área de conferência da Etapa 3
            const reviewPanel = document.getElementById('ia-review-panel');
            if (reviewPanel) {
                reviewPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        } catch (err) {
            console.error('Erro na chamada da API:', err);
            alert(`Erro no processamento com a Inteligência Artificial:\n\n${err.message}\n\nVocê também pode copiar o prompt com o botão "Copiar Prompt Estruturado" e colar na sua IA de preferência.`);
        } finally {
            if (btnExecutar) btnExecutar.disabled = false;
            if (spinner) spinner.style.display = 'none';
            if (labelTexto) labelTexto.textContent = originalText;
        }
    }
};

// Inicializa quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', () => {
    AssistenteIA.init();
});
