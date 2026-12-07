# PulmoScan — Triagem Auxiliar de COVID-19 em Tomografias Pulmonares

Projeto final da disciplina de **Programação Avançada (PA)**. O PulmoScan é um sistema web para o gerenciamento clínico de **médicos**, **pacientes** e **exames de tomografia computadorizada (TC) de tórax**, com um modelo de aprendizado profundo (**Ultralytics YOLO26s-cls** exportado em **ONNX**) que classifica cada tomografia como **COVID-19** ou **Não COVID-19**.

O projeto tem duas partes independentes, que rodam em processos separados e se comunicam por HTTP:

| Parte | Pasta | Tecnologias | Porta padrão |
| :--- | :--- | :--- | :--- |
| **Backend** (API REST) | [`backend/`](backend) | Python 3.14, FastAPI, SQLModel, SQLite, ONNX Runtime | `8000` |
| **Frontend** (interface web) | [`frontend/`](frontend) | React 18, TypeScript, Vite | `5173` |

> **Aviso:** projeto com finalidade exclusivamente acadêmica. As predições do modelo **não substituem avaliação, laudo ou diagnóstico médico profissional** e não possuem validação clínica ou regulatória.

---

## Sumário

1. [Funcionalidades](#1-funcionalidades)
2. [Estrutura do repositório](#2-estrutura-do-repositório)
3. [Como rodar o projeto](#3-como-rodar-o-projeto)
4. [Backend em detalhes](#4-backend-em-detalhes)
5. [Frontend em detalhes](#5-frontend-em-detalhes)
6. [Modelo de IA (ONNX)](#6-modelo-de-ia-onnx)
7. [Endpoints da API](#7-endpoints-da-api)
8. [Exemplos com `curl`](#8-exemplos-com-curl)
9. [Limitações conhecidas](#9-limitações-conhecidas)
10. [Autor](#10-autor)

---

## 1. Funcionalidades

- **Médicos:** cadastro, listagem com busca, edição, exclusão e foto de perfil. Cada médico recebe uma **credencial única gerada automaticamente** no formato `00.000-00`.
- **Pacientes:** cadastro com **validação de CPF**, listagem com busca por nome ou CPF, ficha completa com médico responsável e histórico de exames, edição, exclusão e foto de perfil.
- **Exames:** o usuário envia uma tomografia (JPG ou PNG), vê uma **pré-visualização** da imagem, pode **analisar antes de salvar** e, ao registrar, o servidor classifica a imagem, guarda o arquivo e salva o resultado com o **grau de confiança**.
- **Painel (dashboard):** visão geral com totais de exames, proporção de resultados positivos e negativos e evolução por mês.
- **Exclusão lógica (*soft delete*):** registros excluídos recebem `deleted_at` e somem das listagens, mas o histórico permanece no banco.
- **Tema claro e escuro**, com a escolha salva no navegador.

---

## 2. Estrutura do repositório

```text
final_work/
├── README.md                  # Este arquivo
├── backend/                   # API em FastAPI
│   ├── main.py                # Ponto de entrada: app, lifespan, CORS, arquivos estáticos e routers
│   ├── database.py            # Conexão SQLite, criação das tabelas e dependência SessionDep
│   ├── pyproject.toml         # Dependências (gerenciadas pelo uv)
│   ├── uv.lock                # Lockfile do uv
│   ├── requirements.txt       # Dependências fixas usadas no build Docker
│   ├── Dockerfile             # Imagem Docker da API
│   ├── database.db            # Banco SQLite (criado na primeira execução)
│   ├── uploads/               # Fotos e tomografias enviadas (criado na execução)
│   └── src/
│       ├── modules/
│       │   ├── doctors/       # constants, models, schemas, service, routes
│       │   ├── patients/      # constants, models, schemas, service, routes
│       │   └── exams/
│       │       ├── classification/
│       │       │   ├── best.onnx      # Pesos do modelo
│       │       │   └── inference.py   # Sessão ONNX, pré-processamento e predict_covid
│       │       └── (constants, models, schemas, service, routes)
│       └── shared/
│           ├── models.py      # BaseEntity: UUID, timestamps e soft_delete()
│           ├── schemas.py     # DoctorSummary, PatientSummary, ExamSummary
│           ├── storage.py     # Validação, gravação e remoção de imagens
│           ├── generators/    # Geração da credencial médica
│           └── validators/    # Validação de CPF e de credencial médica
└── frontend/                  # Interface em React + Vite
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx           # Entrada da aplicação e importação dos estilos
        ├── App.tsx            # Layout e escolha da página conforme a rota
        ├── router.tsx         # Roteador próprio baseado em hash (#/patients)
        ├── types.ts           # Tipos TypeScript dos dados da API
        ├── pages/             # Dashboard, Patients, PatientDetail/New/Edit, Doctors, DoctorNew/Edit
        ├── components/        # Sidebar, Topbar, PatientTable, PatientExams, Avatar, etc.
        ├── services/api.ts    # Todas as chamadas HTTP ao backend
        ├── hooks/             # useFetch, useDebounce
        ├── utils/format.ts    # Formatação de datas e nomes
        └── styles/            # CSS (dashboard, patients, forms, details, theme)
```

---

## 3. Como rodar o projeto

O frontend depende do backend, então **suba o backend primeiro** e depois o frontend. Use **dois terminais**.

### 3.1 Backend

**Pré-requisitos:** Python 3.14+ e [`uv`](https://docs.astral.sh/uv/getting-started/installation/).

```bash
cd backend
uv sync
uv run uvicorn main:app --reload
```

- A API fica em **http://127.0.0.1:8000** e a documentação interativa em **http://127.0.0.1:8000/docs**.
- Na primeira execução são criados automaticamente o banco `backend/database.db` e a pasta `backend/uploads/`.
- **Rode sempre de dentro de `backend/`.** Os imports são absolutos a partir dessa pasta (`from src...`, `from database import ...`); rodar de outro diretório causa erro de importação.
- Se aparecer o aviso `VIRTUAL_ENV ... does not match the project environment`, ele é inofensivo: significa que há outro ambiente virtual ativo no terminal. Use `deactivate` ou `uv run --active ...`.

**Alternativa sem `uv`:**

```bash
cd backend
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### 3.2 Frontend

**Pré-requisitos:** Node.js 20+ e npm.

```bash
cd frontend
npm install
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente **http://localhost:5173**.

Por padrão o frontend procura o backend em `http://127.0.0.1:8000`. Se o backend estiver em outro endereço, crie o arquivo `frontend/.env` com:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Reinicie o `npm run dev` depois de alterar o `.env`.

**Outros comandos do frontend:**

```bash
npm run typecheck   # verificação de tipos do TypeScript
npm run build       # build de produção em frontend/dist
npm run preview     # serve o build localmente
```

### 3.3 Backend com Docker (opcional)

```bash
cd backend
docker build -t pulmoscan-api .

# teste rápido
docker run --rm -p 8000:8000 --name pulmoscan pulmoscan-api

# em segundo plano, mantendo as imagens enviadas
docker run -d -p 8000:8000 -v pulmoscan-uploads:/app/uploads --name pulmoscan pulmoscan-api
```

A imagem usa `python:3.14-slim-trixie`, instala só as dependências de execução (`requirements.txt`, sem PyTorch/Ultralytics) e roda com usuário não-root na porta `8000`. O banco `database.db` fica dentro do container; sem volume, os dados somem quando o container é removido.

---

## 4. Backend em detalhes

A API usa uma **arquitetura modular por domínio**: cada módulo (`doctors`, `patients`, `exams`) tem suas constantes, modelos, schemas, serviço (regras de negócio) e rotas. O que é compartilhado fica em `src/shared/`.

### Ciclo de vida (`lifespan`)

Ao iniciar, o servidor:

1. cria as tabelas `doctors`, `patients` e `exams` no SQLite, se ainda não existirem;
2. carrega o modelo `best.onnx` **uma única vez** na memória (`app.state.onnx_session`), reaproveitado em todas as requisições;
3. expõe a pasta `uploads/` em `/uploads` para o frontend exibir fotos e tomografias.

### Fluxo de registro de um exame (`POST /exams/`)

1. Confirma que o paciente e o médico existem e não foram excluídos.
2. Valida formato (JPG/PNG) e tamanho da imagem em memória.
3. Executa a inferência no modelo ONNX **antes de gravar em disco**. Mesmo que o cliente já tenha usado `/exams/predict`, o servidor refaz a classificação para garantir a integridade do registro.
4. Salva a imagem em `uploads/exams/<uuid>.<ext>`.
5. Grava o exame no banco. Se o `commit` falhar, faz `rollback` e apaga o arquivo recém-gravado, evitando arquivos órfãos.

### Regras de domínio

| Entidade | Campos principais | Regras |
| :--- | :--- | :--- |
| **Médico** | `name`, `age` (21–99), `title` (`Dr.`/`Dra.`), `specialization`, `presentation`, `credential` | Credencial única gerada automaticamente (`00.000-00`) |
| **Paciente** | `name`, `birth_date`, `age` (0–100), `sex` (`Masculino`/`Feminino`/`Outro`), `cpf`, `history`, `doctor_id` | CPF validado pelos dígitos verificadores, guardado só com os 11 dígitos e devolvido com máscara |
| **Exame** | `img_path`, `result`, `confidence` (0–1), `observations` (até 1000), `patient_id`, `doctor_id` | O resultado vem do modelo; só as observações podem ser editadas depois |

Os campos calculados `patients_count`, `exams_count` e `last_exam` ignoram registros excluídos logicamente.

---

## 5. Frontend em detalhes

Aplicação de página única (SPA) em **React 18 + TypeScript**, empacotada pelo **Vite**.

- **Roteamento por hash:** o projeto tem um roteador próprio e simples ([`router.tsx`](frontend/src/router.tsx)), sem biblioteca externa. As URLs ficam como `http://localhost:5173/#/patients`.
- **Páginas:**
  - `#/dashboard` — visão geral e gráficos dos exames
  - `#/patients` — lista, busca e cadastro de pacientes; ficha individual com exames
  - `#/doctors` — lista, cadastro e edição de médicos
- **Comunicação com a API:** centralizada em [`services/api.ts`](frontend/src/services/api.ts). Erros de validação do backend são traduzidos para mensagens por campo.
- **Envio de exame:** o formulário em [`PatientExams.tsx`](frontend/src/components/PatientExams.tsx) mostra a pré-visualização da imagem, permite analisar antes de salvar e só então registra o exame.
- **Dados remotos:** o hook `useFetch` cuida de carregamento e erro; `useDebounce` evita uma requisição a cada tecla na busca.

---

## 6. Modelo de IA (ONNX)

- **Arquitetura:** Ultralytics `YOLO26s-cls` (classificação).
- **Arquivo:** `backend/src/modules/exams/classification/best.onnx`.
- **Execução:** `CPUExecutionProvider` do ONNX Runtime, sem necessidade de GPU, CUDA ou PyTorch.
- **Entrada:** `float32`, formato `[1, 3, 224, 224]` (NCHW).
- **Saída:** `float32`, formato `[1, 2]`, com probabilidades já normalizadas por Softmax no próprio grafo.
- **Pré-processamento** (`preprocess_image`):
  1. leitura dos bytes em memória e conversão para RGB;
  2. recorte central quadrado e redimensionamento para `224 × 224`;
  3. conversão para `float32` e normalização de `[0, 255]` para `[0, 1]`;
  4. troca de `(H, W, C)` para `(C, H, W)` e inclusão do eixo de lote.
- **Classes:** índice `0` → `COVID-19`; índice `1` → `Não COVID-19`. A confiança retornada é a probabilidade da classe prevista.

Teste isolado da inferência, sem subir o servidor (a partir de `backend/`):

```bash
uv run python -c "from pathlib import Path; from src.modules.exams.classification.inference import create_onnx_session, predict_covid; s = create_onnx_session(); print(predict_covid(s, Path('CAMINHO_DA_IMAGEM.png').read_bytes()))"
```

---

## 7. Endpoints da API

Documentação interativa (Swagger): `http://127.0.0.1:8000/docs` · ReDoc: `/redoc` · OpenAPI: `/openapi.json`.
Arquivos enviados ficam acessíveis em `http://127.0.0.1:8000/uploads/...`.

### Médicos (`/doctors`)

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/doctors/` | Cadastra médico e gera a credencial (`201`) |
| `GET` | `/doctors/` | Lista médicos. Query: `offset`, `limit`, `search` |
| `GET` | `/doctors/{doctor_id}` | Detalhes do médico e seus pacientes ativos |
| `PATCH` | `/doctors/{doctor_id}` | Atualização parcial |
| `DELETE` | `/doctors/{doctor_id}` | Exclusão lógica (`204`) |
| `PUT` | `/doctors/{doctor_id}/photo` | Envia ou substitui a foto (multipart: `file`) |
| `DELETE` | `/doctors/{doctor_id}/photo` | Remove a foto (`204`) |

### Pacientes (`/patients`)

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/patients/` | Cadastra paciente, validando CPF e médico (`201`) |
| `GET` | `/patients/` | Lista A–Z. Query: `offset`, `limit`, `search` (nome ou CPF), `doctor_id` |
| `GET` | `/patients/{patient_id}` | Ficha com médico, `last_exam` e histórico de exames |
| `PATCH` | `/patients/{patient_id}` | Atualização parcial |
| `DELETE` | `/patients/{patient_id}` | Exclusão lógica (`204`) |
| `PUT` | `/patients/{patient_id}/photo` | Envia ou substitui a foto (multipart: `file`) |
| `DELETE` | `/patients/{patient_id}/photo` | Remove a foto (`204`) |

### Exames (`/exams`)

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/exams/predict` | Prévia da classificação, sem salvar nada (multipart: `file`) |
| `POST` | `/exams/` | Classifica, salva a imagem e registra o exame (multipart: `patient_id`, `doctor_id`, `file`, `observations`) (`201`) |
| `GET` | `/exams/` | Lista do mais recente ao mais antigo. Query: `offset`, `limit`, `patient_id` |
| `GET` | `/exams/{exam_id}` | Exame com resumos de paciente e médico |
| `PATCH` | `/exams/{exam_id}` | Atualiza apenas as observações |
| `DELETE` | `/exams/{exam_id}` | Exclusão lógica (`204`) |

---

## 8. Exemplos com `curl`

```bash
# 1. Cadastrar médico
curl -X POST http://127.0.0.1:8000/doctors/ \
  -H "Content-Type: application/json" \
  -d '{"name": "Carlos Mendes", "age": 42, "title": "Dr.", "specialization": "Pneumologia"}'

# 2. Cadastrar paciente (use o id do médico retornado acima)
curl -X POST http://127.0.0.1:8000/patients/ \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ana Beatriz Souza",
    "cpf": "52998224725",
    "birth_date": "1968-05-14",
    "age": 57,
    "sex": "Feminino",
    "history": "Tosse seca há 4 dias.",
    "doctor_id": "<UUID_DO_MEDICO>"
  }'

# 3. Prévia da classificação (não grava nada)
curl -X POST http://127.0.0.1:8000/exams/predict \
  -F "file=@caminho/para/tomografia.png"

# 4. Registrar exame completo
curl -X POST http://127.0.0.1:8000/exams/ \
  -F "patient_id=<UUID_DO_PACIENTE>" \
  -F "doctor_id=<UUID_DO_MEDICO>" \
  -F "observations=Tomografia axial de tórax sem contraste." \
  -F "file=@caminho/para/tomografia.png"

# 5. Enviar foto de perfil
curl -X PUT http://127.0.0.1:8000/doctors/<UUID_DO_MEDICO>/photo \
  -F "file=@caminho/para/foto.jpg"
```

---

## 9. Limitações conhecidas

- **Uso acadêmico:** o modelo não tem validação clínica. Não use para decisões médicas reais.
- **Sem autenticação:** não há login nem controle de permissões. Em produção com dados de saúde seriam obrigatórios autenticação, HTTPS e adequação à LGPD.
- **CORS aberto** (`allow_origins=["*"]`): facilita o desenvolvimento e deve ser restrito antes de qualquer implantação.
- **SQLite e disco local:** simples para o escopo acadêmico, mas limitados para escrita concorrente e escala. Em produção, prefira PostgreSQL com migrações e armazenamento de objetos.
- **Limite de imagem diferente entre as partes:** o backend aceita imagens de até **10 MB**, mas o frontend anuncia e valida **20 MB**. Arquivos entre 10 e 20 MB passam no frontend e são recusados pelo backend.
- **Formatos:** apenas JPG, JPEG e PNG. Exames volumétricos (DICOM, NIfTI) precisam ser convertidos para imagem 2D antes.
- **Inferência só em CPU:** suficiente para o uso atual; para muitos envios simultâneos seria indicado usar filas ou GPU.
- **Paginação simples:** as listagens usam `offset` e `limit` e devolvem apenas a lista, sem o total de registros.

---

## 10. Autor

**Carlos Vitor Taleires Rodrigues**
Projeto Final — Disciplina de Programação Avançada
