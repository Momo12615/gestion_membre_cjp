"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteDepense } from "@/actions/depenses";

interface DepenseDeleteButtonProps {
  id: number;
  title: string;
  amount: number;
}

export function DepenseDeleteButton({ id, title, amount }: DepenseDeleteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (
      confirm(
        `Êtes-vous sûr de vouloir supprimer la dépense "${title}" de ${amount.toLocaleString(
          "fr-FR"
        )} GNF ?\n\nLe montant sera réintégré dans le solde en caisse.`
      )
    ) {
      startTransition(async () => {
        const res = await deleteDepense(id);
        if (!res.success) {
          alert(res.error || "Erreur lors de la suppression.");
        } else {
          router.refresh();
        }
      });
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="p-1.5 rounded-lg text-[#737373] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer disabled:opacity-50"
      title="Supprimer cette dépense"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}
