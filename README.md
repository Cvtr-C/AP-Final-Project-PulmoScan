# PulmoScan API — Backend de Triagem Pulmonar de COVID-19 com IA

Backend desenvolvido em **FastAPI** como **projeto final da disciplina de Programação Avançada**. A aplicação oferece uma API REST para o gerenciamento clínico de **médicos**, **pacientes** e **exames de tomografia computadorizada (TC) pulmonar**, integrada a um modelo de aprendizado profundo (**Ultralytics YOLO26s-cls** em formato **ONNX**) para classificação auxiliar de imagens em **COVID-19** ou **Não COVID-19**.

---

## Sumário

1. [Visão Geral e Funcionalidades](#1-visão-geral-e-funcionalidades)
2. [Tecnologias Utilizadas](#2-tecnologias-utilizadas)
3. [Arquitetura e Estrutura do Projeto](#3-arquitetura-e-estrutura-do-projeto)
4. [Como o Sistema Funciona](#4-como-o-sistema-funciona)
5. [Modelo de Inteligência Artificial (ONNX)](#5-modelo-de-inteligência-artificial-onnx)
6. [Como Rodar Localmente com `uv`](#6-como-rodar-localmente-com-uv)
7. [Como Rodar com Docker](#7-como-rodar-com-docker)
8. [Como Acessar a Documentação e os Endpoints](#8-como-acessar-a-documentação-e-os-endpoints)
9. [Exemplos Práticos de Uso](#9-exemplos-práticos-de-uso)
10. [Limitações Conhecidas](#10-limitações-conhecidas)
11. [Autor](#11-autor)

---

## 1. Visão Geral e Funcionalidades

O sistema foi modelado em torno de três entidades principais relacionadas entre si (`Doctor` ↔ `Patient` ↔ `Exam`), com persistência relacional em SQLite e armazenamento local de imagens:

- **Médicos (`doctors`):**
  - Cadastro, listagem com paginação (`offset` e `limit`), busca por nome (`search`), consulta detalhada, atualização parcial (`PATCH`) e exclusão lógica (_soft delete_).
  - Geração automática e única de credencial no formato `00.000-00` com base na ordem de cadastro e idade do médico.
  - Contagem automática de pacientes ativos (`patients_count`) e retorno da lista de pacientes vinculados na rota de detalhe (`GET /doctors/{doctor_id}`).
  - Upload, substituição e remoção de foto de perfil (`PUT` e `DELETE /doctors/{doctor_id}/photo`).

- **Pacientes (`patients`):**
  - Cadastro, listagem paginada ordenada alfabeticamente, busca por nome ou CPF (com ou sem pontuação), filtro por médico responsável (`doctor_id`), consulta detalhada, edição parcial e _soft delete_.
  - Validação e normalização de CPF no banco (armazenado apenas com dígitos e devolvido mascarado como `000.000.000-00`).
  - Cálculo automático da idade (`age`) a partir da data de nascimento (`birth_date`), contagem de exames ativos (`exams_count`) e identificação do exame mais recente (`last_exam`).
  - Retorno do médico responsável (`doctor`) e do histórico de exames (`exams`, do mais recente para o mais antigo) na consulta individual (`GET /patients/{patient_id}`).
  - Upload, substituição e remoção de foto de perfil (`PUT` e `DELETE /patients/{patient_id}/photo`).

- **Exames e Classificação por IA (`exams`):**
  - **Prévia de predição (`POST /exams/predict`):** recebe uma imagem de TC pulmonar, executa o modelo ONNX em memória RAM e retorna classe e confiança sem gravar no banco nem no disco.
  - **Registro completo de exame (`POST /exams/`):** recebe `patient_id`, `doctor_id`, imagem (`JPG`/`JPEG`/`PNG` de até 10 MB) e observações opcionais via `multipart/form-data`, executa a inferência no servidor, salva a tomografia em `uploads/exams/` com nome UUID e persiste o exame no SQLite.
  - Consulta de exames com filtro opcional por paciente (`patient_id`), retorno aninhado dos resumos de `patient` e `doctor`, atualização restrita às observações clínicas (`PATCH`) e _soft delete_.

- **Arquivos Estáticos e Integração Frontend:**
  - Servimento direto de fotos de perfil e tomografias em `/uploads/...` via `StaticFiles`.
  - `CORSMiddleware` habilitado para comunicação direta com aplicações frontend.

---

## 2. Tecnologias Utilizadas

| Camada                        | Tecnologia                                      | Função no Projeto                                                |
| :---------------------------- | :---------------------------------------------- | :--------------------------------------------------------------- |
| **Linguagem**                 | Python 3.14+                                    | Runtime principal da aplicação                                   |
| **Framework Web**             | FastAPI `0.165.0` + Uvicorn `0.54.0`            | API REST, validação automática e documentação OpenAPI            |
| **Banco de Dados e ORM**      | SQLModel `0.0.50` + SQLAlchemy `2.1.9` + SQLite | Modelagem relacional, schemas Pydantic e persistência local      |
| **Inferência de IA**          | ONNX Runtime `1.32.0`                           | Execução do modelo `YOLO26s-cls` em CPU                          |
| **Processamento de Imagem**   | Pillow `13.0.0` + NumPy `2.5.5`                 | Decodificação, recorte central, redimensionamento e tensorização |
| **Upload de Arquivos**        | `python-multipart` `0.0.34`                     | Suporte a formulários `multipart/form-data`                      |
| **Gerenciamento de Ambiente** | `uv`                                            | Resolução de dependências e execução local em desenvolvimento    |
| **Containerização**           | Docker (`python:3.14-slim-trixie`)              | Empacotamento leve e execução isolada da API                     |

---

## 3. Arquitetura e Estrutura do Projeto

O backend segue uma **arquitetura modular por domínio**, separando regras de negócio, modelos de tabela, schemas de entrada/saída e rotas HTTP dentro de cada módulo, com utilitários compartilhados em `src/shared/`.

```text
final_work/
├── main.py                              # Ponto de entrada: FastAPI, lifespan, CORS, StaticFiles e routers
├── database.py                          # Conexão SQLite, criação de tabelas e dependência SessionDep
├── pyproject.toml                       # Configuração do projeto e dependências gerenciadas pelo uv
├── uv.lock                              # Lockfile de dependências do uv
├── requirements.txt                     # Lista fixa de dependências usada no build Docker
├── DockerFile                           # Receita da imagem Docker (Python 3.14 slim, usuário não-root)
├── database.db                          # Banco SQLite (criado automaticamente na primeira execução)
├── uploads/                             # Arquivos enviados (criado automaticamente na execução)
│   ├── doctors/                         # Fotos de perfil dos médicos
│   ├── patients/                        # Fotos de perfil dos pacientes
│   └── exams/                           # Imagens de tomografia pulmonar
└── src/
    ├── modules/
    │   ├── doctors/                     # Módulo de Médicos
    │   │   ├── constants.py             # Enum DoctorTitle (Dr., Dra.)
    │   │   ├── models.py                # Tabela Doctor, relacionamentos e @property patients_count
    │   │   ├── schemas.py               # DoctorCreate, DoctorUpdate, DoctorResponse, DoctorDetailResponse
    │   │   ├── service.py               # CRUD, geração de credencial, busca e gestão de foto
    │   │   └── routes.py                # Endpoints /doctors
    │   ├── patients/                    # Módulo de Pacientes
    │   │   ├── constants.py             # Enum PatientGender
    │   │   ├── models.py                # Tabela Patient, relacionamentos, exams_count e last_exam
    │   │   ├── schemas.py               # PatientCreate, PatientUpdate, PatientResponse, PatientDetailResponse
    │   │   ├── service.py               # CRUD, validação de CPF, busca por nome/CPF e gestão de foto
    │   │   └── routes.py                # Endpoints /patients
    │   └── exams/                       # Módulo de Exames e IA
    │       ├── classification/
    │       │   ├── __init__.py
    │       │   ├── best.onnx            # Modelo YOLO26s-cls exportado em formato ONNX
    │       │   └── inference.py         # Sessão ONNX, pré-processamento e função predict_covid
    │       ├── constants.py             # Enum CovidResult (COVID-19, Não COVID-19)
    │       ├── models.py                # Tabela Exam e chaves estrangeiras para Patient e Doctor
    │       ├── schemas.py               # ExamPredictResponse, ExamUpdate e ExamResponse
    │       ├── service.py               # Prévia, criação com IA, gravação segura e CRUD
    │       └── routes.py                # Endpoints /exams
    └── shared/
        ├── models.py                    # BaseModel com UUID, timestamps e soft_delete()
        ├── schemas.py                   # DoctorSummary, PatientSummary e ExamSummary (sem recursão infinita)
        ├── storage.py                   # Validação, leitura, salvamento e remoção de imagens
        └── generators/
            └── code_doctor_generator.py # Geração e formatação de credenciais médicas (00.000-00)
```

---

## 4. Como o Sistema Funciona

### Ciclo de Vida da Aplicação (`lifespan`)

Ao iniciar o servidor (`main.py`), o gerenciador de contexto `lifespan` executa uma única vez:

1. **`create_db_and_tables()`:** cria o arquivo `database.db` e todas as tabelas (`doctors`, `patients` e `exams`) caso ainda não existam.
2. **`app.state.onnx_session = create_onnx_session()`:** carrega o arquivo `best.onnx` na memória RAM uma única vez. Todas as requisições de inferência reutilizam essa sessão via injeção de dependência (`OnnxSessionDep`), evitando recarregar o modelo a cada upload.
3. **Montagem de mídia:** cria o diretório `uploads/` na raiz e o expõe em `/uploads` via `StaticFiles`.

### Fluxo de Registro de um Exame (`POST /exams/`)

1. Valida se o `patient_id` e o `doctor_id` existem no banco e estão ativos (`deleted_at is None`).
2. Valida extensão (`.jpg`, `.jpeg`, `.png`) e tamanho do arquivo (máximo de `10 MB`) em memória.
3. Executa a inferência no modelo ONNX **em memória RAM**, antes de gravar qualquer arquivo no disco. Mesmo que o frontend tenha chamado `/exams/predict` antes, o servidor recalcula a classificação no `POST /exams/` para garantir a integridade do laudo.
4. Salva a imagem em `uploads/exams/<uuid>.<ext>`.
5. Grava o registro no SQLite. Caso ocorra qualquer exceção durante o `commit`, a transação sofre `rollback` e a imagem recém-gravada é removida do disco para evitar arquivos órfãos.

### Relacionamentos Aninhados e _Soft Delete_

- Para permitir que médicos retornem seus pacientes, pacientes retornem seu médico e exames, e exames retornem paciente e médico sem gerar **imports circulares** nem **recursão infinita** na serialização JSON, os módulos utilizam schemas leves centralizados em `src/shared/schemas.py` (`DoctorSummary`, `PatientSummary` e `ExamSummary`).
- Registros removidos via `DELETE` recebem um timestamp em `deleted_at` (_soft delete_), preservando a integridade referencial do histórico clínico e sendo filtrados automaticamente nas listagens e relacionamentos.

---

## 5. Modelo de Inteligência Artificial (ONNX)

- **Arquitetura:** Ultralytics `YOLO26s-cls` (tarefa `classify`).
- **Arquivo de pesos:** `src/modules/exams/classification/best.onnx`.
- **Provedor de execução:** `CPUExecutionProvider` (execução em CPU via ONNX Runtime, sem dependência de GPU/CUDA ou PyTorch em produção).
- **Especificação dos tensores:**
  - **Entrada (`images`):** `tensor(float)` (`float32`), formato `[1, 3, 224, 224]` (_Batch, Channels, Height, Width_ — padrão NCHW).
  - **Saída (`output0`):** `tensor(float)` (`float32`), formato `[1, 2]` (probabilidades normalizadas com Softmax embutido no grafo ONNX).
- **Pipeline de pré-processamento (`preprocess_image`):**
  1. Leitura direta dos bytes em RAM (`io.BytesIO`) e conversão para 3 canais (`RGB`).
  2. Recorte central quadrado e redimensionamento bilinear para `224 × 224` (`ImageOps.fit`).
  3. Conversão para `np.float32` e normalização de `[0, 255]` para `[0.0, 1.0]`.
  4. Transposição de `(H, W, C)` para `(C, H, W)` e adição da dimensão de lote `(1, 3, 224, 224)`.
- **Mapeamento de classes:**
  - Índice `0` → `COVID-19` (`CovidResult.COVID`)
  - Índice `1` → `Não COVID-19` (`CovidResult.NON_COVID`)

---

## 6. Como Rodar Localmente com `uv`

### Pré-requisitos

- **Python 3.14+**
- **`uv`** instalado ([documentação oficial do uv](https://docs.astral.sh/uv/getting-started/installation/))
- Arquivo do modelo treinado localizado em `src/modules/exams/classification/best.onnx`

### Passo a passo

1. **Clone o repositório e entre na pasta do projeto:**

   ```bash
   git clone <url-do-repositorio>
   cd final_work
   ```

2. **Sincronize o ambiente virtual e instale todas as dependências com `uv`:**

   ```bash
   uv sync
   ```

   > O projeto está configurado no `pyproject.toml` como aplicação (`[tool.uv] package = false`), portanto o `uv` cria e gerencia automaticamente o `.venv` sem tentar empacotar o código como biblioteca.

3. **Inicie o servidor FastAPI em modo de desenvolvimento:**

   ```bash
   uv run uvicorn main:app --reload
   ```

4. **Verifique a inicialização:**
   O servidor estará disponível em **`http://127.0.0.1:8000`**. Na primeira execução, o arquivo `database.db` e o diretório `uploads/` serão criados automaticamente na raiz do projeto.

### Teste isolado do motor de inferência (opcional)

Para validar o modelo ONNX diretamente pelo terminal sem subir o servidor HTTP:

```bash
uv run python -c "from pathlib import Path; from src.modules.exams.classification.inference import create_onnx_session, predict_covid; s = create_onnx_session(); img = Path('CAMINHO_DA_IMAGEM.png').read_bytes(); print(predict_covid(s, img))"
```

### Alternativa sem `uv` (usando `venv` + `requirements.txt`)

```bash
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

---

## 7. Como Rodar com Docker

O projeto inclui um arquivo **`DockerFile`** baseado em `python:3.14-slim-trixie` que instala apenas as dependências enxutas de execução listadas em `requirements.txt` (sem o peso de frameworks de treino como PyTorch/Ultralytics) e executa a aplicação com usuário não-root (`app`) na porta `8000`.

### Pré-requisitos

- **Docker** instalado e em execução.
- Modelo `best.onnx` presente em `src/modules/exams/classification/best.onnx`.

### 1. Construir a imagem Docker

> **Atenção ao nome do arquivo no Linux:** como o arquivo se chama `DockerFile` (com `F` maiúsculo), utilize explicitamente a flag `-f DockerFile` no comando de build.

```bash
docker build -f DockerFile -t pulmoscan-api .
```

### 2. Executar o container

**Execução simples (teste rápido):**

```bash
docker run --rm -p 8000:8000 --name pulmoscan pulmoscan-api
```

**Execução com persistência de imagens (`uploads/`):**

```bash
docker run -d \
  -p 8000:8000 \
  -v "$(pwd)/uploads:/app/uploads" \
  --name pulmoscan \
  pulmoscan-api
```

### 3. Acompanhar os logs e parar o container

```bash
# Ver logs da aplicação
docker logs -f pulmoscan

# Parar e remover o container
docker stop pulmoscan && docker rm pulmoscan
```

A API ficará acessível em **`http://localhost:8000`**.

---

## 8. Como Acessar a Documentação e os Endpoints

Com a aplicação rodando (localmente ou via Docker), acesse:

- **Swagger UI (interface interativa para testar todas as rotas):** `http://127.0.0.1:8000/docs`
- **ReDoc (documentação em formato leitura):** `http://127.0.0.1:8000/redoc`
- **Esquema OpenAPI (JSON):** `http://127.0.0.1:8000/openapi.json`
- **Arquivos estáticos (fotos e tomografias):** `http://127.0.0.1:8000/<image_path_ou_photo_path>`
  - Exemplo: `http://127.0.0.1:8000/uploads/exams/<uuid>.png`

### Tabela de Endpoints

#### Médicos (`/doctors`)

| Método   | Endpoint                     | Parâmetros / Corpo                       | Descrição                                                         |
| :------- | :--------------------------- | :--------------------------------------- | :---------------------------------------------------------------- |
| `POST`   | `/doctors/`                  | JSON (`DoctorCreate`)                    | Cadastra um médico e gera sua credencial única (`201`)            |
| `GET`    | `/doctors/`                  | Query: `offset`, `limit`, `search`       | Lista médicos ativos com paginação e busca por nome               |
| `GET`    | `/doctors/{doctor_id}`       | Path: `doctor_id` (UUID)                 | Retorna detalhes do médico e lista de pacientes ativos vinculados |
| `PATCH`  | `/doctors/{doctor_id}`       | Path: `doctor_id`, JSON (`DoctorUpdate`) | Atualiza parcialmente dados do médico                             |
| `DELETE` | `/doctors/{doctor_id}`       | Path: `doctor_id`                        | Realiza _soft delete_ do médico (`204`)                           |
| `PUT`    | `/doctors/{doctor_id}/photo` | Multipart: `file` (JPG/PNG)              | Adiciona ou substitui a foto de perfil do médico                  |
| `DELETE` | `/doctors/{doctor_id}/photo` | Path: `doctor_id`                        | Remove a foto do disco e limpa `photo_path` (`204`)               |

#### Pacientes (`/patients`)

| Método   | Endpoint                       | Parâmetros / Corpo                              | Descrição                                                               |
| :------- | :----------------------------- | :---------------------------------------------- | :---------------------------------------------------------------------- |
| `POST`   | `/patients/`                   | JSON (`PatientCreate`)                          | Cadastra paciente validando CPF e médico responsável (`201`)            |
| `GET`    | `/patients/`                   | Query: `offset`, `limit`, `search`, `doctor_id` | Lista pacientes ativos (A–Z) com busca por nome/CPF e filtro por médico |
| `GET`    | `/patients/{patient_id}`       | Path: `patient_id` (UUID)                       | Retorna ficha completa com `doctor`, `last_exam` e histórico `exams`    |
| `PATCH`  | `/patients/{patient_id}`       | Path: `patient_id`, JSON (`PatientUpdate`)      | Atualiza parcialmente dados do paciente                                 |
| `DELETE` | `/patients/{patient_id}`       | Path: `patient_id`                              | Realiza _soft delete_ do paciente (`204`)                               |
| `PUT`    | `/patients/{patient_id}/photo` | Multipart: `file` (JPG/PNG)                     | Adiciona ou substitui a foto de perfil do paciente                      |
| `DELETE` | `/patients/{patient_id}/photo` | Path: `patient_id`                              | Remove a foto do disco e limpa `photo_path` (`204`)                     |

#### Exames e IA (`/exams`)

| Método   | Endpoint           | Parâmetros / Corpo                                           | Descrição                                                                 |
| :------- | :----------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------ |
| `POST`   | `/exams/predict`   | Multipart: `file` (JPG/PNG)                                  | Executa predição de prévia via ONNX sem salvar no banco                   |
| `POST`   | `/exams/`          | Multipart: `patient_id`, `doctor_id`, `file`, `observations` | Classifica a tomografia via ONNX, salva imagem e registra o exame (`201`) |
| `GET`    | `/exams/`          | Query: `offset`, `limit`, `patient_id`                       | Lista exames ativos (mais recentes primeiro), filtrável por paciente      |
| `GET`    | `/exams/{exam_id}` | Path: `exam_id` (UUID)                                       | Retorna exame detalhado com resumos de `patient` e `doctor`               |
| `PATCH`  | `/exams/{exam_id}` | Path: `exam_id`, JSON (`ExamUpdate`)                         | Atualiza apenas as observações clínicas do exame                          |
| `DELETE` | `/exams/{exam_id}` | Path: `exam_id`                                              | Realiza _soft delete_ do exame (`204`)                                    |

---

## 9. Exemplos Práticos de Uso

### 1. Cadastrar um médico

```bash
curl -X POST [http://127.0.0.1:8000/doctors/](http://127.0.0.1:8000/doctors/) \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Carlos Mendes",
    "age": 42,
    "title": "Dr."
  }'
```

### 2. Cadastrar um paciente vinculado ao médico

```bash
curl -X POST [http://127.0.0.1:8000/patients/](http://127.0.0.1:8000/patients/) \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ana Beatriz Souza",
    "cpf": "52998224725",
    "birth_date": "1968-05-14",
    "gender": "Feminino",
    "observations": "Histórico de tosse seca há 4 dias.",
    "doctor_id": "<UUID_DO_MEDICO>"
  }'
```

### 3. Testar a predição da IA (sem persistir no banco)

```bash
curl -X POST [http://127.0.0.1:8000/exams/predict](http://127.0.0.1:8000/exams/predict) \
  -F "file=@caminho/para/tomografia.png"
```

### 4. Registrar um exame completo com classificação automática

```bash
curl -X POST [http://127.0.0.1:8000/exams/](http://127.0.0.1:8000/exams/) \
  -F "patient_id=<UUID_DO_PACIENTE>" \
  -F "doctor_id=<UUID_DO_MEDICO>" \
  -F "observations=Tomografia axial de tórax sem contraste." \
  -F "file=@caminho/para/tomografia.png"
```

### 5. Enviar ou substituir foto de perfil (médico ou paciente)

```bash
curl -X PUT [http://127.0.0.1:8000/doctors/](http://127.0.0.1:8000/doctors/)<UUID_DO_MEDICO>/photo \
  -F "file=@caminho/para/foto.jpg"
```

---

## 10. Limitações Conhecidas

- **Finalidade exclusivamente acadêmica:** o sistema foi desenvolvido como ferramenta de estudo e apoio demonstrativo. As classificações geradas pelo modelo ONNX **não substituem avaliação, laudo ou diagnóstico médico profissional** e não possuem validação clínica ou regulatória.
- **Ausência de autenticação e controle de acesso:** os endpoints não implementam autenticação (ex.: OAuth2/JWT) nem controle de permissões por perfil. Em ambiente produtivo com dados médicos reais, seria indispensável adotar autenticação, criptografia em trânsito (HTTPS) e adequação integral à LGPD.
- **CORS permissivo (`allow_origins=["*"]`):** configurado de forma aberta para facilitar testes locais com o frontend; deve ser restrito a origens explícitas antes de qualquer publicação em produção.
- **Persistência em SQLite e disco local:** adequado para desenvolvimento, testes e demonstração acadêmica, mas possui limitações de concorrência em escrita simultânea e escalabilidade horizontal. Para produção, recomenda-se migrar para PostgreSQL (com migrações versionadas via Alembic) e armazenamento de objetos (como S3 ou MinIO).
- **Persistência de dados no Docker:** sem a montagem de volumes externos para `/app/uploads` e para o banco de dados, os registros e imagens gravados dentro do container são perdidos quando o container é removido.
- **Formatos de imagem suportados:** o pipeline aceita exclusivamente imagens bidimensionais nos formatos `JPG`, `JPEG` e `PNG` com limite de `10 MB`. Arquivos médicos volumétricos nativos (como DICOM `.dcm` ou NIfTI `.nii`/`.nii.gz`) precisam ser convertidos previamente para imagem 2D.
- **Execução restrita à CPU:** a sessão ONNX está configurada com `CPUExecutionProvider`. Embora o `YOLO26s-cls` execute em poucos milissegundos por imagem na CPU, cargas simultâneas muito altas exigiriam fila assíncrona ou aceleração por GPU.
- **Paginação simples:** as rotas de listagem utilizam `offset` e `limit` retornando listas diretas, sem envelope com contagem total global de registros no banco.

---

## 11. Autor

**Carlos Vitor Taleires Rodrigues**  
Projeto Final — Disciplina de Programação Avançada  
Contato: `cvtaleires@gmail.com`
