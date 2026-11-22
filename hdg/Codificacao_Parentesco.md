# 🧬 Manual da Codificação Clínica de Parentesco (codA, codB, codC)
### Ambulatório de Aconselhamento Genético do Câncer (AGC) — FMRP-USP

Este documento detalha o sistema tridimensional de codificação genealógica utilizado no serviço de Oncogenética clínica para mapear e indexar parentes na tabela de história familiar.

---

## 📌 1. Lógica Fundamental do Sistema

A codificação é composta por três coordenadas hierárquicas que determinam univocamente a posição de qualquer familiar em relação ao **Probando**:

$$\mathbf{Código} = \mathbf{codA} \ .\ \mathbf{codB} \ .\ \mathbf{codC}$$

| Campo | Significado | Valores e Formato |
| :--- | :--- | :--- |
| **`codA`** | **Ramo Tronco / Fratria Ancestral de Referência** | **Letra maiúscula** indicando o ramo/geração + **Número ordinal** da pessoa na fratria. O número `1` sempre representa o ascendente direto do probando (ou o próprio probando no caso do `A`). |
| **`codB`** | **1ª Geração de Descendência** | `0` se for a própria pessoa do `codA`.<br>`1, 2, 3...` se for filho(a) da pessoa de `codA`. |
| **`codC`** | **2ª Geração de Descendência** | `0` se for a própria pessoa ou se for filho direto.<br>`1, 2, 3...` se for neto(a) da pessoa de `codA` (isto é, filho(a) de `codB`). |

---

## 🌳 2. Mapa das Letras Tronco (`codA`)

As letras do alfabeto definem a linhagem genealógica e o grau de ancestralidade em relação ao probando:

```mermaid
graph TD
    subgraph Bisavós ["Geração dos Bisavós (Geração +3)"]
        H["H1/H2.. Bisavô Pat-Pat"]
        I["I1/I2.. Bisavó Pat-Pat"]
        J["J1/J2.. Bisavô Pat-Mat"]
        K["K1/K2.. Bisavó Pat-Mat"]
        L["L1/L2.. Bisavô Mat-Pat"]
        M["M1/M2.. Bisavó Mat-Pat"]
        N["N1/N2.. Bisavô Mat-Mat"]
        O["O1/O2.. Bisavó Mat-Mat"]
    end

    subgraph Avós ["Geração dos Avós (Geração +2)"]
        D["D: Avô Paterno (D1) e Tios-Avôs Pat (D2..)"]
        E["E: Avó Paterna (E1) e Tias-Avós Pat (E2..)"]
        F["F: Avô Materno (F1) e Tios-Avôs Mat (F2..)"]
        G["G: Avó Materna (G1) e Tias-Avós Mat (G2..)"]
    end

    subgraph Pais ["Geração dos Pais e Tios (Geração +1)"]
        B["B: Pai (B1) e Tios Paternos (B2, B3..)"]
        C["C: Mãe (C1) e Tias Maternas (C2, C3..)"]
    end

    subgraph Probando ["Geração do Probando e Irmãos (Geração 0)"]
        A["A: Probando (A1) e Irmãos (A2, A3..)"]
    end

    H --> D
    I --> D
    J --> E
    K --> E
    L --> F
    M --> F
    N --> G
    O --> G

    D --> B
    E --> B
    F --> C
    G --> C

    B --> A
    C --> A
```

---

## 📊 3. Regras Específicas por Ramo

### 🔹 Ramo A: Probando, Irmãos e Descendentes Diretos

* **Probando**:
  * `codA` = `A1` | `codB` = `0` | `codC` = `0`
* **Irmãos do Probando**:
  * Irmão/Irmã 1: `codA` = `A2` | `codB` = `0` | `codC` = `0`
  * Irmão/Irmã 2: `codA` = `A3` | `codB` = `0` | `codC` = `0`
* **Filhos do Probando**:
  * 1º Filho(a): `codA` = `A1` | `codB` = `1` | `codC` = `0` (Notação clínica: `A1.1`)
  * 2º Filho(a): `codA` = `A1` | `codB` = `2` | `codC` = `0` (Notação clínica: `A1.2`)
* **Netos do Probando**:
  * Filho do 1º filho: `codA` = `A1` | `codB` = `1` | `codC` = `1` (`A1.1.1`)
  * 3º filho do 2º filho: `codA` = `A1` | `codB` = `2` | `codC` = `3` (`A1.2.3`)
