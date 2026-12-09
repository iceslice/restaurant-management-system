import { STATUS_LABELS } from "../utils/format";

export default function StatusBadge({ status, label }) {
  const text = label || STATUS_LABELS[status] || status;
  return <span className={`badge badge-${status}`}>{text}</span>;
}
