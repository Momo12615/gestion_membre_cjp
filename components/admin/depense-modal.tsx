"use client";

import React, { useState, useEffect, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  TrendingDown,
  X,
  Plus,
  Pencil,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Calendar,
  Tag,
  User,
  FileText,
  Wallet,
} from "lucide-react";
import { recordDepense, updateDepense } from "@/actions/depenses";
import { Depense, DEPENSE_CATEGORIES } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DepenseModalProps {
  depense?: Depense;
  soldeEnCaisse: number;
  trigger?: React.ReactNode;
  className?: string;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function DepenseModal({
  depense,
  soldeEnCaisse,
  trigger,
  className,
}: DepenseModalProps) {
  const isEdit = Boolean(depense);
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(depense?.title || "");
  const [category, setCategory] = useState<string>(
    depense?.category || DEPENSE_CATEGORIES[0]
  );
  const [amount, setAmount] = useState(depense ? String(depense.amount) : "");
  const [expenseDate, setExpenseDate] = useState(
    depense?.expense_date || getTodayIsoDate()
  );
  const [beneficiary, setBeneficiary] = useState(depense?.beneficiary || "");
  const [notes, setNotes] = useState(depense?.notes || "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isPending) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPending]);

  const syncInitialValues = () => {
    setTitle(depense?.title || "");
    setCategory(depense?.category || DEPENSE_CATEGORIES[0]);
    setAmount(depense ? String(depense.amount) : "");
    setExpenseDate(depense?.expense_date || getTodayIsoDate());
    setBeneficiary(depense?.beneficiary || "");
    setNotes(depense?.notes || "");
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleOpen = () => {
    syncInitialValues();
    setIsOpen(true);
  };

  const handleClose = () => {
    if (!isPending) setIsOpen(false);
  };

  const parsedAmount = parseInt(amount.replace(/\D/g, ""), 10) || 0;
  // En modification, réintégrer l'ancien montant dans le disponible virtuel
  const availableBeforeEdit = isEdit && depense ? soldeEnCaisse + depense.amount : soldeEnCaisse;
  const exceedsCash = parsedAmount > 0 && parsedAmount > availableBeforeEdit;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!title.trim()) {
      setErrorMessage("Veuillez préciser le motif de la dépense.");
      return;
    }

    if (!parsedAmount || parsedAmount <= 0) {
      setErrorMessage("Veuillez saisir un montant valide supérieur à 0 GNF.");
      return;
    }

    startTransition(async () => {
      if (isEdit && depense) {
        const res = await updateDepense({
          id: depense.id,
          title: title.trim(),
          category,
          amount: parsedAmount,
          beneficiary: beneficiary.trim() || undefined,
          notes: notes.trim() || undefined,
          expense_date: expenseDate,
        });

        if (!res.success) {
          setErrorMessage(res.error || "Erreur lors de la modification.");
          return;
        }

        setSuccessMessage("Dépense modifiée avec succès !");
        router.refresh();
        setTimeout(() => setIsOpen(false), 600);
      } else {
        const res = await recordDepense({
          title: title.trim(),
          category,
          amount: parsedAmount,
          beneficiary: beneficiary.trim() || undefined,
          notes: notes.trim() || undefined,
          expense_date: expenseDate,
        });

        if (!res.success) {
          setErrorMessage(res.error || "Erreur lors de l'enregistrement.");
          return;
        }

        setSuccessMessage(
          `Dépense de ${parsedAmount.toLocaleString("fr-FR")} GNF enregistrée !`
        );
        router.refresh();
        setTimeout(() => setIsOpen(false), 600);
      }
    });
  };

  return (
    <>
      {trigger ? (
        <span onClick={handleOpen}>{trigger}</span>
      ) : isEdit ? (
        <button
          type="button"
          onClick={handleOpen}
          className={cn(
            "p-1.5 rounded-lg text-[#737373] hover:text-[#FFA500] hover:bg-[#FFA500]/10 transition-colors cursor-pointer",
            className
          )}
          title="Modifier cette dépense"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      ) : (
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={handleOpen}
          className={cn(
            "font-semibold bg-[#FFA500] hover:bg-[#FFA500]/90 text-[#171717] gap-1.5 cursor-pointer shadow-xs",
            className
          )}
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle Dépense</span>
        </Button>
      )}

      {mounted &&
        isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="depense-modal-title"
          >
            <div
              className="fixed inset-0"
              onClick={handleClose}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-lg bg-white dark:bg-[#1a1a1a] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#383838] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[#171717] dark:text-white flex flex-col max-h-[92vh]">
              {/* EN-TÊTE MODAL */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2e2e2e] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-500 shrink-0 border border-rose-500/25">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="depense-modal-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight"
                    >
                      {isEdit ? "Modifier la Dépense" : "Enregistrer une Dépense"}
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      Sortie de caisse officielle du Club des Jeunes Programmeurs
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-xl text-[#737373] hover:text-[#171717] dark:hover:text-white hover:bg-[#F7F7F7] dark:hover:bg-[#262626] transition-colors cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* CORPS DU FORMULAIRE */}
              <form
                id="depense-form"
                onSubmit={handleSubmit}
                className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
              >
                {/* INDICATEUR SOLDE DISPONIBLE */}
                <div className="flex items-center justify-between p-3 rounded-xl bg-[#F7F7F7] dark:bg-[#222222] border border-[#E5E5E5] dark:border-[#333333] text-xs">
                  <span className="flex items-center gap-1.5 text-[#737373] dark:text-[#A3A3A3] font-medium">
                    <Wallet className="w-4 h-4 text-[#FFA500]" />
                    <span>Solde disponible en caisse :</span>
                  </span>
                  <span
                    className={cn(
                      "font-mono font-bold text-sm",
                      availableBeforeEdit >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-500"
                    )}
                  >
                    {availableBeforeEdit.toLocaleString("fr-FR")} GNF
                  </span>
                </div>

                {/* MOTIF / TITRE */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#FFA500]" />
                    <span>Motif / Libellé de la dépense *</span>
                  </label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="ex: Impression des cartes d'adhérents, Achat rallonges..."
                    required
                  />
                </div>

                {/* CATÉGORIE & DATE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-[#FFA500]" />
                      <span>Catégorie *</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-10 px-3 text-xs rounded-xl border border-[#E5E5E5] dark:border-[#383838] bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FFA500]/40 cursor-pointer font-medium"
                    >
                      {DEPENSE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#FFA500]" />
                      <span>Date de la dépense *</span>
                    </label>
                    <Input
                      type="date"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* MONTANT & BÉNÉFICIAIRE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <span>Montant (GNF) *</span>
                    </label>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="ex: 150000"
                      className="font-mono font-bold"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#FFA500]" />
                      <span>Bénéficiaire / Fournisseur</span>
                    </label>
                    <Input
                      value={beneficiary}
                      onChange={(e) => setBeneficiary(e.target.value)}
                      placeholder="ex: Imprimerie Centrale, Trésorier..."
                    />
                  </div>
                </div>

                {/* NOTES */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">
                    Détails / Justificatif (Optionnel)
                  </label>
                  <Input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="ex: Facture N°042, 100 planches plastifiées..."
                  />
                </div>

                {exceedsCash && (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-700 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Attention : ce montant dépasse le solde actuellement versé en caisse (
                      <strong>{availableBeforeEdit.toLocaleString("fr-FR")} GNF</strong>). Le solde en caisse deviendra négatif jusqu&apos;aux prochains versements.
                    </span>
                  </div>
                )}

                {errorMessage && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {successMessage && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}
              </form>

              {/* PIED MODAL */}
              <div className="p-4 border-t border-[#E5E5E5] dark:border-[#2e2e2e] bg-[#F7F7F7]/80 dark:bg-[#161616] flex items-center justify-end gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClose}
                  disabled={isPending}
                  className="cursor-pointer"
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  form="depense-form"
                  variant="primary"
                  size="sm"
                  disabled={isPending}
                  className="bg-[#FFA500] hover:bg-[#FFA500]/90 text-[#171717] font-semibold gap-1.5 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Enregistrement...</span>
                    </>
                  ) : (
                    <span>{isEdit ? "Enregistrer les modifications" : "Valider la dépense"}</span>
                  )}
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
