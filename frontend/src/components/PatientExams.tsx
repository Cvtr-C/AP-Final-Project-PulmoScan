import type { Patient, Exam, Doctor, DoctorSummary } from "../types";

import { useEffect, useState } from "react";
import ResultBadge from "./ResultBadge";
import StateMessage from "./StateMessage";
import useFetch from "../hooks/useFetch";
import {
  createExam,
  deleteExam,
  getAllDoctors,
  getPhotoUrl,
  predictExam,
  updateExam,
} from "../services/api";
import { doctorLabel, formatDateTime } from "../utils/format";
import {
  CalendarIcon,
  EyeIcon,
  ImageIcon,
  LayersIcon,
  NoteIcon,
  PlusIcon,
  SaveIcon,
  StethoscopeIcon,
  TrashIcon,
  XIcon,
  AlertIcon,
} from "./Icons";

const MAX_IMAGE_SIZE = 20 * 1024 * 1024;

function ExamImage({
  path,
  alt = "Imagem de tomografia",
  large = false,
}: {
  path?: string | null;
  alt?: string;
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const url = getPhotoUrl(path);
  if (!url || failed) {
    return (
      <div
        className={`exam-image-placeholder${large ? " exam-image-placeholder--large" : ""}`}
      >
        <ImageIcon size={large ? 42 : 26} />
        <span>Imagem indisponível</span>
      </div>
    );
  }
  return (
    <img
      className={large ? "exam-view-image" : "exam-item__thumb"}
      src={url}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}

export default function PatientExams({
  patient,
  onChanged,
}: {
  patient: Patient;
  onChanged?: () => Promise<unknown> | void;
}) {
  const [exams, setExams] = useState(patient.exams ?? []);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [editingExam, setEditingExam] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const doctorsFetch = useFetch(getAllDoctors, []);
  const doctors = doctorsFetch.data ?? [];

  useEffect(() => setExams(patient.exams ?? []), [patient.exams]);

  async function refresh() {
    if (onChanged) await onChanged();
  }

  async function handleCreate({ file, doctorId, observations }) {
    setBusy(true);
    setError("");
    try {
      const created = await createExam({
        patientId: patient.id,
        doctorId,
        file,
        observations,
      });
      setExams((old) => [created, ...old.filter((e) => e.id !== created.id)]);
      setShowCreate(false);
      await refresh();
    } catch (e) {
      setError(e.message || "Não foi possível cadastrar o exame.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(exam) {
    if (!window.confirm("Tem certeza que deseja excluir este exame?")) return;
    setBusy(true);
    setError("");
    try {
      await deleteExam(exam.id);
      setExams((old) => old.filter((e) => e.id !== exam.id));
      setSelectedExam(null);
      await refresh();
    } catch (e) {
      setError(e.message || "Não foi possível excluir o exame.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate(examId, observations) {
    setBusy(true);
    setError("");
    try {
      const updated = await updateExam(examId, {
        observations: observations.trim() || null,
      });
      setExams((old) =>
        old.map((e) => (e.id === examId ? { ...e, ...updated } : e)),
      );
      setEditingExam(null);
      if (selectedExam?.id === examId)
        setSelectedExam({ ...selectedExam, ...updated });
      await refresh();
    } catch (e) {
      setError(e.message || "Não foi possível atualizar as observações.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card patient-exams">
      <div className="card__toolbar">
        <h2 className="card-heading card-heading--large">
          <LayersIcon size={24} /> Exames do Paciente{" "}
          <span className="exam-count">{exams.length}</span>
        </h2>
        <button
          type="button"
          className="button button--teal"
          onClick={() => {
            setShowCreate((v) => !v);
            setError("");
          }}
        >
          {showCreate ? <XIcon size={18} /> : <PlusIcon size={18} />}
          {showCreate ? "Cancelar" : "Adicionar exame"}
        </button>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          <AlertIcon size={18} />
          {error}
        </div>
      )}
      {showCreate && (
        <ExamCreateForm
          patient={patient}
          doctors={doctors}
          doctorsLoading={doctorsFetch.loading}
          onCancel={() => setShowCreate(false)}
          onSubmit={handleCreate}
          busy={busy}
        />
      )}

      {exams.length === 0 ? (
        <StateMessage kind="empty">
          Este paciente ainda não possui exames registrados. Clique em
          “Adicionar exame” para cadastrar a primeira tomografia.
        </StateMessage>
      ) : (
        <ul className="exam-list">
          {exams.map((exam, index) => (
            <li key={exam.id} className="exam-item">
              <ExamImage path={exam.img_path} />
              <div className="exam-item__info">
                <h3>Exame #{String(exams.length - index).padStart(3, "0")}</h3>
                <p>
                  <CalendarIcon size={16} /> {formatDateTime(exam.created_at)}
                </p>
                <p>
                  <StethoscopeIcon size={16} />{" "}
                  {doctorLabel(
                    exam.doctor ||
                      doctors.find((d) => d.id === exam.doctor_id) ||
                      patient.doctor,
                  )}
                </p>
                {exam.observations && (
                  <p className="exam-item__note">
                    <NoteIcon size={16} /> {exam.observations}
                  </p>
                )}
              </div>
              <ResultBadge result={exam.result} confidence={exam.confidence} />
              <div className="exam-item__actions">
                <button
                  type="button"
                  className="button button--outline button--small"
                  onClick={() => setSelectedExam(exam)}
                >
                  <EyeIcon size={17} /> Visualizar
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Editar observações"
                  title="Editar observações"
                  onClick={() => setEditingExam(exam)}
                >
                  <NoteIcon size={17} />
                </button>
                <button
                  type="button"
                  className="icon-button icon-button--danger"
                  aria-label="Excluir exame"
                  title="Excluir exame"
                  disabled={busy}
                  onClick={() => handleDelete(exam)}
                >
                  <TrashIcon size={17} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selectedExam && (
        <ExamDialog
          exam={selectedExam}
          doctor={
            selectedExam.doctor ||
            doctors.find((d) => d.id === selectedExam.doctor_id) ||
            patient.doctor
          }
          onClose={() => setSelectedExam(null)}
        />
      )}
      {editingExam && (
        <ExamEditDialog
          exam={editingExam}
          onClose={() => setEditingExam(null)}
          onSave={(text) => handleUpdate(editingExam.id, text)}
          busy={busy}
        />
      )}
    </section>
  );
}

function ExamCreateForm({
  patient,
  doctors,
  doctorsLoading,
  onCancel,
  onSubmit,
  busy,
}: {
  patient: Patient;
  doctors: Doctor[];
  doctorsLoading: boolean;
  onCancel: () => void;
  onSubmit: (data: {
    file: File;
    doctorId: string;
    observations: string;
  }) => Promise<void>;
  busy: boolean;
}) {
  const [file, setFile] = useState(null);
  const [doctorId, setDoctorId] = useState(patient.doctor_id || "");
  const [observations, setObservations] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function selectFile(event) {
    const selected = event.target.files?.[0] || null;
    if (!selected) return;
    if (!["image/jpeg", "image/png"].includes(selected.type)) {
      setError("Imagem inválida. Envie um arquivo JPG ou PNG.");
      event.target.value = "";
      return;
    }
    if (selected.size > MAX_IMAGE_SIZE) {
      setError("A imagem ultrapassa o limite de 20 MB.");
      event.target.value = "";
      return;
    }
    setFile(selected);
    setPrediction(null);
    setError("");
    event.target.value = "";
  }

  async function previewPrediction() {
    if (!file) {
      setError("Selecione uma imagem de tomografia antes de analisar.");
      return;
    }
    setPredicting(true);
    setError("");
    try {
      setPrediction(await predictExam(file));
    } catch (e) {
      setError(e.message || "Não foi possível analisar a imagem.");
    } finally {
      setPredicting(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (!file) {
      setError("Selecione a imagem do exame.");
      return;
    }
    if (!doctorId) {
      setError("Selecione o médico responsável pelo exame.");
      return;
    }
    setError("");
    await onSubmit({ file, doctorId, observations });
  }

  return (
    <form className="exam-create-form" onSubmit={submit}>
      <h3>Novo exame de tomografia</h3>
      <div className="exam-create-grid">
        <div className="field">
          <label className="field__label">
            Imagem do exame <span className="field__required">*</span>
            <input
              className="plain-input"
              type="file"
              accept="image/png,image/jpeg"
              onChange={selectFile}
            />
          </label>
          <span className="field__hint">Formatos JPG ou PNG • até 10 MB</span>
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Pré-visualização da tomografia"
              style={{
                display: "block",
                width: "100%",
                maxHeight: 320,
                objectFit: "contain",
                marginTop: 12,
                borderRadius: 8,
                background: "#000",
              }}
            />
          )}
          {file && (
            <div className="exam-selected-file">
              <ImageIcon size={17} />
              {file.name}
              <button
                type="button"
                className="plain-link"
                onClick={() => {
                  setFile(null);
                  setPrediction(null);
                }}
              >
                Remover
              </button>
            </div>
          )}
        </div>
        <div className="field">
          <label className="field__label">
            Médico responsável <span className="field__required">*</span>
            <select
              className="plain-input"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
            >
              <option value="">Selecione o médico…</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {doctorLabel(d)}
                </option>
              ))}
            </select>
          </label>
          {doctorsLoading && (
            <span className="field__hint">Carregando médicos…</span>
          )}
        </div>
      </div>
      <div className="field">
        <label className="field__label">
          Observações clínicas
          <textarea
            className="plain-input"
            rows={3}
            maxLength={1000}
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Adicione observações sobre este exame (opcional)."
          />
        </label>
        <span className="field__hint">
          {observations.length}/1000 caracteres
        </span>
      </div>
      {error && (
        <div className="alert alert--error" role="alert">
          <AlertIcon size={18} />
          {error}
        </div>
      )}
      {prediction && (
        <div className="exam-prediction">
          <strong>Pré-análise da imagem</strong>
          <ResultBadge
            result={prediction.result}
            confidence={prediction.confidence}
          />
          <span>O resultado definitivo será registrado ao salvar o exame.</span>
        </div>
      )}
      <p className="exam-medical-note">
        A classificação automática é um recurso de apoio e não substitui a
        avaliação de um profissional de saúde.
      </p>
      <div className="exam-form-actions">
        <button
          type="button"
          className="button button--outline"
          disabled={!file || predicting || busy}
          onClick={previewPrediction}
        >
          {predicting ? "Analisando…" : "Analisar imagem"}
        </button>
        <div>
          <button
            type="button"
            className="button"
            onClick={onCancel}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="button button--teal"
            disabled={busy || predicting}
          >
            {busy ? "Salvando exame…" : "Salvar exame"}
          </button>
        </div>
      </div>
    </form>
  );
}

function ExamDialog({
  exam,
  doctor,
  onClose,
}: {
  exam: Exam;
  doctor?: DoctorSummary | null;
  onClose: () => void;
}) {
  return (
    <div
      className="exam-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="exam-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exam-dialog-title"
      >
        <div className="exam-modal__header">
          <h2 id="exam-dialog-title">Detalhes do exame</h2>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            <XIcon size={18} />
          </button>
        </div>
        <ExamImage path={exam.img_path} large />
        <div className="exam-modal__meta">
          <p>
            <b>Data:</b> {formatDateTime(exam.created_at)}
          </p>
          <p>
            <b>Médico:</b> {doctor ? doctorLabel(doctor) : "Não informado"}
          </p>
          <p>
            <b>Resultado:</b> {exam.result}
          </p>
          <p>
            <b>Confiança:</b> {(Number(exam.confidence) * 100).toFixed(1)}%
          </p>
          {exam.observations && (
            <p>
              <b>Observações:</b> {exam.observations}
            </p>
          )}
        </div>
        <div className="exam-modal__footer">
          <button
            className="button button--primary"
            type="button"
            onClick={onClose}
          >
            Fechar
          </button>
        </div>
      </section>
    </div>
  );
}

function ExamEditDialog({
  exam,
  onClose,
  onSave,
  busy,
}: {
  exam: Exam;
  onClose: () => void;
  onSave: (observations: string) => void;
  busy: boolean;
}) {
  const [observations, setObservations] = useState(exam.observations || "");
  return (
    <div
      className="exam-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="exam-modal exam-edit-modal"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(observations);
        }}
      >
        <div className="exam-modal__header">
          <h2>Editar observações</h2>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            <XIcon size={18} />
          </button>
        </div>
        <div className="field">
          <label className="field__label">
            Observações clínicas
            <textarea
              className="plain-input"
              rows={5}
              maxLength={1000}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
            />
          </label>
          <span className="field__hint">
            {observations.length}/1000 caracteres
          </span>
        </div>
        <div className="exam-modal__footer">
          <button
            className="button"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            className="button button--primary"
            type="submit"
            disabled={busy}
          >
            <SaveIcon size={17} />
            {busy ? "Salvando…" : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}