* **Sobrinhos do Probando** (filhos dos irmãos `A2, A3...`):
  * 1º Filho do irmão A2: `codA` = `A2` | `codB` = `1` | `codC` = `0` (`A2.1`)
  * 2º Filho do irmão A2: `codA` = `A2` | `codB` = `2` | `codC` = `0` (`A2.2`)
* **Sobrinhos-Netos do Probando**:
  * 1º Filho do sobrinho A2.1: `codA` = `A2` | `codB` = `1` | `codC` = `1` (`A2.1.1`)

---

### 🔹 Ramo B: Pai, Tios Paternos e Primos Paternos

* **Pai do Probando**:
  * `codA` = `B1` | `codB` = `0` | `codC` = `0`
* **Tios e Tias Paternos** (irmãos e irmãs do pai):
  * Tio(a) Paterno 1: `codA` = `B2` | `codB` = `0` | `codC` = `0`
  * Tio(a) Paterno 2: `codA` = `B3` | `codB` = `0` | `codC` = `0`
* **Primos Paternos** (filhos dos tios paternos):
  * 1º Filho do Tio B2: `codA` = `B2` | `codB` = `1` | `codC` = `0` (`B2.1`)
  * 2º Filho do Tio B2: `codA` = `B2` | `codB` = `2` | `codC` = `0` (`B2.2`)
  * 1º Filho da Tia B3: `codA` = `B3` | `codB` = `1` | `codC` = `0` (`B3.1`)
* **Primos Paternos em 2º Grau / Sobrinhos de 2º Grau** (netos dos tios):
  * Filho do primo B2.1: `codA` = `B2` | `codB` = `1` | `codC` = `1` (`B2.1.1`)

---

### 🔹 Ramo C: Mãe, Tias Maternas e Primos Maternos

* **Mãe do Probando**:
  * `codA` = `C1` | `codB` = `0` | `codC` = `0`
* **Tios e Tias Maternos** (irmãos e irmãs da mãe):
  * Tio(a) Materno 1: `codA` = `C2` | `codB` = `0` | `codC` = `0`
  * Tio(a) Materno 2: `codA` = `C3` | `codB` = `0` | `codC` = `0`
* **Primos Maternos** (filhos dos tios maternos):
  * 1º Filho da Tia C2: `codA` = `C2` | `codB` = `1` | `codC` = `0` (`C2.1`)
  * 2º Filho do Tio C3: `codA` = `C3` | `codB` = `2` | `codC` = `0` (`C3.2`)
* **Filhos dos Primos Maternos**:
  * Filho do primo C2.1: `codA` = `C2` | `codB` = `1` | `codC` = `1` (`C2.1.1`)

---

### 🔹 Ramos D, E, F e G: Avós, Tios-Avós e Primos dos Pais

| Ramo | Ancestral Direto (`1`) | Irmãos do Ancestral (`2, 3..`) | Filhos dos Irmãos (`codB >= 1`) |
| :--- | :--- | :--- | :--- |
| **D** | `D1`: **Avô Paterno** | `D2, D3..`: Tios-Avós Pat (irmãos do avô paterno) | `D2.1`: Primo do pai (tio em 2º grau do probando) |
| **E** | `E1`: **Avó Paterna** | `E2, E3..`: Tias-Avós Pat (irmãs da avó paterna) | `E2.1`: Primo do pai por parte de avó paterna |
| **F** | `F1`: **Avô Materno** | `F2, F3..`: Tios-Avós Mat (irmãos do avô materno) | `F2.1`: Primo da mãe (tio em 2º grau do probando) |
| **G** | `G1`: **Avó Materna** | `G2, G3..`: Tias-Avós Mat (irmãs da avó materna) | `G2.1`: Primo da mãe por parte de avó materna |

*Exemplo do usuário:*
> "O filho de uma tia-avó materna irmã do avô materno seria F2.1, seu código seria `codA = F2`, `codB = 1` e `codC = 0`."  
> Perfeito! Se esse primo da mãe tiver um filho, este será `F2.1.1` (`codA = F2`, `codB = 1`, `codC = 1`), que corresponde a um primo em segundo grau do probando!

---

## 🚀 4. Extrapolações Sistemáticas para Todos os Casos

### A. Meios-Irmãos (Paternos e Maternos)
* **Meio-Irmão Paterno** (Filho do Pai `B1` com outra companheira que não a mãe `C1`):
  * Como é descendente de 1º grau de `B1`:
  * `codA` = `B1` | `codB` = `1` (ou `2`, `3`...) | `codC` = `0` (`B1.1`, `B1.2`)
* **Meio-Irmão Materno** (Filho da Mãe `C1` com outro companheiro que não o pai `B1`):
  * Como é descendente de 1º grau de `C1`:
  * `codA` = `C1` | `codB` = `1` (ou `2`, `3`...) | `codC` = `0` (`C1.1`, `C1.2`)
