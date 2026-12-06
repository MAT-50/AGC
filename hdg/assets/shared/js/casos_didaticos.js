/**
 * AGC Analytics — Casos Clínicos Didáticos e Gerador Aleatório de Estresse
 * Fonte Canônica Única (shared/js/casos_didaticos.js)
 * Depende de: shared/js/catalogo_clinico.js
 */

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

if (typeof window !== 'undefined') {
    window.CASOS_DIDATICOS = CASOS_DIDATICOS;
    window.GeradorCasosAleatorios = GeradorCasosAleatorios;
}
