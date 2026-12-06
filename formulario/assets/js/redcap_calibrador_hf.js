/**
 * Calibrador Oficial de História Familiar para REDCap (FMRP-USP / CDSS AGC)
 * Mapeia a Tabela Autônoma de Parentes para as variáveis dos 7 instrumentos oficiais:
 * 1. hf_pais_e_avs
 * 2. hf_primeiro_grau
 * 3. hf_segundo_grau_comuns
 * 4. hf_segundo_grau_maternos
 * 5. hf_segundo_grau_paternos
 * 6. hf_terceiro_grau_comuns
 * 7. hf_terceiro_grau_maternos_e_paternos
 */

(function(window) {
    'use strict';

    // Dicionário de Rótulos de Tumores REDCap para História Familiar
    // Derivado da fonte canônica shared/schemas/redcap_contracts.json (via window.AGC_REDCAP_CONTRACTS)
    const _CONTRACTS = window.AGC_REDCAP_CONTRACTS || null;
    const TUMORES_HF_LABELS = (() => {
        if (_CONTRACTS && Array.isArray(_CONTRACTS.tumores_hf_feminino)) {
            const mapa = {};
            _CONTRACTS.tumores_hf_feminino.forEach(item => {
                if (!item.isStatus && item.code !== undefined) {
                    mapa[String(item.code)] = item.hfLabel || item.label;
                }
            });
            return mapa;
        }
        return {
            '0': 'Câncer de endométrio', '1': 'Câncer de pulmão', '2': 'Melanoma', '4': 'Câncer renal',
            '5': 'Câncer de mama', '6': 'Câncer de ovário', '7': 'Câncer colorretal', '8': 'Câncer de pâncreas',
            '9': 'Linfoma ou leucemia', '10': 'Outro câncer', '11': 'Síndrome de Cowden',
            '12': 'Síndrome de Bannayan-Riley-Ruvalcaba', '13': 'Câncer epitelial peritoneal / trompas de Falópio',
            '14': 'Osteossarcoma', '15': 'Sarcoma de partes moles', '16': 'Tumor de SNC',
            '17': 'Carcinoma adrenocortical', '18': 'Câncer gástrico', '19': 'Polipose juvenil',
            '20': 'Síndrome de Peutz-Jeghers', '21': 'Síndrome de von Hippel-Lindau (VHL)',
            '22': 'Câncer de intestino delgado', '23': 'Carcinoma urotelial', '24': 'Carcinoma / adenoma sebáceo',
            '25': 'Câncer de vias biliares', '26': 'Ceratoacantoma'
        };
    })();

    const RedcapCalibradorHF = {

        /**
         * Normaliza string removendo acentos e espaços extras para matching tolerante
         */
        normalizarTexto: function(txt) {
            return (txt || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .trim();
        },

        /**
         * Dupla Blindagem no Calibrador:
         * Resolve o código numérico oficial REDCap de um diagnóstico mesmo se `d.codigo`
         * não tiver sido preenchido (ex: JSON externo, rascunho antigo ou uso de `d.code`).
         * Retorna { codigo, outro } ou { codigo: '', outro: '' } se for status.
         */
        resolverCodigoTumor: function(d, sexo) {
            if (!d) return { codigo: '', outro: '' };
            const s = (sexo || '').toUpperCase().trim();
            let cod = String(d.codigo !== undefined && d.codigo !== null ? d.codigo : (d.code !== undefined && d.code !== null ? d.code : '')).trim();
            const rawTumor = String(d.tumor || d.nome || d.label || '').trim();
            const norm = this.normalizarTexto(rawTumor).replace(/^\d+,\s*/, '').trim();
            let outro = String(d.outro || d.outroTexto || '').trim();

            if (cod === 'HIST_DESC' || cod === 'SEM_HIST' || norm === 'historico desconhecido' || norm === 'sem historico' || norm === "don't know" || norm === 'none listed' || norm === 'desconhecido' || norm === 'sem neoplasias relatadas') {
                return { codigo: '', outro: '' };
            }

            // Correção defensiva de Próstata com código legado "0" em homens -> "6"
            if (s === 'M' && cod === '0' && norm.includes('prostat')) {
                cod = '6';
            }

            // Extrai texto embutido em "Outro: X" ou "Outro (X)"
            if (!outro && rawTumor) {
                const mOutro = rawTumor.match(/^(?:outros?(?:\s+c[aâ]ncer)?)\s*(?::\s*|\((.+)\)$)(.*)$/i);
                if (mOutro) {
                    outro = (mOutro[1] || mOutro[2] || '').trim().replace(/\)$/, '').trim();
                    cod = '10';
                }
            }

            // Se já tem código numérico válido (exceto 0 em homens)
            if (cod && /^\d+$/.test(cod)) {
                if (s === 'M' && cod === '0') {
                    cod = norm.includes('prostat') ? '6' : '10';
                }
                if (cod === '10' && !outro && norm && norm !== 'outro' && norm !== 'outros' && norm !== 'outro cancer') {
                    outro = rawTumor;
                }
                return { codigo: cod, outro: outro };
            }

            // Dedução completa por texto / sinônimos
            if (norm === 'outro' || norm === 'outros' || norm === 'outro cancer') return { codigo: '10', outro: outro };
            if (norm.includes('cowden')) return { codigo: '11', outro: '' };
            if (norm.includes('bannayan')) return { codigo: '12', outro: '' };
            if (norm.includes('polipose juvenil')) return { codigo: '19', outro: '' };
            if (norm.includes('peutz')) return { codigo: '20', outro: '' };
            if (norm.includes('hippel') || /\bvhl\b/.test(norm)) return { codigo: '21', outro: '' };
            if (norm.includes('periton') || /\btuba\b/.test(norm) || norm.includes('trompa')) return { codigo: '13', outro: '' };
            if (norm.includes('osteossarcoma') || norm === 'osteo') return { codigo: '14', outro: '' };
            if (norm.includes('sarcoma')) return { codigo: '15', outro: '' };
            if (/\bsnc\b/.test(norm) || norm.includes('sistema nervoso') || norm.includes('cerebr') || norm.includes('glioblast') || norm.includes('astrocit') || norm.includes('meduloblast') || norm.includes('plexo coroide')) return { codigo: '16', outro: '' };
            if ((norm.includes('adrenocortical') || norm.includes('suprarrenal') || norm.includes('adrenal')) && !norm.includes('feocromocitoma')) return { codigo: '17', outro: '' };
            if (norm.includes('gastric') || norm.includes('estomago')) return { codigo: '18', outro: '' };
            if (norm.includes('intestino delgado') || norm.includes('int. delgado') || norm.includes('duodeno') || norm.includes('jejuno') || /\bileo\b/.test(norm)) return { codigo: '22', outro: '' };
            if (norm.includes('urotelial') || norm.includes('bexiga') || norm.includes('ureter') || norm.includes('pelve renal')) return { codigo: '23', outro: '' };
            if (norm.includes('sebaceo')) return { codigo: '24', outro: '' };
            if (norm.includes('vias biliares') || norm.includes('colangiocarcinoma') || norm.includes('vesicula biliar')) return { codigo: '25', outro: '' };
            if (norm.includes('queratoacantoma') || norm.includes('ceratoacantoma')) return { codigo: '26', outro: '' };
            if (norm.includes('mama') || norm.includes('breast')) return { codigo: '5', outro: '' };
            if (norm.includes('ovario') || norm.includes('ovarian')) return { codigo: s === 'M' ? '10' : '6', outro: s === 'M' ? (outro || rawTumor) : '' };
            if (norm.includes('prostat')) return { codigo: s === 'F' ? '10' : '6', outro: s === 'F' ? (outro || rawTumor) : '' };
            if (norm.includes('colon') || /\breto\b/.test(norm) || norm.includes('retossigmoide') || norm.includes('colorretal') || norm.includes('intestino') || /\bceco\b/.test(norm) || norm.includes('sigmoide')) return { codigo: '7', outro: '' };
            if (norm.includes('pancrea')) return { codigo: '8', outro: '' };
            if (norm.includes('linfoma') || norm.includes('leucemia') || norm.includes('lymphoma') || norm.includes('leukemia')) return { codigo: '9', outro: '' };
            if (norm.includes('pulmao') || norm.includes('pulmonar') || norm.includes('lung')) return { codigo: '1', outro: '' };
            if (norm.includes('melanoma') && !norm.includes('nao melanoma') && !norm.includes('nao-melanoma') && !norm.includes('n-mel')) return { codigo: '2', outro: '' };
            if (/\brim\b/.test(norm) || norm.includes('renal') || norm.includes('kidney')) return { codigo: '4', outro: '' };
            if ((norm.includes('endometrio') || norm.includes('endometrial') || (/\butero\b/.test(norm) && !norm.includes('colo'))) && s !== 'M') return { codigo: '0', outro: '' };

            // Qualquer outro tumor real fora dos 25 códigos oficiais -> Outro câncer (10) + othercan
            if (rawTumor) {
                return { codigo: '10', outro: outro || rawTumor };
            }
            return { codigo: '', outro: '' };
        },

        /**
         * Classifica um parente da tabela nas categorias e instrumentos do REDCap
         */
        classificarParente: function(p) {
            const codA = (p.codA || '').toUpperCase().trim();
            const b = parseInt(p.codB, 10) || 0;
            const strC = (p.codC !== null && p.codC !== undefined) ? String(p.codC).trim() : '0';
            const hasDotInC = strC.includes('.');
            const c = hasDotInC ? 0 : (parseInt(strC, 10) || 0);
            const sexo = (p.sexo || '').toUpperCase().trim();
            const parNormRaw = this.normalizarTexto(p.parentesco || '');
            const parNorm = parNormRaw.replace(/\s+\d+$/, '').trim();

            // 1. Probando (A1 sem descendência): não vai para HF (já tem abas 1 a 3)
            if (codA === 'A1' && b === 0 && !hasDotInC && c === 0) {
                return { tipo: 'probando', ignorar: true };
            }

            // 1B. Cônjuges / não consanguíneos (Z...): ignorados imediatamente para nunca casar por substring
            if (
                codA.startsWith('Z') ||
                parNorm.includes('conjuge') || parNorm.includes('espos') ||
                parNorm.includes('marid') || parNorm.includes('madrast') || parNorm.includes('padrast')
            ) {
                return { tipo: 'outro', ignorar: true };
            }

            // 2. Pais e Avós (hf_pais_e_avs)
            // Pai
            if ((codA === 'B1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'pai') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'dad_', rotuloParente: 'Pai' };
            }
            // Mãe
            if ((codA === 'C1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'mae') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'mom_', rotuloParente: 'Mãe' };
            }
            // Avô Paterno
            if ((codA === 'D1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'avo paterno') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'pgpa_', rotuloParente: 'Avô Paterno' };
            }
            // Avó Paterna
            if ((codA === 'E1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'avoa paterna' || parNorm === 'avo paterna') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'pgma_', rotuloParente: 'Avó Paterna' };
            }
            // Avô Materno
            if ((codA === 'F1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'avo materno') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'mgpa_', rotuloParente: 'Avô Materno' };
            }
            // Avó Materna
            if ((codA === 'G1' && b === 0 && !hasDotInC && c === 0) || parNorm === 'avoa materna' || parNorm === 'avo materna') {
                return { tipo: 'fixo', form: 'hf_pais_e_avs', prefixo: 'mgma_', rotuloParente: 'Avó Materna' };
            }

            // 3. Primeiro Grau (hf_primeiro_grau)
            // Irmãos (Full brothers)
            if ((codA.startsWith('A') && codA !== 'A1' && b === 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm === 'irmao') {
                return { tipo: 'dinamico', form: 'hf_primeiro_grau', grupo: 'bro', prefixo: 'bro', rotuloGrupo: 'Irmão', fieldCount: 'f_bro', checkField: 'fam_mem1', checkVal: '1', checkLabel: '1, Full brothers' };
            }
            // Irmãs (Full sisters)
            if ((codA.startsWith('A') && codA !== 'A1' && b === 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm === 'irma') {
                return { tipo: 'dinamico', form: 'hf_primeiro_grau', grupo: 'sis', prefixo: 'sis', rotuloGrupo: 'Irmã', fieldCount: 'f_sis', checkField: 'fam_mem1', checkVal: '0', checkLabel: '0, Full sisters' };
            }
            // Filhos (Blood-related sons)
            if ((codA === 'A1' && b > 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm === 'filho') {
                return { tipo: 'dinamico', form: 'hf_primeiro_grau', grupo: 'son', prefixo: 'sons', histPrefix: 'son', rotuloGrupo: 'Filho', fieldCount: 'b_sons', checkField: 'fam_mem1', checkVal: '7', checkLabel: '7, Blood-related sons' };
            }
            // Filhas (Blood-related daughters)
            if ((codA === 'A1' && b > 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm === 'filha') {
                return { tipo: 'dinamico', form: 'hf_primeiro_grau', grupo: 'dghtr', prefixo: 'dghtr', rotuloGrupo: 'Filha', fieldCount: 'b_dghtr', checkField: 'fam_mem1', checkVal: '6', checkLabel: '6, Blood-related daughters' };
            }

            // 3B. Bisnetos (codC pontuado, ex: A1.1.1.1 -> codC = "1.1"): DEVE ser checado ANTES de Netos!
            if (((codA === 'A1' && hasDotInC) || parNorm.includes('bisneto')) && sexo === 'M') {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_comuns', grupo: 'gg_sons', prefixo: 'gg_sons', rotuloGrupo: 'Bisneto', fieldCount: 'gg_sons', checkField: 'fam_mem_third1', checkVal: '1', checkLabel: '1, Great-grandson or Grandnephew', spec: '0', specLabel: '0, Great-grandson' };
            }
            if (((codA === 'A1' && hasDotInC) || parNorm.includes('bisneta')) && sexo === 'F') {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_comuns', grupo: 'gg_dghtr', prefixo: 'gg_dghtr', rotuloGrupo: 'Bisneta', fieldCount: 'gg_dghtr', checkField: 'fam_mem_third1', checkVal: '0', checkLabel: '0, Great-granddaughter or Grandniece', spec: '1', specLabel: '1, Great-granddaughter' };
            }

            // 4. Segundo Grau Comuns (hf_segundo_grau_comuns)
            // Netos
            if ((codA === 'A1' && b > 0 && !hasDotInC && c > 0 && sexo === 'M') || parNorm === 'neto') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_comuns', grupo: 'b_g_son', prefixo: 'g_son', histPrefix: 'b_g_son', rotuloGrupo: 'Neto', fieldCount: 'b_g_sons', checkField: 'fam_mem2', checkVal: '13', checkLabel: '13, Grandsons' };
            }
            // Netas
            if ((codA === 'A1' && b > 0 && !hasDotInC && c > 0 && sexo === 'F') || parNorm === 'neta') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_comuns', grupo: 'b_g_dghtr', prefixo: 'g_dghtr', histPrefix: 'b_g_dghtr', rotuloGrupo: 'Neta', fieldCount: 'b_g_dghtr', checkField: 'fam_mem2', checkVal: '12', checkLabel: '12, Granddaughters' };
            }
            // Sobrinhos
            if ((codA.startsWith('A') && codA !== 'A1' && b > 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm === 'sobrinho') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_comuns', grupo: 'mnephew', prefixo: 'mnephew', histPrefix: 'mnephew', rotuloGrupo: 'Sobrinho', fieldCount: 'm_nephews', checkField: 'fam_mem2', checkVal: '15', checkLabel: '15, Nephews' };
            }
            // Sobrinhas
            if ((codA.startsWith('A') && codA !== 'A1' && b > 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm === 'sobrinha') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_comuns', grupo: 'mniece', prefixo: 'mniece', histPrefix: 'mniece', rotuloGrupo: 'Sobrinha', fieldCount: 'm_nieces', checkField: 'fam_mem2', checkVal: '14', checkLabel: '14, Nieces' };
            }

            // 5. Segundo Grau Paterno (hf_segundo_grau_paternos)
            // Meio-irmão paterno
            if ((codA === 'B1' && b > 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm.includes('meio-irmao paterno')) {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_paternos', grupo: 'p_h_bro', prefixo: 'p_h_bro', rotuloGrupo: 'Meio-Irmão Paterno', fieldCount: 'p_h_bro', checkField: 'fam_mem3', checkVal: '11', checkLabel: '11, Paternal Half Brothers' };
            }
            // Meia-irmã paterna
            if ((codA === 'B1' && b > 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm.includes('meia-irma paterna')) {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_paternos', grupo: 'p_h_sis', prefixo: 'p_h_sis', rotuloGrupo: 'Meia-Irmã Paterna', fieldCount: 'p_h_sis', checkField: 'fam_mem3', checkVal: '10', checkLabel: '10, Paternal Half Sisters' };
            }
            // Tio paterno
            if ((codA.startsWith('B') && codA !== 'B1' && b === 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm === 'tio paterno') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_paternos', grupo: 'puncle', prefixo: 'puncle', rotuloGrupo: 'Tio Paterno', fieldCount: 'p_uncles', checkField: 'fam_mem3', checkVal: '9', checkLabel: '9, Paternal uncles' };
            }
            // Tia paterna
            if ((codA.startsWith('B') && codA !== 'B1' && b === 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm === 'tia paterna') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_paternos', grupo: 'paunt', prefixo: 'paunt', rotuloGrupo: 'Tia Paterna', fieldCount: 'p_aunts', checkField: 'fam_mem3', checkVal: '8', checkLabel: '8, Paternal aunts' };
            }

            // 6. Segundo Grau Materno (hf_segundo_grau_maternos)
            // Meio-irmão materno
            if ((codA === 'C1' && b > 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm.includes('meio-irmao materno')) {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_maternos', grupo: 'm_h_bro', prefixo: 'm_h_bro', rotuloGrupo: 'Meio-Irmão Materno', fieldCount: 'm_h_bro', checkField: 'fam_mem4', checkVal: '3', checkLabel: '3, Maternal Half Brothers' };
            }
            // Meia-irmã materna
            if ((codA === 'C1' && b > 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm.includes('meia-irma materna')) {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_maternos', grupo: 'm_h_sis', prefixo: 'm_h_sis', rotuloGrupo: 'Meia-Irmã Materna', fieldCount: 'm_h_sis', checkField: 'fam_mem4', checkVal: '2', checkLabel: '2, Maternal Half Sisters' };
            }
            // Tio materno
            if ((codA.startsWith('C') && codA !== 'C1' && b === 0 && !hasDotInC && c === 0 && sexo === 'M') || parNorm === 'tio materno') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_maternos', grupo: 'muncle', prefixo: 'muncle', rotuloGrupo: 'Tio Materno', fieldCount: 'm_uncles', checkField: 'fam_mem4', checkVal: '5', checkLabel: '5, Maternal uncles' };
            }
            // Tia materna
            if ((codA.startsWith('C') && codA !== 'C1' && b === 0 && !hasDotInC && c === 0 && sexo === 'F') || parNorm === 'tia materna') {
                return { tipo: 'dinamico', form: 'hf_segundo_grau_maternos', grupo: 'maunt', prefixo: 'maunt', rotuloGrupo: 'Tia Materna', fieldCount: 'm_aunts', checkField: 'fam_mem4', checkVal: '4', checkLabel: '4, Maternal aunts' };
            }

            // 7. Terceiro Grau Comuns (hf_terceiro_grau_comuns)
            // Sobrinhos-netos (A2+.b.c com c > 0)
            if ((parNorm.includes('sobrinho-neto') || (codA.startsWith('A') && codA !== 'A1' && b > 0 && c > 0)) && sexo === 'M') {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_comuns', grupo: 'gg_sons', prefixo: 'gg_sons', rotuloGrupo: 'Sobrinho-Neto', fieldCount: 'gg_sons', checkField: 'fam_mem_third1', checkVal: '1', checkLabel: '1, Great-grandson or Grandnephew', spec: '2', specLabel: '2, Grandnephew' };
            }
            if ((parNorm.includes('sobrinha-neta') || (codA.startsWith('A') && codA !== 'A1' && b > 0 && c > 0)) && sexo === 'F') {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_comuns', grupo: 'gg_dghtr', prefixo: 'gg_dghtr', rotuloGrupo: 'Sobrinha-Neta', fieldCount: 'gg_dghtr', checkField: 'fam_mem_third1', checkVal: '0', checkLabel: '0, Great-granddaughter or Grandniece', spec: '3', specLabel: '3, Grandniece' };
            }

            // 8. Terceiro Grau Paterno e Materno (hf_terceiro_grau_maternos_e_paternos)
            // Paternal Male (Primo paterno, Tio-avô paterno D2+/E2+, Bisavô paterno)
            if (parNorm.includes('primo paterno') || (codA.startsWith('B') && codA !== 'B1' && b > 0 && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_male', prefixo: 'd3_p_male', rotuloGrupo: 'Primo Paterno', fieldCount: 'd3_p_male', checkField: 'fam_mem_third2', checkVal: '5', checkLabel: '5, Third-degree paternal male relative', spec: '2', specLabel: '2, Paternal Male first cousin' };
            }
            if (parNorm.includes('tio-avo paterno') || (((codA.startsWith('D') && codA !== 'D1') || (codA.startsWith('E') && codA !== 'E1')) && b === 0 && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_male', prefixo: 'd3_p_male', rotuloGrupo: 'Tio-Avô Paterno', fieldCount: 'd3_p_male', checkField: 'fam_mem_third2', checkVal: '5', checkLabel: '5, Third-degree paternal male relative', spec: '4', specLabel: '4, Paternal Great-uncle' };
            }
            if ((parNorm.includes('bisavo') && parNorm.includes('paterno') && sexo === 'M') || (['H1', 'J1'].includes(codA) && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_male', prefixo: 'd3_p_male', rotuloGrupo: 'Bisavô Paterno', fieldCount: 'd3_p_male', checkField: 'fam_mem_third2', checkVal: '5', checkLabel: '5, Third-degree paternal male relative', spec: '0', specLabel: '0, Paternal Great-grandfather' };
            }

            // Paternal Female (Prima paterna, Tia-avó paterna D2+/E2+, Bisavó paterna)
            if (parNorm.includes('prima paterna') || (codA.startsWith('B') && codA !== 'B1' && b > 0 && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_female', prefixo: 'd3_p_female', rotuloGrupo: 'Prima Paterna', fieldCount: 'd3_p_female', checkField: 'fam_mem_third2', checkVal: '4', checkLabel: '4, Third-degree paternal female relative', spec: '3', specLabel: '3, Paternal female first cousin' };
            }
            if (parNorm.includes('tia-avoa paterna') || parNorm.includes('tia-avo paterna') || (((codA.startsWith('D') && codA !== 'D1') || (codA.startsWith('E') && codA !== 'E1')) && b === 0 && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_female', prefixo: 'd3_p_female', rotuloGrupo: 'Tia-Avó Paterna', fieldCount: 'd3_p_female', checkField: 'fam_mem_third2', checkVal: '4', checkLabel: '4, Third-degree paternal female relative', spec: '5', specLabel: '5, Paternal Great-aunt' };
            }
            if ((parNorm.includes('bisavo') && parNorm.includes('paterna') && sexo === 'F') || (['I1', 'K1'].includes(codA) && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_p_female', prefixo: 'd3_p_female', rotuloGrupo: 'Bisavó Paterna', fieldCount: 'd3_p_female', checkField: 'fam_mem_third2', checkVal: '4', checkLabel: '4, Third-degree paternal female relative', spec: '1', specLabel: '1, Paternal Great-grandmother' };
            }

            // Maternal Male (Primo materno, Tio-avô materno F2+/G2+, Bisavô materno)
            if (parNorm.includes('primo materno') || (codA.startsWith('C') && codA !== 'C1' && b > 0 && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_male', prefixo: 'd3_m_male', rotuloGrupo: 'Primo Materno', fieldCount: 'd3_m_male', checkField: 'fam_mem_third2', checkVal: '3', checkLabel: '3, Third-degree maternal male relative', spec: '2', specLabel: '2, Maternal Male first cousin' };
            }
            if (parNorm.includes('tio-avo materno') || (((codA.startsWith('F') && codA !== 'F1') || (codA.startsWith('G') && codA !== 'G1')) && b === 0 && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_male', prefixo: 'd3_m_male', rotuloGrupo: 'Tio-Avô Materno', fieldCount: 'd3_m_male', checkField: 'fam_mem_third2', checkVal: '3', checkLabel: '3, Third-degree maternal male relative', spec: '4', specLabel: '4, Maternal Great-uncle' };
            }
            if ((parNorm.includes('bisavo') && parNorm.includes('materno') && sexo === 'M') || (['L1', 'N1'].includes(codA) && sexo === 'M')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_male', prefixo: 'd3_m_male', rotuloGrupo: 'Bisavô Materno', fieldCount: 'd3_m_male', checkField: 'fam_mem_third2', checkVal: '3', checkLabel: '3, Third-degree maternal male relative', spec: '0', specLabel: '0, Maternal Great-grandfather' };
            }

            // Maternal Female (Prima materna, Tia-avó materna F2+/G2+, Bisavó materna)
            if (parNorm.includes('prima materna') || (codA.startsWith('C') && codA !== 'C1' && b > 0 && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_female', prefixo: 'd3_m_female', rotuloGrupo: 'Prima Materna', fieldCount: 'd3_m_female', checkField: 'fam_mem_third2', checkVal: '2', checkLabel: '2, Third-degree maternal female relative', spec: '3', specLabel: '3, Maternal female first cousin' };
            }
            if (parNorm.includes('tia-avoa materna') || parNorm.includes('tia-avo materna') || (((codA.startsWith('F') && codA !== 'F1') || (codA.startsWith('G') && codA !== 'G1')) && b === 0 && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_female', prefixo: 'd3_m_female', rotuloGrupo: 'Tia-Avó Materna', fieldCount: 'd3_m_female', checkField: 'fam_mem_third2', checkVal: '2', checkLabel: '2, Third-degree maternal female relative', spec: '5', specLabel: '5, Maternal Great-aunt' };
            }
            if ((parNorm.includes('bisavo') && parNorm.includes('materna') && sexo === 'F') || (['M1', 'O1'].includes(codA) && sexo === 'F')) {
                return { tipo: 'dinamico_spec', form: 'hf_terceiro_grau_maternos_e_paternos', grupo: 'd3_m_female', prefixo: 'd3_m_female', rotuloGrupo: 'Bisavó Materna', fieldCount: 'd3_m_female', checkField: 'fam_mem_third2', checkVal: '2', checkLabel: '2, Third-degree maternal female relative', spec: '1', specLabel: '1, Maternal Great-grandmother' };
            }

            // Fallback genérico para cônjuges ou parentes não consanguíneos
            return { tipo: 'outro', ignorar: true };
        },

        /**
         * Executa a calibração de toda a tabela de parentes gerando as variáveis REDCap
         * @param {Array} parentes Lista de parentes de TabelaParentes.parentes
         * @returns {Object} { camposInspector, payloadApi, textoCalibrado, estatisticas }
         */
        calibrarTabela: function(parentes) {
            const lista = Array.isArray(parentes) ? parentes : [];
            const camposInspector = [];
            const payloadApi = {};
            const linhasTexto = [];

            // 1. info_fam (Há informações sobre a história familiar?)
            // Se houver parentes além do probando na tabela ou algum diagnóstico cadastrado:
            const parentesFam = lista.filter(p => {
                const cod = (p.codA || '').toUpperCase().trim();
                const b = parseInt(p.codB, 10) || 0;
                const c = parseInt(p.codC, 10) || 0;
                return !(cod === 'A1' && b === 0 && c === 0);
            });

            const temHistoria = parentesFam.length > 0;
            const valInfoFam = temHistoria ? '1' : '0';
            const valInfoFamLabel = temHistoria ? '1, Sim' : '0, Não';

            payloadApi['info_fam'] = valInfoFam;
            linhasTexto.push(`info_fam = ${temHistoria ? 'sim' : 'não'}`);

            camposInspector.push({
                name: 'info_fam',
                form: 'hf_pais_e_avs',
                type: 'yesno',
                label: 'Há informações sobre a história familiar?',
                value: valInfoFamLabel,
                raw_value: valInfoFam,
                isPreenchido: true,
                branching_logic: ''
            });

            // Captura valores adicionais preenchidos nos novos campos da Aba 4 (hf_pais_e_avs)
            if (typeof document !== 'undefined') {
                // 1. info_fam (override se usuário escolheu explicitamente no select)
                const elInfoFam = document.getElementById('field-info-fam');
                if (elInfoFam && elInfoFam.value !== '') {
                    const val = elInfoFam.value;
                    payloadApi['info_fam'] = val;
                    linhasTexto[0] = `info_fam = ${val === '1' ? 'sim' : 'não'}`;
                    if (camposInspector[0]) {
                        camposInspector[0].value = (val === '1' ? '1, Sim' : '0, Não');
                        camposInspector[0].raw_value = val;
                    }
                }

                // 2. hist_familiar
                const chkHist1 = document.getElementById('field-hist-fam-1');
                const chkHist13 = document.getElementById('field-hist-fam-13');
                const chkHist18 = document.getElementById('field-hist-fam-18');
                const chkHist19 = document.getElementById('field-hist-fam-19');
                const histAtivos = [];
                if (chkHist1 && chkHist1.checked) { payloadApi['hist_familiar___1'] = '1'; histAtivos.push('1, Variante P/PP'); }
                if (chkHist13 && chkHist13.checked) { payloadApi['hist_familiar___13'] = '1'; histAtivos.push('13, Li-Fraumeni'); }
                if (chkHist18 && chkHist18.checked) { payloadApi['hist_familiar___18'] = '1'; histAtivos.push('18, Polipose'); }
                if (chkHist19 && chkHist19.checked) { payloadApi['hist_familiar___19'] = '1'; histAtivos.push('19, CS/PHTS/BRRS'); }
                if (histAtivos.length > 0) {
                    linhasTexto.push(`hist_familiar = ${histAtivos.join('; ')}`);
                    camposInspector.push({
                        name: 'hist_familiar',
                        form: 'hf_pais_e_avs',
                        type: 'checkbox',
                        label: 'Sobre a história familiar, algum parente tem/teve...',
                        value: histAtivos.join(', '),
                        raw_value: histAtivos.join(','),
                        isPreenchido: true,
                        branching_logic: "[info_fam] = '1'"
                    });
                }

                // 3. variante_familia & variante_familia_mult
                const selVar = document.getElementById('field-variante-familia');
                if (selVar && selVar.value) {
                    const geneTxt = selVar.selectedOptions[0]?.textContent || selVar.value;
                    payloadApi['variante_familia'] = selVar.value;
                    linhasTexto.push(`variante_familia = ${geneTxt}`);
                    camposInspector.push({
                        name: 'variante_familia',
                        form: 'hf_pais_e_avs',
                        type: 'dropdown',
                        label: 'Qual o gene em que há variante P/PP conhecida?',
                        value: geneTxt,
                        raw_value: selVar.value,
                        isPreenchido: true,
                        branching_logic: "[hist_familiar(1)] = '1'"
                    });
                }
                const inVarMult = document.getElementById('field-variante-familia-mult');
                if (inVarMult && inVarMult.value.trim()) {
                    payloadApi['variante_familia_mult'] = inVarMult.value.trim();
                    linhasTexto.push(`variante_familia_mult = ${inVarMult.value.trim()}`);
                    camposInspector.push({
                        name: 'variante_familia_mult',
                        form: 'hf_pais_e_avs',
                        type: 'text',
                        label: 'Em caso de variante familiar em mais de um gene, nomes:',
                        value: inVarMult.value.trim(),
                        raw_value: inVarMult.value.trim(),
                        isPreenchido: true,
                        branching_logic: "[variante_familia] = '99'"
                    });
                }

                // 4. consanguinidade & esp_consanguinid
                const radCons = document.querySelector('input[name="consanguinidade"]:checked');
                if (radCons && radCons.value) {
                    const mapCons = { '1': '1, Sim', '2': '2, Não', '3': '3, Desconhecido' };
                    payloadApi['consanguinidade'] = radCons.value;
                    linhasTexto.push(`consanguinidade = ${mapCons[radCons.value] || radCons.value}`);
                    camposInspector.push({
                        name: 'consanguinidade',
                        form: 'hf_pais_e_avs',
                        type: 'radio',
                        label: 'Consanguinidade?',
                        value: mapCons[radCons.value] || radCons.value,
                        raw_value: radCons.value,
                        isPreenchido: true,
                        branching_logic: "[info_fam] = '1'"
                    });
                }
                const inEspCons = document.getElementById('field-esp-consanguinid');
                if (inEspCons && inEspCons.value.trim()) {
                    payloadApi['esp_consanguinid'] = inEspCons.value.trim();
                    linhasTexto.push(`esp_consanguinid = ${inEspCons.value.trim()}`);
                    camposInspector.push({
                        name: 'esp_consanguinid',
                        form: 'hf_pais_e_avs',
                        type: 'text',
                        label: 'Especifique a consanguinidade',
                        value: inEspCons.value.trim(),
                        raw_value: inEspCons.value.trim(),
                        isPreenchido: true,
                        branching_logic: "[info_fam] = '1' && [consanguinidade] = '1'"
                    });
                }

                // 5. conterraneidade & esp_conterraneidad
                const radCont = document.querySelector('input[name="conterraneidade"]:checked');
                if (radCont && radCont.value) {
                    const mapCont = { '1': '1, Sim', '2': '2, Não', '3': '3, Desconhecido' };
                    payloadApi['conterraneidade'] = radCont.value;
                    linhasTexto.push(`conterraneidade = ${mapCont[radCont.value] || radCont.value}`);
                    camposInspector.push({
                        name: 'conterraneidade',
                        form: 'hf_pais_e_avs',
                        type: 'radio',
                        label: 'Conterraneidade?',
                        value: mapCont[radCont.value] || radCont.value,
                        raw_value: radCont.value,
                        isPreenchido: true,
                        branching_logic: "[info_fam] = '1'"
                    });
                }
                const inEspCont = document.getElementById('field-esp-conterraneidad');
                if (inEspCont && inEspCont.value.trim()) {
                    payloadApi['esp_conterraneidad'] = inEspCont.value.trim();
                    linhasTexto.push(`esp_conterraneidad = ${inEspCont.value.trim()}`);
                    camposInspector.push({
                        name: 'esp_conterraneidad',
                        form: 'hf_pais_e_avs',
                        type: 'text',
                        label: 'Especifique a conterraneidade',
                        value: inEspCont.value.trim(),
                        raw_value: inEspCont.value.trim(),
                        isPreenchido: true,
                        branching_logic: "[info_fam] = '1' && [conterraneidade] = '1'"
                    });
                }

                // 6. add_info
                const inAddInfo = document.getElementById('field-add-info');
                if (inAddInfo && inAddInfo.value.trim()) {
                    payloadApi['add_info'] = inAddInfo.value.trim();
                    linhasTexto.push(`add_info = ${inAddInfo.value.trim()}`);
                    camposInspector.push({
                        name: 'add_info',
                        form: 'hf_pais_e_avs',
                        type: 'notes',
                        label: 'Informações adicionais sobre história familiar',
                        value: inAddInfo.value.trim(),
                        raw_value: inAddInfo.value.trim(),
                        isPreenchido: true,
                        branching_logic: ''
                    });
                }
            }

            // Agrupador dos parentes por categoria
            const grupos = {
                // Pais e Avós
                dad: null,
                mom: null,
                pgpa: null,
                pgma: null,
                mgpa: null,
                mgma: null,
                // Dinâmicos (listas)
                bro: [],
                sis: [],
                son: [],
                dghtr: [],
                b_g_son: [],
                b_g_dghtr: [],
                mnephew: [],
                mniece: [],
                p_h_bro: [],
                p_h_sis: [],
                puncle: [],
                paunt: [],
                m_h_bro: [],
                m_h_sis: [],
                muncle: [],
                maunt: [],
                gg_sons: [],
                gg_dghtr: [],
                d3_p_male: [],
                d3_p_female: [],
                d3_m_male: [],
                d3_m_female: []
            };

            // Distribui cada parente no agrupador
            parentesFam.forEach(p => {
                const classe = this.classificarParente(p);
                if (classe.ignorar) return;

                if (classe.tipo === 'fixo') {
                    const chave = classe.prefixo.replace('_', '');
                    grupos[chave] = { parente: p, classe: classe };
                } else if (classe.tipo === 'dinamico' || classe.tipo === 'dinamico_spec') {
                    if (Array.isArray(grupos[classe.grupo])) {
                        grupos[classe.grupo].push({ parente: p, classe: classe });
                    }
                }
            });

            // Função auxiliar para processar um parente e extrair tumores e variáveis
            const processarParenteCampos = (p, prefix, formName, rotuloParente, specInfo, histPrefix) => {
                const diags = Array.isArray(p.diags) ? p.diags : [];

                // Separa tumores reais de opções de status (desconhecido / sem histórico)
                const diagsCancer = diags.filter(d => {
                    const nome = (d.tumor || '').trim().toLowerCase();
                    const cod = String(d.codigo !== undefined && d.codigo !== null ? d.codigo : (d.code !== undefined && d.code !== null ? d.code : '')).trim();
                    if (cod === 'HIST_DESC' || cod === 'SEM_HIST') return false;
                    if (nome === 'histórico desconhecido' || nome === 'historico desconhecido' || nome === "don't know" || nome === 'desconhecido') return false;
                    if (nome === 'sem histórico' || nome === 'sem historico' || nome === 'none listed' || nome === 'sem neoplasias relatadas') return false;
                    return true;
                });

                const isDesconhecido = diags.some(d => {
                    const nome = (d.tumor || '').trim().toLowerCase();
                    const cod = String(d.codigo !== undefined && d.codigo !== null ? d.codigo : (d.code !== undefined && d.code !== null ? d.code : '')).trim();
                    return cod === 'HIST_DESC' || nome === 'histórico desconhecido' || nome === 'historico desconhecido' || nome === "don't know" || nome === 'desconhecido';
                }) || (diagsCancer.length === 0 && String(p.history_code) === '0');

                const isSemHist = diags.some(d => {
                    const nome = (d.tumor || '').trim().toLowerCase();
                    const cod = String(d.codigo !== undefined && d.codigo !== null ? d.codigo : (d.code !== undefined && d.code !== null ? d.code : '')).trim();
                    return cod === 'SEM_HIST' || nome === 'sem histórico' || nome === 'sem historico' || nome === 'none listed';
                }) || (diagsCancer.length === 0 && String(p.history_code) === '1');

                let histVal = '';
                let histLabel = '';

                if (diagsCancer.length > 0) {
                    histVal = '2';
                    histLabel = '2, History';
                } else if (isDesconhecido) {
                    histVal = '0';
                    histLabel = "0, Don't know";
                } else if (isSemHist) {
                    histVal = '1';
                    histLabel = '1, None listed';
                } else if (p.history_code !== undefined && p.history_code !== null && p.history_code !== '') {
                    histVal = String(p.history_code);
                    histLabel = histVal === '0' ? "0, Don't know" : (histVal === '2' ? "2, History" : "1, None listed");
                } else {
                    // Padrão de segurança clínico: se o parente está na família sem tumores informados, o padrão é "Sem histórico" (1, None listed)
                    histVal = '1';
                    histLabel = '1, None listed';
                }

                const actualHistPrefix = histPrefix || prefix;
                const histField = `${actualHistPrefix}history`;
                if (histVal !== '') {
                    payloadApi[histField] = histVal;
                    camposInspector.push({
                        name: histField,
                        form: formName,
                        type: 'dropdown',
                        label: `${rotuloParente} - Histórico Médico / Neoplasias`,
                        value: histLabel,
                        raw_value: histVal,
                        isPreenchido: true,
                        branching_logic: ''
                    });

                    linhasTexto.push(`${histField} = ${histLabel}`);
                }

                // Se houver especificação de parentesco de 3º grau (ex: d3_p_male1_spec)
                if (specInfo && specInfo.spec) {
                    const specField = `${prefix}spec`;
                    payloadApi[specField] = specInfo.spec;
                    camposInspector.push({
                        name: specField,
                        form: formName,
                        type: 'radio',
                        label: `Especificação de Parentesco de 3º Grau (${rotuloParente})`,
                        value: specInfo.specLabel || specInfo.spec,
                        raw_value: specInfo.spec,
                        isPreenchido: true,
                        branching_logic: `[${histField}] = '2'`
                    });
                    linhasTexto.push(`${specField} = ${specInfo.specLabel || specInfo.spec}`);
                }

                if (diagsCancer.length > 0) {
                    const codigosTumores = [];
                    const sexoPar = (p.sexo || '').toUpperCase().trim();
                    const outrosEspecificados = [];
                    diagsCancer.forEach(d => {
                        const resolvido = this.resolverCodigoTumor(d, sexoPar);
                        const cod = resolvido.codigo;
                        if (cod === '') return;
                        if (!codigosTumores.includes(cod)) {
                            codigosTumores.push(cod);
                        }

                        // Checkbox REDCap individual
                        const chkField = `${prefix}med___${cod}`;
                        payloadApi[chkField] = '1';

                        // Idade do diagnóstico
                        const ageField = `${prefix}med${cod}`;
                        const idadeVal = (d.idade !== null && d.idade !== undefined && d.idade !== '') ? String(d.idade) : null;
                        if (payloadApi[ageField] === undefined || payloadApi[ageField] === '') {
                            payloadApi[ageField] = idadeVal !== null ? idadeVal : '';
                        }

                        const nomeTumor = (sexoPar === 'M' && cod === '6')
                            ? 'Câncer de próstata'
                            : (TUMORES_HF_LABELS[cod] || d.tumor || `Tumor #${cod}`);
                        camposInspector.push({
                            name: ageField,
                            form: formName,
                            type: 'text',
                            label: `${rotuloParente} - Idade ao Diagnóstico: ${nomeTumor}`,
                            value: idadeVal !== null ? `${idadeVal} anos` : 'Idade não informada (NULL)',
                            raw_value: idadeVal !== null ? idadeVal : '',
                            isPreenchido: true,
                            branching_logic: `[${prefix}med(${cod})] = '1'`
                        });

                        linhasTexto.push(`${ageField} = ${idadeVal !== null ? idadeVal : 'NULL'}`);

                        // Outro câncer (código 10)
                        const txtOutro = resolvido.outro || d.outro || d.outroTexto || '';
                        if (cod === '10' && txtOutro) {
                            if (!outrosEspecificados.includes(txtOutro)) {
                                outrosEspecificados.push(txtOutro);
                            }
                            const otherField = `${prefix}othercan`;
                            const valorOther = outrosEspecificados.join('; ');
                            payloadApi[otherField] = valorOther;
                            camposInspector.push({
                                name: otherField,
                                form: formName,
                                type: 'text',
                                label: `${rotuloParente} - Especificação de Outro Câncer`,
                                value: valorOther,
                                raw_value: valorOther,
                                isPreenchido: true,
                                branching_logic: `[${prefix}med(10)] = '1'`
                            });
                            linhasTexto.push(`${otherField} = ${valorOther}`);
                        }
                    });

                    // Campo de resumo dos códigos médicos selecionados (apenas exibição visual no inspector)
                    if (codigosTumores.length > 0) {
                        const medField = `${prefix}med`;
                        linhasTexto.splice(linhasTexto.indexOf(`${histField} = ${histLabel}`) + 1, 0, `${medField} = ${codigosTumores.join(',')}`);
                    }
                }
            };

            // 2. Processamento de Pais e Avós Fixos (hf_pais_e_avs)
            const paisAvosKeys = [
                { key: 'pgpa', prefix: 'pgpa_', rotulo: 'Avô Paterno' },
                { key: 'pgma', prefix: 'pgma_', rotulo: 'Avó Paterna' },
                { key: 'dad',  prefix: 'dad_',  rotulo: 'Pai' },
                { key: 'mom',  prefix: 'mom_',  rotulo: 'Mãe' },
                { key: 'mgpa', prefix: 'mgpa_', rotulo: 'Avô Materno' },
                { key: 'mgma', prefix: 'mgma_', rotulo: 'Avó Materna' }
            ];

            paisAvosKeys.forEach(pa => {
                const item = grupos[pa.key];
                if (item && item.parente) {
                    linhasTexto.push('');
                    processarParenteCampos(item.parente, pa.prefix, 'hf_pais_e_avs', pa.rotulo, null, pa.prefix);
                }
            });

            // 3. Processamento de Grupos Dinâmicos
            // Mapeamento dos grupos com seus metadados REDCap (fonte canônica: shared/schemas/redcap_contracts.json)
            const dinamicConfigs = (_CONTRACTS && Array.isArray(_CONTRACTS.grupos_dinamicos_hf))
                ? _CONTRACTS.grupos_dinamicos_hf
                : [
                    { grupo: 'bro', form: 'hf_primeiro_grau', prefixo: 'bro', histPrefix: 'bro', countField: 'f_bro', checkField: 'fam_mem1', checkVal: '1', checkLabel: '1, Full brothers', famMemGen: '1', rotulo: 'Irmão' },
                    { grupo: 'sis', form: 'hf_primeiro_grau', prefixo: 'sis', histPrefix: 'sis', countField: 'f_sis', checkField: 'fam_mem1', checkVal: '0', checkLabel: '0, Full sisters', famMemGen: '0', rotulo: 'Irmã' },
                    { grupo: 'son', form: 'hf_primeiro_grau', prefixo: 'sons', histPrefix: 'son', countField: 'b_sons', checkField: 'fam_mem1', checkVal: '7', checkLabel: '7, Blood-related sons', famMemGen: '7', rotulo: 'Filho' },
                    { grupo: 'dghtr', form: 'hf_primeiro_grau', prefixo: 'dghtr', histPrefix: 'dghtr', countField: 'b_dghtr', checkField: 'fam_mem1', checkVal: '6', checkLabel: '6, Blood-related daughters', famMemGen: '6', rotulo: 'Filha' },
                    { grupo: 'b_g_son', form: 'hf_segundo_grau_comuns', prefixo: 'g_son', histPrefix: 'b_g_son', countField: 'b_g_sons', checkField: 'fam_mem2', checkVal: '13', checkLabel: '13, Grandsons', famMemGen: '13', rotulo: 'Neto' },
                    { grupo: 'b_g_dghtr', form: 'hf_segundo_grau_comuns', prefixo: 'g_dghtr', histPrefix: 'b_g_dghtr', countField: 'b_g_dghtr', checkField: 'fam_mem2', checkVal: '12', checkLabel: '12, Granddaughters', famMemGen: '12', rotulo: 'Neta' }
                ];

            dinamicConfigs.forEach(cfg => {
                const itens = grupos[cfg.grupo] || [];
                const qtd = itens.length;
                if (qtd === 0) return;

                linhasTexto.push('');

                // Quantidade de parentes no dropdown
                payloadApi[cfg.countField] = String(qtd);
                linhasTexto.push(`${cfg.countField} = ${qtd}`);

                // Checkbox de seleção do membro da família presente no instrumento específico
                const chkName = `${cfg.checkField}___${cfg.checkVal}`;
                payloadApi[chkName] = '1';
                linhasTexto.push(`${cfg.checkField} = ${cfg.checkLabel}`);

                // Checkbox de seleção do membro da família presente no hf_pais_e_avs geral (fam_mem)
                if (cfg.famMemGen) {
                    payloadApi[`fam_mem___${cfg.famMemGen}`] = '1';
                }

                camposInspector.push({
                    name: cfg.countField,
                    form: cfg.form,
                    type: 'dropdown',
                    label: `Quantidade de ${cfg.rotulo}s na Família`,
                    value: String(qtd),
                    raw_value: String(qtd),
                    isPreenchido: true,
                    branching_logic: ''
                });

                camposInspector.push({
                    name: chkName,
                    form: cfg.form,
                    type: 'checkbox',
                    label: `Membros da Família Presentes: ${cfg.checkLabel}`,
                    value: '1 (Marcado)',
                    raw_value: '1',
                    isPreenchido: true,
                    branching_logic: ''
                });

                // ORDENAÇÃO CRÍTICA DO REDCAP:
                // Parentes com histórico de câncer vêm PRIMEIRO nos slots (1, 2, 3...)!
                itens.sort((a, b) => {
                    const countCancer = (par) => {
                        if (!par || !Array.isArray(par.diags)) return 0;
                        return par.diags.filter(d => {
                            const nome = (d.tumor || '').trim().toLowerCase();
                            const cod = String(d.codigo !== undefined && d.codigo !== null ? d.codigo : (d.code !== undefined && d.code !== null ? d.code : '')).trim();
                            return cod !== 'HIST_DESC' && cod !== 'SEM_HIST' && nome !== 'histórico desconhecido' && nome !== 'sem histórico' && nome !== "don't know" && nome !== 'none listed';
                        }).length;
                    };
                    return countCancer(b.parente) - countCancer(a.parente);
                });

                // Preenche os slots (até 4 no REDCap)
                const limiteSlots = Math.min(qtd, 4);
                for (let i = 0; i < limiteSlots; i++) {
                    const slotNum = i + 1;
                    const slotItem = itens[i];
                    const p = slotItem.parente;
                    const classe = slotItem.classe;

                    const prefix = `${cfg.prefixo}${slotNum}_`;
                    const histPrefix = `${cfg.histPrefix || cfg.prefixo}${slotNum}_`;
                    const rotuloSlot = `${cfg.rotulo} #${slotNum}`;
                    processarParenteCampos(p, prefix, cfg.form, rotuloSlot, classe, histPrefix);
                }
            });

            return {
                camposInspector: camposInspector,
                payloadApi: payloadApi,
                textoCalibrado: linhasTexto.join('\n'),
                estatisticas: {
                    totalParentesFamilia: parentesFam.length,
                    totalVariaveisGeradas: camposInspector.length,
                    totalVariaveisPreenchidas: camposInspector.filter(c => c.isPreenchido).length
                }
            };
        },

        /**
         * Retorna a lista de campos para alimentar o modal REDCap Inspector
         */
        obterCamposInspector: function(parentes) {
            const calib = this.calibrarTabela(parentes);
            return calib.camposInspector;
        },

        /**
         * Retorna apenas o payload de variáveis REDCap prontas para API ou CSV
         * @param {Array} [parentes] Lista de parentes (opcional, fallback para TabelaParentes.parentes)
         * @returns {Object} Dicionário chave-valor com variáveis e checkboxes REDCap
         */
        gerarPayloadApi: function(parentes) {
            const lista = parentes || (window.TabelaParentes ? window.TabelaParentes.parentes : []);
            const calib = this.calibrarTabela(lista);
            return calib.payloadApi || {};
        },

        /**
         * Copia o Payload JSON calibrado para a área de transferência
         */
        copiarPayloadJSON: function(parentes) {
            const calib = this.calibrarTabela(parentes);
            const jsonStr = JSON.stringify(calib.payloadApi, null, 2);
            navigator.clipboard.writeText(jsonStr).then(() => {
                alert('Payload JSON do REDCap copiado com sucesso para a área de transferência!');
            }).catch(err => {
                console.error('Erro ao copiar payload:', err);
                prompt('Copie o payload JSON abaixo:', jsonStr);
            });
        },

        /**
         * Copia o texto no formato calibrado idêntico ao solicitado pelo usuário
         */
        copiarTextoCalibrado: function(parentes) {
            const calib = this.calibrarTabela(parentes);
            navigator.clipboard.writeText(calib.textoCalibrado).then(() => {
                alert('Variáveis calibradas copiadas com sucesso no formato REDCap!');
            }).catch(err => {
                console.error('Erro ao copiar texto calibrado:', err);
                prompt('Copie o texto calibrado abaixo:', calib.textoCalibrado);
            });
        }
    };

    window.RedcapCalibradorHF = RedcapCalibradorHF;

})(window);