* *Nota Genealógica:* Isso é matematicamente perfeito! O pai `B1` com `C1` gera a fratria `A` (probandos e irmãos plenos). Quando `B1` se une a outra pessoa, seus filhos são filhos diretos de `B1`, ou seja, `B1.x`.

---

### B. Cônjuges e Parceiros (Prefixo Z com Índice e Ponto: `Z[n].<código>`)
Como cônjuges não compartilham genética direta com a família do probando, eles são identificados de forma padronizada pelo prefixo **`Z`**, seguido do **índice do cônjuge** (para permitir múltiplos parceiros/casamentos sucessivos) e ponto de separação `Z[n].<parceiro>`:

* **Correção Visual Automática**:
  * Se o usuário digitar o formato simplificado antigo (ex: `ZA1`, `ZA2`, `ZB1`), o sistema auto-corrige e formata visualmente na tela em tempo real para a forma canônica (`Z1.A1`, `Z1.A2`, `Z1.B1`).
* **Cônjuge do Probando**:
  * 1º Cônjuge: `codA` = `Z1.A1` | `codB` = `0` | `codC` = `0`
  * 2º Cônjuge (múltiplos casamentos): `codA` = `Z2.A1` | `codB` = `0` | `codC` = `0`
* **Cônjuges de Irmãos**:
  * Cônjuge do irmão A2: `codA` = `Z1.A2` | `codB` = `0` | `codC` = `0` (digitar `ZA2` corrige para `Z1.A2`)
  * 2º Cônjuge do irmão A2: `codA` = `Z2.A2` | `codB` = `0` | `codC` = `0`
* **Cônjuge do Pai / Mãe**:
  * Em casais primários: B1 e C1 são os genitores biológicos mútuos de A1.
  * Padrasto (segundo companheiro da mãe C1): `codA` = `Z1.C1` ou `Z2.C1` | `codB` = `0` | `codC` = `0`
  * Madrasta (segunda companheira do pai B1): `codA` = `Z1.B1` ou `Z2.B1` | `codB` = `0` | `codC` = `0`
* **Cônjuges de Tios e Primos**:
  * Cônjuge do Tio Paterno B2: `codA` = `Z1.B2` | `codB` = `0` | `codC` = `0`
  * Cônjuge do Primo Paterno B2.1: `codA` = `Z1.B2` | `codB` = `1` | `codC` = `0` (Notação completa: `Z1.B2.1.0`)
  * Cônjuge da Tia Materna C2: `codA` = `Z1.C2` | `codB` = `0` | `codC` = `0`

---

### C. Bisavós e Tios-Bisavós (Geração +3)

Seguindo a mesma lógica sequencial das letras do alfabeto:

| Letra | Bisavô / Bisavó Direto (`1`) | Tios-Bisavós (`2, 3..`) |
| :---: | :--- | :--- |
| **H** | `H1`: Bisavô Paterno-Paterno (Pai do Avô Paterno `D1`) | `H2, H3..`: Irmãos de H1 |
| **I** | `I1`: Bisavó Paterno-Paterna (Mãe do Avô Paterno `D1`) | `I2, I3..`: Irmãs de I1 |
| **J** | `J1`: Bisavô Paterno-Materno (Pai da Avó Paterna `E1`) | `J2, J3..`: Irmãos de J1 |
| **K** | `K1`: Bisavó Paterno-Materna (Mãe da Avó Paterna `E1`) | `K2, K3..`: Irmãs de K1 |
| **L** | `L1`: Bisavô Materno-Paterno (Pai do Avô Materno `F1`) | `L2, L3..`: Irmãos de L1 |
| **M** | `M1`: Bisavó Materno-Paterna (Mãe do Avô Materno `F1`) | `M2, M3..`: Irmãs de M1 |
| **N** | `N1`: Bisavô Materno-Materno (Pai da Avó Materna `G1`) | `N2, N3..`: Irmãos de N1 |
| **O** | `O1`: Bisavó Materno-Materna (Mãe da Avó Materna `G1`) | `O2, O3..`: Irmãs de O1 |

---

### D. Bisnetos (Geração VII, 3º Grau — Código 2-em-1 no CodC)

Para permitir mapear com exatidão a linhagem de descendência direta (identificando de qual filho e de qual neto cada bisneto descende), o sistema adota a notação genealógica completa de 4 níveis através da composição **2-em-1 no campo `codC`**:

