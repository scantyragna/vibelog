import { StoreShell } from "@/components/store/store-shell";

export const dynamic = "force-dynamic";

export default function InkAndPressLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StoreShell>{children}</StoreShell>;
}
