/**
 * AGC Analytics — Contratos Canônicos REDCap (Gerado automaticamente de shared/schemas/redcap_contracts.json)
 * NÃO EDITE ESTE ARQUIVO MANUALMENTE — edite shared/schemas/redcap_contracts.json e execute o compilador.
 */
(function(global) {
    'use strict';
    global.AGC_REDCAP_CONTRACTS = Object.freeze({
    "schema_version": "1.0",
    "description": "Contratos canônicos do projeto REDCap AGC - ativo (FMRP-USP) compartilhados entre JS e PHP no ecossistema Antigravity.",
    "redcap": {
        "project_id": 3547,
        "project_name": "AGC - ativo",
        "api_url": "https://redcap.fmrp.usp.br/api/",
        "proxy_timeout_seconds": 30,
        "maintenance_window_brt": "00:00-01:15",
        "safe_batch_concurrency": 2
    },
    "instrumentos": {
        "clinicos_hf_10": [
            "identificao",
            "exame_molecular",
            "histria_pessoal",
            "hf_pais_e_avs",
            "hf_primeiro_grau",
            "hf_segundo_grau_comuns",
            "hf_segundo_grau_maternos",
            "hf_segundo_grau_paternos",
            "hf_terceiro_grau_comuns",
            "hf_terceiro_grau_maternos_e_paternos"
        ],
        "hf_7": [
            "hf_pais_e_avs",
            "hf_primeiro_grau",
            "hf_segundo_grau_comuns",
            "hf_segundo_grau_maternos",
            "hf_segundo_grau_paternos",
            "hf_terceiro_grau_comuns",
            "hf_terceiro_grau_maternos_e_paternos"
        ],
        "derivados": [
            "critrios_de_testagem",
            "diagnsticos_sistema",
            "demografia",
            "tumores_e_leses"
        ],
        "recalculo_cirurgico": [
            "identificao",
            "critrios_de_testagem"
        ],
        "main_forms_status_default": [
            "identificao",
            "demografia",
            "exame_molecular",
            "histria_pessoal",
            "tumores_e_leses",
            "critrios_de_testagem",
            "hf_pais_e_avs"
        ]
    },
    "prefixos_assimetricos": {
        "son": {
            "histPrefix": "son",
            "tumorPrefix": "sons",
            "label": "Filho",
            "sexo": "M",
            "form": "hf_primeiro_grau"
        },
        "b_g_son": {
            "histPrefix": "b_g_son",
            "tumorPrefix": "g_son",
            "label": "Neto",
            "sexo": "M",
            "form": "hf_segundo_grau_comuns"
        },
        "b_g_dghtr": {
            "histPrefix": "b_g_dghtr",
            "tumorPrefix": "g_dghtr",
            "label": "Neta",
            "sexo": "F",
            "form": "hf_segundo_grau_comuns"
        }
    },
    "grupos_dinamicos_hf": [
        {
            "grupo": "bro",
            "form": "hf_primeiro_grau",
            "prefixo": "bro",
            "histPrefix": "bro",
            "countField": "f_bro",
            "checkField": "fam_mem1",
            "checkVal": "1",
            "checkLabel": "1, Full brothers",
            "famMemGen": "1",
            "rotulo": "Irmão"
        },
        {
            "grupo": "sis",
            "form": "hf_primeiro_grau",
            "prefixo": "sis",
            "histPrefix": "sis",
            "countField": "f_sis",
            "checkField": "fam_mem1",
            "checkVal": "0",
            "checkLabel": "0, Full sisters",
            "famMemGen": "0",
            "rotulo": "Irmã"
        },
        {
            "grupo": "son",
            "form": "hf_primeiro_grau",
            "prefixo": "sons",
            "histPrefix": "son",
            "countField": "b_sons",
            "checkField": "fam_mem1",
            "checkVal": "7",
            "checkLabel": "7, Blood-related sons",
            "famMemGen": "7",
            "rotulo": "Filho"
        },
        {
            "grupo": "dghtr",
            "form": "hf_primeiro_grau",
            "prefixo": "dghtr",
            "histPrefix": "dghtr",
            "countField": "b_dghtr",
            "checkField": "fam_mem1",
            "checkVal": "6",
            "checkLabel": "6, Blood-related daughters",
            "famMemGen": "6",
            "rotulo": "Filha"
        },
        {
            "grupo": "b_g_son",
            "form": "hf_segundo_grau_comuns",
            "prefixo": "g_son",
            "histPrefix": "b_g_son",
            "countField": "b_g_sons",
            "checkField": "fam_mem2",
            "checkVal": "13",
            "checkLabel": "13, Grandsons",
            "famMemGen": "13",
            "rotulo": "Neto"
        },
        {
            "grupo": "b_g_dghtr",
            "form": "hf_segundo_grau_comuns",
            "prefixo": "g_dghtr",
            "histPrefix": "b_g_dghtr",
            "countField": "b_g_dghtr",
            "checkField": "fam_mem2",
            "checkVal": "12",
            "checkLabel": "12, Granddaughters",
            "famMemGen": "12",
            "rotulo": "Neta"
        },
        {
            "grupo": "mnephew",
            "form": "hf_segundo_grau_comuns",
            "prefixo": "mnephew",
            "histPrefix": "mnephew",
            "countField": "m_nephews",
            "checkField": "fam_mem2",
            "checkVal": "15",
            "checkLabel": "15, Nephews",
            "famMemGen": "15",
            "rotulo": "Sobrinho"
        },
        {
            "grupo": "mniece",
            "form": "hf_segundo_grau_comuns",
            "prefixo": "mniece",
            "histPrefix": "mniece",
            "countField": "m_nieces",
            "checkField": "fam_mem2",
            "checkVal": "14",
            "checkLabel": "14, Nieces",
            "famMemGen": "14",
            "rotulo": "Sobrinha"
        },
        {
            "grupo": "p_h_bro",
            "form": "hf_segundo_grau_paternos",
            "prefixo": "p_h_bro",
            "histPrefix": "p_h_bro",
            "countField": "p_h_bro",
            "checkField": "fam_mem3",
            "checkVal": "11",
            "checkLabel": "11, Paternal Half Brothers",
            "famMemGen": "11",
            "rotulo": "Meio-Irmão Paterno"
        },
        {
            "grupo": "p_h_sis",
            "form": "hf_segundo_grau_paternos",
            "prefixo": "p_h_sis",
            "histPrefix": "p_h_sis",
            "countField": "p_h_sis",
            "countPrefix": "p_h_sis",
            "checkField": "fam_mem3",
            "checkVal": "10",
            "checkLabel": "10, Paternal Half Sisters",
            "famMemGen": "10",
            "rotulo": "Meia-Irmã Paterna"
        },
        {
            "grupo": "puncle",
            "form": "hf_segundo_grau_paternos",
            "prefixo": "puncle",
            "histPrefix": "puncle",
            "countField": "p_uncles",
            "checkField": "fam_mem3",
            "checkVal": "9",
            "checkLabel": "9, Paternal uncles",
            "famMemGen": "9",
            "rotulo": "Tio Paterno"
        },
        {
            "grupo": "paunt",
            "form": "hf_segundo_grau_paternos",
            "prefixo": "paunt",
            "histPrefix": "paunt",
            "countField": "p_aunts",
            "checkField": "fam_mem3",
            "checkVal": "8",
            "checkLabel": "8, Paternal aunts",
            "famMemGen": "8",
            "rotulo": "Tia Paterna"
        },
        {
            "grupo": "m_h_bro",
            "form": "hf_segundo_grau_maternos",
            "prefixo": "m_h_bro",
            "histPrefix": "m_h_bro",
            "countField": "m_h_bro",
            "checkField": "fam_mem4",
            "checkVal": "3",
            "checkLabel": "3, Maternal Half Brothers",
            "famMemGen": "3",
            "rotulo": "Meio-Irmão Materno"
        },
        {
            "grupo": "m_h_sis",
            "form": "hf_segundo_grau_maternos",
            "prefixo": "m_h_sis",
            "histPrefix": "m_h_sis",
            "countField": "m_h_sis",
            "checkField": "fam_mem4",
            "checkVal": "2",
            "checkLabel": "2, Maternal Half Sisters",
            "famMemGen": "2",
            "rotulo": "Meia-Irmã Materna"
        },
        {
            "grupo": "muncle",
            "form": "hf_segundo_grau_maternos",
            "prefixo": "muncle",
            "histPrefix": "muncle",
            "countField": "m_uncles",
            "checkField": "fam_mem4",
            "checkVal": "5",
            "checkLabel": "5, Maternal uncles",
            "famMemGen": "5",
            "rotulo": "Tio Materno"
        },
        {
            "grupo": "maunt",
            "form": "hf_segundo_grau_maternos",
            "prefixo": "maunt",
            "histPrefix": "maunt",
            "countField": "m_aunts",
            "checkField": "fam_mem4",
            "checkVal": "4",
            "checkLabel": "4, Maternal aunts",
            "famMemGen": "4",
            "rotulo": "Tia Materna"
        },
        {
            "grupo": "gg_sons",
            "form": "hf_terceiro_grau_comuns",
            "prefixo": "gg_sons",
            "histPrefix": "gg_sons",
            "countField": "gg_sons",
            "checkField": "fam_mem_third1",
            "checkVal": "1",
            "checkLabel": "1, Great-grandson or Grandnephew",
            "rotulo": "Bisneto / Sobrinho-Neto"
        },
        {
            "grupo": "gg_dghtr",
            "form": "hf_terceiro_grau_comuns",
            "prefixo": "gg_dghtr",
            "histPrefix": "gg_dghtr",
            "countField": "gg_dghtr",
            "checkField": "fam_mem_third1",
            "checkVal": "0",
            "checkLabel": "0, Great-granddaughter or Grandniece",
            "rotulo": "Bisneta / Sobrinha-Neta"
        },
        {
            "grupo": "d3_p_male",
            "form": "hf_terceiro_grau_maternos_e_paternos",
            "prefixo": "d3_p_male",
            "histPrefix": "d3_p_male",
            "countField": "d3_p_male",
            "checkField": "fam_mem_third2",
            "checkVal": "5",
            "checkLabel": "5, Third-degree paternal male relative",
            "rotulo": "Parente Masculino de 3º Grau Paterno"
        },
        {
            "grupo": "d3_p_female",
            "form": "hf_terceiro_grau_maternos_e_paternos",
            "prefixo": "d3_p_female",
            "histPrefix": "d3_p_female",
            "countField": "d3_p_female",
            "checkField": "fam_mem_third2",
            "checkVal": "4",
            "checkLabel": "4, Third-degree paternal female relative",
            "rotulo": "Parente Feminino de 3º Grau Paterno"
        },
        {
            "grupo": "d3_m_male",
            "form": "hf_terceiro_grau_maternos_e_paternos",
            "prefixo": "d3_m_male",
            "histPrefix": "d3_m_male",
            "countField": "d3_m_male",
            "checkField": "fam_mem_third2",
            "checkVal": "3",
            "checkLabel": "3, Third-degree maternal male relative",
            "rotulo": "Parente Masculino de 3º Grau Materno"
        },
        {
            "grupo": "d3_m_female",
            "form": "hf_terceiro_grau_maternos_e_paternos",
            "prefixo": "d3_m_female",
            "histPrefix": "d3_m_female",
            "countField": "d3_m_female",
            "checkField": "fam_mem_third2",
            "checkVal": "2",
            "checkLabel": "2, Third-degree maternal female relative",
            "rotulo": "Parente Feminino de 3º Grau Materno"
        }
    ],
    "codigo_outro_cancer": "10",
    "tumores_hf_feminino": [
        {
            "code": "HIST_DESC",
            "label": "Histórico desconhecido",
            "en": "Don't know",
            "isStatus": true,
            "historyCode": "0"
        },
        {
            "code": "SEM_HIST",
            "label": "Sem histórico",
            "en": "None listed",
            "isStatus": true,
            "historyCode": "1"
        },
        {
            "code": "0",
            "label": "Câncer de Endométrio",
            "en": "Endometrial cancer",
            "hfLabel": "Câncer de endométrio"
        },
        {
            "code": "1",
            "label": "Câncer de Pulmão",
            "en": "Lung cancer",
            "hfLabel": "Câncer de pulmão"
        },
        {
            "code": "2",
            "label": "Melanoma",
            "en": "Melanoma",
            "hfLabel": "Melanoma"
        },
        {
            "code": "4",
            "label": "Câncer de Rim",
            "en": "Kidney cancer",
            "hfLabel": "Câncer renal"
        },
        {
            "code": "5",
            "label": "Câncer de Mama",
            "en": "Breast cancer",
            "hfLabel": "Câncer de mama"
        },
        {
            "code": "6",
            "label": "Câncer de Ovário",
            "en": "Ovarian cancer",
            "hfLabel": "Câncer de ovário"
        },
        {
            "code": "7",
            "label": "Câncer de Cólon",
            "en": "Colon cancer",
            "hfLabel": "Câncer colorretal"
        },
        {
            "code": "8",
            "label": "Câncer de Pâncreas",
            "en": "Pancreatic cancer",
            "hfLabel": "Câncer de pâncreas"
        },
        {
            "code": "9",
            "label": "Linfoma ou Leucemia",
            "en": "Lymphoma or leukemia",
            "hfLabel": "Linfoma ou leucemia"
        },
        {
            "code": "10",
            "label": "Outro",
            "en": "Other cancer",
            "hfLabel": "Outro câncer",
            "isOutro": true
        },
        {
            "code": "11",
            "label": "Diagnóstico de Síndrome de Cowden",
            "en": "Cowden Syndrome Diagnosis",
            "hfLabel": "Síndrome de Cowden"
        },
        {
            "code": "12",
            "label": "Diagnóstico de Síndrome de Bannayan-Riley-Ruvalcaba",
            "en": "Bannayan-Riley-Ruvalcaba Syndrome Diagnosis",
            "hfLabel": "Síndrome de Bannayan-Riley-Ruvalcaba"
        },
        {
            "code": "13",
            "label": "Câncer Epitelial de Peritônio/Tuba Uterina Confirmado",
            "en": "Epithelial Peritoneal/Fallopian Tube Cancer Confirmed",
            "hfLabel": "Câncer epitelial peritoneal / trompas de Falópio"
        },
        {
            "code": "14",
            "label": "Osteossarcoma",
            "en": "Osteosarcoma",
            "hfLabel": "Osteossarcoma"
        },
        {
            "code": "15",
            "label": "Sarcoma de Partes Moles",
            "en": "Soft Tissue Sarcoma",
            "hfLabel": "Sarcoma de partes moles"
        },
        {
            "code": "16",
            "label": "Tumor de SNC (Sistema Nervoso Central)",
            "en": "CNS Tumor",
            "hfLabel": "Tumor de SNC"
        },
        {
            "code": "17",
            "label": "Carcinoma Adrenocortical",
            "en": "Adrenocortical Carcinoma",
            "hfLabel": "Carcinoma adrenocortical"
        },
        {
            "code": "18",
            "label": "Câncer Gástrico",
            "en": "Gastric Cancer",
            "hfLabel": "Câncer gástrico"
        },
        {
            "code": "19",
            "label": "Diagnóstico de Síndrome de Polipose Juvenil",
            "en": "Juvenile Polyposis Syndrome Diagnosis",
            "hfLabel": "Polipose juvenil"
        },
        {
            "code": "20",
            "label": "Diagnóstico de Síndrome de Peutz-Jeghers",
            "en": "Peutz-Jeghers Syndrome Diagnosis",
            "hfLabel": "Síndrome de Peutz-Jeghers"
        },
        {
            "code": "21",
            "label": "Diagnóstico de Síndrome de von Hippel-Lindau (VHL)",
            "en": "VHL Syndrome Diagnosis",
            "hfLabel": "Síndrome de von Hippel-Lindau (VHL)"
        },
        {
            "code": "22",
            "label": "Câncer de Intestino Delgado",
            "en": "Small Bowel Cancer",
            "hfLabel": "Câncer de intestino delgado"
        },
        {
            "code": "23",
            "label": "Carcinoma Urotelial",
            "en": "Urothelial Carcinoma",
            "hfLabel": "Carcinoma urotelial"
        },
        {
            "code": "24",
            "label": "Carcinoma / Adenoma Sebáceo",
            "en": "Sebaceous Carcinoma/Adenoma",
            "hfLabel": "Carcinoma / adenoma sebáceo"
        },
        {
            "code": "25",
            "label": "Câncer de Vias Biliares",
            "en": "Biliary Tract Cancer",
            "hfLabel": "Câncer de vias biliares"
        },
        {
            "code": "26",
            "label": "Queratoacantoma",
            "en": "Keratocanthoma",
            "hfLabel": "Ceratoacantoma"
        }
    ],
    "regra_sexo_masculino": {
        "excluir_codigos": [
            "0"
        ],
        "sobrescrever": {
            "6": {
                "code": "6",
                "label": "Câncer de Próstata",
                "en": "Prostate cancer",
                "hfLabel": "Câncer de próstata"
            }
        }
    },
    "classificacao_variante": {
        "1": "Patogênica",
        "2": "Prov. Patogênica",
        "3": "VUS",
        "4": "Prov. Benigna",
        "5": "Benigna"
    },
    "genes_redcap": {
        "1": "APC",
        "2": "ATM",
        "3": "AXIN2",
        "4": "BAP1",
        "5": "BARD1",
        "6": "BLM",
        "7": "BMPR1A",
        "8": "BRCA1",
        "9": "BRCA2",
        "10": "BRIP1",
        "11": "CDH1",
        "12": "CDK4",
        "13": "CDKN1B",
        "14": "CDKN2A",
        "15": "CHEK2",
        "16": "EPCAM",
        "17": "FH",
        "18": "FLCN",
        "19": "GALNT12",
        "20": "GREM1",
        "21": "HOXB13",
        "22": "MAX",
        "23": "MEN1",
        "24": "MET",
        "25": "MITF",
        "26": "MLH1",
        "27": "MLH3",
        "28": "MSH2",
        "29": "MSH6",
        "30": "MUTYH",
        "31": "NF1",
        "32": "MSH3",
        "33": "NF2",
        "34": "NTHL1",
        "35": "PALB2",
        "36": "PMS2",
        "37": "PMS2CL",
        "38": "POLD1",
        "39": "POLE",
        "40": "RAD51C",
        "41": "RAD51D",
        "42": "RB1",
        "43": "RET",
        "44": "RNF43",
        "45": "RPS20",
        "46": "SDHA",
        "47": "SDHAF2",
        "48": "SDHB",
        "49": "SDHC",
        "50": "SDHD",
        "51": "SMAD4",
        "52": "SMARCA4",
        "53": "STK11",
        "54": "TMEM127",
        "55": "TP53",
        "56": "TSC1",
        "57": "TSC2",
        "58": "VHL",
        "59": "WT1",
        "60": "Outros",
        "61": "PTEN",
        "62": "MBD4"
    }
});
})(typeof window !== 'undefined' ? window : globalThis);