$$\mathbf{Código\ Completo} = \mathbf{A1} \ .\ \mathbf{Filho} \ .\ \mathbf{Neto} \ .\ \mathbf{Bisneto} \quad \implies \quad \begin{cases} \mathbf{codA} = \text{A1} \\ \mathbf{codB} = \text{Filho} \\ \mathbf{codC} = \text{Neto}.\text{Bisneto} \end{cases}$$

* `A1.0.0` = Probando (Caso índice)
* `A1.b.0` (`b >= 1`) = Filhos (1º Grau, Geração V)
* `A1.b.c` (`b >= 1, c >= 1`) = Netos (2º Grau, Geração VI)
* `A1.b.c.d` = **Bisnetos** (3º Grau, Geração VII, onde `codC = c.d`):
  * `codA` = `A1` | `codB` = `1` | `codC` = `1.1` (`A1.1.1.1` = 1º Bisneto, filho do 1º neto, filho do 1º filho)
  * `codA` = `A1` | `codB` = `1` | `codC` = `1.2` (`A1.1.1.2` = 2º Bisneto do 1º neto)
  * `codA` = `A1` | `codB` = `1` | `codC` = `2.1` (`A1.1.2.1` = 1º Bisneto do 2º neto do 1º filho)
  * `codA` = `A1` | `codB` = `2` | `codC` = `1.1` (`A1.2.1.1` = 1º Bisneto do 1º neto do 2º filho)
* *Compatibilidade Legada:* O formato abreviado sem rastreamento de neto (`codA = A1`, `codB = 0`, `codC = 1` $\rightarrow$ `A1.0.1`) continua sendo aceito como fallback e direcionado à linhagem existente.

---

### E. Meios-Tios e Meios-Sobrinhos (3º Grau)

* **Meio-Tio / Meia-Tia** (filhos dos avós com outros parceiros):
  * Filho do avô paterno: `codA` = `D1` | `codB` = `1` | `codC` = `0` (`D1.1.0` $\rightarrow$ *"Meio-Tio (filho do avô paterno)"*)
  * Filho da avó paterna: `codA` = `E1` | `codB` = `1` | `codC` = `0` (`E1.1.0` $\rightarrow$ *"Meio-Tio (filho da avó paterna)"*)
  * Filho do avô materno: `codA` = `F1` | `codB` = `1` | `codC` = `0` (`F1.1.0` $\rightarrow$ *"Meio-Tio (filho do avô materno)"*)
  * Filho da avó materna: `codA` = `G1` | `codB` = `1` | `codC` = `0` (`G1.1.0` $\rightarrow$ *"Meio-Tio (filho da avó materna)"*)
* **Meio-Sobrinho / Meia-Sobrinha** (filhos de meio-irmão):
  * Paterno (filho de meio-irmão paterno `B1.1`): `codA` = `B1` | `codB` = `1` | `codC` = `1` (`B1.1.1` $\rightarrow$ *"Meio-Sobrinho Paterno"*)
  * Materno (filho de meio-irmão materno `C1.1`): `codA` = `C1` | `codB` = `1` | `codC` = `1` (`C1.1.1` $\rightarrow$ *"Meio-Sobrinho Materno"*)

---

## 📋 5. Tabela Mestra de Exemplos Práticos

