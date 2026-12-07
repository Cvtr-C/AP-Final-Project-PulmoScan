import type { Patient } from "../types";

import Avatar from "./Avatar";
import { FolderIcon } from "./Icons";
import { Link } from "../router";
import { doctorLabel } from "../utils/format";
import details from "../styles/details.css";

export default function PatientTable({ patients }: { patients: Patient[] }) {
  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Foto</th>
            <th>Nome</th>
            <th>CPF</th>
            <th>Idade</th>
            <th>Sexo</th>
            <th>Médico responsável</th>
            <th className="num">Exames</th>
            <th className="center">Último exame</th>
            <th className="actions">Ações</th>
          </tr>
        </thead>
        <tbody>
          {patients.map((patient) => {
            const result = patient.last_exam?.result;
            const resultClass =
              result === "COVID-19"
                ? "doctor-exam-result doctor-exam-result--positive"
                : "doctor-exam-result doctor-exam-result--negative";
            return (
              <tr key={patient.id}>
                <td>
                  <Avatar photoPath={patient.photo_path} name={patient.name} />
                </td>
                <td className="data-table__name">{patient.name}</td>
                <td className="nowrap">{patient.cpf}</td>
                <td className="nowrap">{patient.age} anos</td>
                <td>{patient.sex}</td>
                <td>{doctorLabel(patient.doctor)}</td>
                <td className="num">{patient.exams_count}</td>
                <td className="center">
                  {result ? (
                    <span className={resultClass}>{result}</span>
                  ) : (
                    "Sem diafnóstico"
                  )}
                </td>
                <td className="actions">
                  <Link
                    to={`/patients/${patient.id}`}
                    className="button button--small"
                  >
                    <FolderIcon size={16} />
                    Ficha
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
