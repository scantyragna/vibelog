import { AlertIcon, CheckCircleIcon } from "@/components/icons";

type FlashMessageProps = {
  message?: string;
  tone?: "success" | "error" | "info";
  className?: string;
};

export function FlashMessage({
  message,
  tone = "success",
  className = "",
}: FlashMessageProps) {
  if (!message) return null;

  return (
    <div className={`alert alert-${tone} ${className}`.trim()} role="status">
      {tone === "success" ? (
        <CheckCircleIcon style={{ width: 18, height: 18, flex: "none", marginTop: 2 }} />
      ) : (
        <AlertIcon style={{ width: 18, height: 18, flex: "none", marginTop: 2 }} />
      )}
      <span>{message}</span>
    </div>
  );
}