| codA | codB | codC | Código Visual | Parentesco Clínico | Grau | Sexo Típico | Geração Visual |
| :---: | :---: | :---: | :---: | :--- | :---: | :---: | :---: |
| **A1** | **0** | **0** | **A1** | **Probando (Paciente Principal)** | **P** | M ou F | IV (Central) |
| **Z1.A1** | 0 | 0 | Z1.A1 | Cônjuge do Probando | **N** | M / F | IV |
| **A2** | 0 | 0 | A2 | Irmão 1 (ou Irmã 1) | **1** | M / F | IV |
| **A1** | **1** | **0** | **A1.1** | **1º Filho(a) do Probando** | **1** | M / F | V |
| **A1** | **1** | **1** | **A1.1.1** | **1º Neto(a) do Probando** | **2** | M / F | VI |
| **A1** | **1** | **1.1** | **A1.1.1.1** | **1º Bisneto(a) do Probando** (filho do Neto A1.1.1) | **3** | M / F | VII |
| **Z1.A1** | **1** | **1.1** | **Z1.A1.1.1.1** | **Cônjuge do Bisneto(a)** | **N** | M / F | VII |
| **A2** | 1 | 0 | A2.1 | Sobrinho(a) 1 (filho do irmão A2) | **2** | M / F | V |
| **A2** | 1 | 1 | A2.1.1 | Sobrinho(a)-Neto(a) (neto do irmão A2) | **3** | M / F | VI |
| **B1** | **0** | **0** | **B1** | **Pai do Probando** | **1** | M | III |
| **B2** | 0 | 0 | B2 | Tio Paterno 1 (irmão do pai) | **2** | M / F | III |
| **B2** | 1 | 0 | B2.1 | Primo(a) Paterno(a) 1 (filho do tio B2) | **3** | M / F | IV |
| **B1** | 1 | 0 | B1.1 | Meio-Irmão Paterno 1 (filho do pai c/ outra mãe) | **2** | M / F | IV |
| **B1** | 1 | 1 | B1.1.1 | Meio-Sobrinho(a) Paterno 1 | **3** | M / F | V |
| **C1** | **0** | **0** | **C1** | **Mãe do Probando** | **1** | F | III |
| **C2** | 0 | 0 | C2 | Tia Materna 1 (irmã da mãe) | **2** | M / F | III |
| **C2** | 1 | 0 | C2.1 | Primo(a) Materno(a) 1 (filho da tia C2) | **3** | M / F | IV |
| **C1** | 1 | 0 | C1.1 | Meio-Irmão Materno 1 (filho da mãe c/ outro pai) | **2** | M / F | IV |
| **C1** | 1 | 1 | C1.1.1 | Meio-Sobrinho(a) Materno 1 | **3** | M / F | V |
| **D1** | **0** | **0** | **D1** | **Avô Paterno** | **2** | M | II |
| **D1** | 1 | 0 | D1.1 | Meio-Tio 1 (filho do avô paterno) | **3** | M / F | III |
| **D2** | 0 | 0 | D2 | Tio-Avô Paterno 1 (irmão do avô paterno) | **3** | M / F | II |
| **E1** | **0** | **0** | **E1** | **Avó Paterna** | **2** | F | II |
| **E1** | 1 | 0 | E1.1 | Meio-Tio 1 (filho da avó paterna) | **3** | M / F | III |
| **F1** | **0** | **0** | **F1** | **Avô Materno** | **2** | M | II |
| **F1** | 1 | 0 | F1.1 | Meio-Tio 1 (filho do avô materno) | **3** | M / F | III |
| **F2** | 0 | 0 | F2 | Tio-Avô Materno 1 (irmão do avô materno) | **3** | M / F | II |
| **G1** | **0** | **0** | **G1** | **Avó Materna** | **2** | F | II |
| **G1** | 1 | 0 | G1.1 | Meio-Tio 1 (filho da avó materna) | **3** | M / F | III |
| **H1** | 0 | 0 | H1 | Bisavô (pai do avô paterno) | **3** | M | I |
| **I1** | 0 | 0 | I1 | Bisavó (mãe do avô paterno) | **3** | F | I |
| **J1** | 0 | 0 | J1 | Bisavô (pai da avó paterna) | **3** | M | I |
| **K1** | 0 | 0 | K1 | Bisavó (mãe da avó paterna) | **3** | F | I |
| **L1** | 0 | 0 | L1 | Bisavô (pai do avô materno) | **3** | M | I |
| **M1** | 0 | 0 | M1 | Bisavó (mãe do avô materno) | **3** | F | I |
| **N1** | 0 | 0 | N1 | Bisavô (pai da avó materna) | **3** | M | I |
| **O1** | 0 | 0 | O1 | Bisavó (mãe da avó materna) | **3** | F | I |

---

## 💡 6. Aplicação no Algoritmo do Heredograma

A partir dessa codificação, o gerador de heredogramas infere automaticamente:
1. **Geração Horizontal (Linha/Row do Grid)**:
   - Bisavós (`H..O`): Linha 1
   - Avós e Tios-Avós (`D..G` com `codB = 0`): Linha 3
   - Primos dos Pais (`D..G` com `codB >= 1`): Linha 5
   - Pais e Tios (`B, C` com `codB = 0`): Linha 5
   - Probando, Irmãos, Meios-Irmãos e Primos (`A` com `codB = 0`, `B/C` com `codB >= 1`): Linha 9 (ou 7)
   - Filhos e Sobrinhos (`A` com `codB >= 1` e `codC = 0`): Linha 11
   - Netos e Sobrinhos-Netos (`A` com `codC >= 1`): Linha 13
2. **Conexões de Descendência e Casamento**:
   - `B1` + `C1` formam o casal parental primário que descende em `A1, A2...`
   - `D1` + `E1` formam os genitores de `B1`
   - `F1` + `G1` formam os genitores de `C1`
   - Os filhos de `codB` conectam-se ao nó de seu respectivo progenitor `codA`.
