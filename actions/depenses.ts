"use server";

import { db } from "@/lib/db";
import { getCurrentUserOrThrow, canManageUsers } from "@/lib/permissions";
import { DEPENSE_CATEGORIES, DepenseCategory } from "@/lib/types";
import { revalidatePath, updateTag } from "next/cache";

export interface RecordDepenseInput {
  title: string;
  category: DepenseCategory | string;
  amount: number;
  beneficiary?: string;
  notes?: string;
  expense_date: string;
}

export interface UpdateDepenseInput extends RecordDepenseInput {
  id: number;
}

async function ensureDepenseTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS depense (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Autre',
      amount INTEGER NOT NULL,
      beneficiary TEXT,
      notes TEXT,
      expense_date TEXT NOT NULL,
      recorded_by INTEGER NOT NULL REFERENCES user(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function validateDepenseFields(input: RecordDepenseInput): string | null {
  if (!input.title || !input.title.trim()) {
    return "Le motif ou titre de la dépense est requis.";
  }
  const amount = Number(input.amount);
  if (!amount || isNaN(amount) || amount <= 0) {
    return "Le montant de la dépense doit être supérieur à 0 GNF.";
  }
  if (!input.expense_date || !/^\d{4}-\d{2}-\d{2}$/.test(input.expense_date.trim())) {
    return "Veuillez saisir une date valide (AAAA-MM-JJ).";
  }
  return null;
}

function revalidateFinanceCaches() {
  updateTag("depenses");
  updateTag("admin-data");
  revalidatePath("/admin");
  revalidatePath("/bureau");
}

/**
 * Enregistre une nouvelle dépense du club (Super-Admin uniquement)
 */
export async function recordDepense(
  input: RecordDepenseInput
): Promise<{ success: boolean; id?: number; error?: string }> {
  try {
    const user = await getCurrentUserOrThrow();

    if (!canManageUsers(user)) {
      return {
        success: false,
        error: "Seuls les administrateurs peuvent enregistrer une dépense.",
      };
    }

    const validationError = validateDepenseFields(input);
    if (validationError) {
      return { success: false, error: validationError };
    }

    await ensureDepenseTable();

    const title = input.title.trim();
    const category = DEPENSE_CATEGORIES.includes(input.category as DepenseCategory)
      ? input.category
      : "Autre";
    const amount = Math.round(Number(input.amount));
    const beneficiary = input.beneficiary?.trim() || null;
    const notes = input.notes?.trim() || null;
    const expenseDate = input.expense_date.trim();

    const insertRes = await db.execute({
      sql: `
        INSERT INTO depense (title, category, amount, beneficiary, notes, expense_date, recorded_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP);
      `,
      args: [title, category, amount, beneficiary, notes, expenseDate, user.id],
    });

    revalidateFinanceCaches();

    return {
      success: true,
      id: Number(insertRes.lastInsertRowid),
    };
  } catch (err: any) {
    console.error("Erreur recordDepense:", err);
    return {
      success: false,
      error: err.message || "Erreur lors de l'enregistrement de la dépense.",
    };
  }
}

/**
 * Met à jour une dépense existante (Super-Admin uniquement)
 */
export async function updateDepense(
  input: UpdateDepenseInput
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCurrentUserOrThrow();

    if (!canManageUsers(user)) {
      return {
        success: false,
        error: "Seuls les administrateurs peuvent modifier une dépense.",
      };
    }

    const id = Number(input.id);
    if (!id || isNaN(id)) {
      return { success: false, error: "Identifiant de dépense invalide." };
    }

    const validationError = validateDepenseFields(input);
    if (validationError) {
      return { success: false, error: validationError };
    }

    await ensureDepenseTable();

    const title = input.title.trim();
    const category = DEPENSE_CATEGORIES.includes(input.category as DepenseCategory)
      ? input.category
      : "Autre";
    const amount = Math.round(Number(input.amount));
    const beneficiary = input.beneficiary?.trim() || null;
    const notes = input.notes?.trim() || null;
    const expenseDate = input.expense_date.trim();

    await db.execute({
      sql: `
        UPDATE depense
        SET title = ?, category = ?, amount = ?, beneficiary = ?, notes = ?, expense_date = ?
        WHERE id = ?;
      `,
      args: [title, category, amount, beneficiary, notes, expenseDate, id],
    });

    revalidateFinanceCaches();

    return { success: true };
  } catch (err: any) {
    console.error("Erreur updateDepense:", err);
    return {
      success: false,
      error: err.message || "Erreur lors de la modification de la dépense.",
    };
  }
}

/**
 * Supprime une dépense (Super-Admin uniquement)
 */
export async function deleteDepense(
  depenseId: number
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCurrentUserOrThrow();

    if (!canManageUsers(user)) {
      return {
        success: false,
        error: "Seuls les administrateurs peuvent supprimer une dépense.",
      };
    }

    const id = Number(depenseId);
    if (!id || isNaN(id)) {
      return { success: false, error: "Identifiant de dépense invalide." };
    }

    await ensureDepenseTable();

    await db.execute({
      sql: "DELETE FROM depense WHERE id = ?;",
      args: [id],
    });

    revalidateFinanceCaches();

    return { success: true };
  } catch (err: any) {
    console.error("Erreur deleteDepense:", err);
    return {
      success: false,
      error: err.message || "Erreur lors de la suppression de la dépense.",
    };
  }
}
