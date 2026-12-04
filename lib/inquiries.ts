import { getDb, toPlainRow } from "@/lib/db";
import type {
  InquiryStatus,
  InquiryWithContext,
} from "@/lib/types";

export const INQUIRY_STATUSES: InquiryStatus[] = [
  "new",
  "in_progress",
  "quoted",
  "closed",
];

export function isInquiryStatus(value: string): value is InquiryStatus {
  return (INQUIRY_STATUSES as string[]).includes(value);
}

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function generateInquiryReference(): Promise<string> {
  const db = getDb();
  const exists = db.prepare(
    "SELECT 1 AS found FROM inquiries WHERE reference = ?"
  );

  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = "";
    for (let i = 0; i < 6; i += 1) {
      suffix +=
        REFERENCE_ALPHABET[
          Math.floor(Math.random() * REFERENCE_ALPHABET.length)
        ];
    }

    const reference = `INQ-${suffix}`;
    if (!(await exists.get(reference))) return reference;
  }

  return `INQ-${Date.now().toString(36).toUpperCase()}`;
}

export async function getInquiryById(id: number, ownerId: number): Promise<InquiryWithContext | undefined> {
  return toPlainRow(
    await getDb().prepare(
      `SELECT i.*, c.name AS category_name, c.slug AS category_slug,
              p.name AS product_name, p.slug AS product_slug
       FROM inquiries i
       LEFT JOIN categories c ON c.id = i.category_id
       LEFT JOIN products p ON p.id = i.product_id
       WHERE i.id = ? AND i.owner_id = ?`
    ).get(id, ownerId) as InquiryWithContext | undefined
  );
}

export async function getInquiryByReference(
  reference: string
): Promise<InquiryWithContext | undefined> {
  return toPlainRow(
    await getDb().prepare(
      `SELECT i.*, c.name AS category_name, c.slug AS category_slug,
              p.name AS product_name, p.slug AS product_slug
       FROM inquiries i
       LEFT JOIN categories c ON c.id = i.category_id
       LEFT JOIN products p ON p.id = i.product_id
       WHERE i.reference = ? COLLATE NOCASE`
    ).get(reference) as InquiryWithContext | undefined
  );
}
