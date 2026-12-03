import { orderStatusLabel } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`status-badge status-${status}`}>
      {orderStatusLabel(status)}
    </span>
  );
}
