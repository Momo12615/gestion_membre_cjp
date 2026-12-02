"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { FileText, Printer, X, Info } from "lucide-react";
import { Depense, DEPENSE_CATEGORIES } from "@/lib/types";
import { CJP_LOGO_BASE64 } from "@/lib/cjp-logo-base64";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExportFinancesPdfModalProps {
  depenses: Depense[];
  totalRecettes: number;
  totalVerse: number;
  resteARecuperer: number;
  className?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function ExportFinancesPdfModal({
  depenses,
  totalRecettes,
  totalVerse,
  resteARecuperer,
  className,
}: ExportFinancesPdfModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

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
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const filteredDepenses = useMemo(() => {
    if (selectedCategory === "ALL") return depenses;
    return depenses.filter((d) => d.category === selectedCategory);
  }, [depenses, selectedCategory]);

  const totalDepensesGlobal = useMemo(
    () => depenses.reduce((sum, d) => sum + d.amount, 0),
    [depenses]
  );

  const totalDepensesFiltered = useMemo(
    () => filteredDepenses.reduce((sum, d) => sum + d.amount, 0),
    [filteredDepenses]
  );

  const soldeEnCaisse = totalVerse - totalDepensesGlobal;

  const currentDateFormatted = useMemo(() => {
    return new Date().toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }, []);

  const currentYear = new Date().getFullYear();

  const handlePrint = () => {
    const printFrame = document.createElement("iframe");
    printFrame.style.position = "fixed";
    printFrame.style.right = "0";
    printFrame.style.bottom = "0";
    printFrame.style.width = "0";
    printFrame.style.height = "0";
    printFrame.style.border = "none";
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow?.document;
    if (!doc) return;

    const categoryBadgeLabel =
      selectedCategory === "ALL" ? "Bilan Général de Caisse" : `Catégorie : ${selectedCategory}`;

    const rowsHtml = filteredDepenses
      .map(
        (d, idx) => `
      <tr>
        <td style="text-align: center; font-weight: 700; color: #64748B;">${idx + 1}</td>
        <td style="font-family: monospace; font-size: 8.5px; white-space: nowrap;">
          ${escapeHtml(new Date(d.expense_date).toLocaleDateString("fr-FR"))}
        </td>
        <td>
          <div style="font-weight: 700; color: #0F172A;">${escapeHtml(d.title)}</div>
          ${
            d.notes
              ? `<div style="font-size: 8px; color: #64748B; font-style: italic; margin-top: 1px;">${escapeHtml(
                  d.notes
                )}</div>`
              : ""
          }
        </td>
        <td><span class="cat-pill">${escapeHtml(d.category)}</span></td>
        <td style="color: #475569;">${escapeHtml(d.beneficiary || "—")}</td>
        <td style="color: #64748B; font-size: 8.5px;">${escapeHtml(d.recorded_by_name || "Admin")}</td>
        <td style="text-align: right; font-family: monospace; font-weight: 700; color: #DC2626; white-space: nowrap;">
          -${d.amount.toLocaleString("fr-FR")} GNF
        </td>
      </tr>
    `
      )
      .join("");

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="utf-8">
        <title>&nbsp;</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          @media print {
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              background: #FFFFFF !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
          * {
            box-sizing: border-box;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #0F172A;
            background: #FFFFFF;
            margin: 0;
            padding: 0;
            font-size: 10px;
            line-height: 1.4;
          }
          .print-sheet {
            padding: 12mm 14mm;
          }
          .official-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-bottom: 12px;
            border-bottom: 3px solid #FEAC03;
            margin-bottom: 14px;
          }
          .brand-left {
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .logo-wrapper {
            width: 56px;
            height: 56px;
            border-radius: 50%;
            border: 2px solid #FEAC03;
            padding: 2px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .logo-img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            border-radius: 50%;
          }
          .club-name {
            font-size: 15px;
            font-weight: 800;
            text-transform: uppercase;
            margin: 0;
          }
          .doc-nature {
            font-size: 9.5px;
            font-weight: 700;
            color: #D97706;
            text-transform: uppercase;
            margin-top: 2px;
          }
          .header-meta {
            text-align: right;
          }
          .ref-pill {
            display: inline-block;
            font-size: 8px;
            font-weight: 600;
            color: #64748B;
            background: #F1F5F9;
            border: 1px solid #E2E8F0;
            padding: 2px 6px;
            border-radius: 4px;
            margin-bottom: 4px;
          }
          .section-badge {
            display: inline-block;
            background: #FFFBEB;
            color: #B45309;
            border: 1.5px solid #FEAC03;
            padding: 3px 9px;
            border-radius: 5px;
            font-weight: 700;
            font-size: 9.5px;
            text-transform: uppercase;
          }
          .doc-date {
            font-size: 8.5px;
            color: #64748B;
            margin-top: 4px;
          }
          .kpi-grid {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 8px;
            margin-bottom: 16px;
          }
          .kpi-card {
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 7px 6px;
            text-align: center;
          }
          .kpi-label {
            font-size: 7.5px;
            font-weight: 700;
            color: #64748B;
            text-transform: uppercase;
          }
          .kpi-value {
            font-size: 11px;
            font-weight: 800;
            margin-top: 3px;
            font-family: monospace;
          }
          .table-wrapper {
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            overflow: hidden;
          }
          .table-banner {
            background: #0F172A;
            color: #FFFFFF;
            padding: 6px 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 700;
            font-size: 10.5px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9px;
          }
          thead {
            display: table-header-group;
            background: #F1F5F9;
            border-bottom: 1.5px solid #CBD5E1;
          }
          th {
            padding: 5px 6px;
            text-align: left;
            font-size: 7.5px;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            border-right: 1px solid #E2E8F0;
          }
          th:last-child { border-right: none; }
          td {
            padding: 5px 6px;
            border-bottom: 1px solid #E2E8F0;
            border-right: 1px solid #F1F5F9;
          }
          td:last-child { border-right: none; }
          tr:nth-child(even) td { background: #F8FAFC; }
          .cat-pill {
            display: inline-block;
            font-size: 7.5px;
            font-weight: 700;
            background: #F1F5F9;
            color: #334155;
            border: 1px solid #CBD5E1;
            padding: 1px 5px;
            border-radius: 3px;
            white-space: nowrap;
          }
          .total-row td {
            background: #FFFBEB !important;
            font-weight: 800;
            border-top: 2px solid #FEAC03;
            border-bottom: none;
          }
          .signatures-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 18px;
            margin-top: 24px;
            page-break-inside: avoid;
            break-inside: avoid;
          }
          .sig-card {
            border: 1px solid #E2E8F0;
            border-radius: 6px;
            padding: 8px;
            text-align: center;
            background: #FAFAFA;
          }
          .sig-role {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
          }
          .sig-line {
            border-top: 1px solid #94A3B8;
            margin-top: 40px;
            padding-top: 4px;
            font-size: 8px;
            color: #64748B;
          }
        </style>
      </head>
      <body>
        <div class="print-sheet">
          <div class="official-header">
            <div class="brand-left">
              <div class="logo-wrapper">
                <img class="logo-img" src="${CJP_LOGO_BASE64}" alt="Logo CJP" />
              </div>
              <div>
                <h1 class="club-name">Club des Jeunes Programmeurs</h1>
                <div style="font-size: 8.5px; color: #64748B;">Université de Labé • Trésorerie Officielle</div>
                <div class="doc-nature">★ Bilan Financier &amp; Journal des Dépenses</div>
              </div>
            </div>
            <div class="header-meta">
              <div class="ref-pill">RÉF : CJP-FIN-${currentYear}</div><br>
              <div class="section-badge">${escapeHtml(categoryBadgeLabel)}</div>
              <div class="doc-date">Édité le ${escapeHtml(currentDateFormatted)}</div>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Recettes Totales</div>
              <div class="kpi-value" style="color: #0F172A;">${totalRecettes.toLocaleString("fr-FR")} GNF</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Versé en Caisse</div>
              <div class="kpi-value" style="color: #059669;">${totalVerse.toLocaleString("fr-FR")} GNF</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Reste à Recouvrer</div>
              <div class="kpi-value" style="color: #D97706;">${resteARecuperer.toLocaleString("fr-FR")} GNF</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Total Dépenses</div>
              <div class="kpi-value" style="color: #DC2626;">-${totalDepensesGlobal.toLocaleString("fr-FR")} GNF</div>
            </div>
            <div class="kpi-card" style="border-color: #FEAC03; background: #FFFBEB;">
              <div class="kpi-label" style="color: #B45309;">Solde Net Caisse</div>
              <div class="kpi-value" style="color: ${soldeEnCaisse >= 0 ? "#059669" : "#DC2626"};">
                ${soldeEnCaisse.toLocaleString("fr-FR")} GNF
              </div>
            </div>
          </div>

          <div class="table-wrapper">
            <div class="table-banner">
              <span>Journal des Dépenses (${filteredDepenses.length} opération(s))</span>
              <span style="color: #FEAC03; font-size: 9.5px;">Total affiché : -${totalDepensesFiltered.toLocaleString("fr-FR")} GNF</span>
            </div>
            ${
              filteredDepenses.length === 0
                ? '<div style="padding: 24px; text-align: center; color: #64748B;">Aucune dépense enregistrée pour ce filtre.</div>'
                : `
              <table>
                <thead>
                  <tr>
                    <th style="width: 26px; text-align: center;">N°</th>
                    <th style="width: 68px;">Date</th>
                    <th>Motif &amp; Détails</th>
                    <th style="width: 115px;">Catégorie</th>
                    <th style="width: 100px;">Bénéficiaire</th>
                    <th style="width: 90px;">Enregistré Par</th>
                    <th style="width: 96px; text-align: right;">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                  <tr class="total-row">
                    <td colspan="6" style="text-align: right; text-transform: uppercase; font-size: 8.5px;">
                      Total des dépenses affichées :
                    </td>
                    <td style="text-align: right; font-family: monospace; color: #DC2626;">
                      -${totalDepensesFiltered.toLocaleString("fr-FR")} GNF
                    </td>
                  </tr>
                </tbody>
              </table>
            `
            }
          </div>

          <div class="signatures-grid">
            <div class="sig-card">
              <div class="sig-role">Le Trésorier Général</div>
              <div class="sig-line">Date &amp; Signature</div>
            </div>
            <div class="sig-card">
              <div class="sig-role">Le Secrétaire Général</div>
              <div class="sig-line">Date &amp; Signature</div>
            </div>
            <div class="sig-card">
              <div class="sig-role">Le Président du CJP</div>
              <div class="sig-line">Date, Signature &amp; Cachet</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
      } catch (err) {
        console.error("Erreur export PDF bilan finances:", err);
      } finally {
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1200);
      }
    }, 350);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className={cn(
          "font-semibold border-[#FEAC03]/60 text-[#FEAC03] hover:bg-[#FEAC03]/10 hover:border-[#FEAC03] gap-1.5 cursor-pointer shadow-xs",
          className
        )}
      >
        <FileText className="w-4 h-4 text-[#FEAC03]" />
        <span>Bilan PDF</span>
      </Button>

      {mounted &&
        isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finances-pdf-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-[#161616] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#383838] shadow-2xl overflow-hidden text-[#0F172A] dark:text-white">
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEAC03]/15 flex items-center justify-center text-[#FEAC03] border border-[#FEAC03]/30">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 id="finances-pdf-title" className="font-heading font-bold text-base sm:text-lg">
                      Export Bilan Financier &amp; Dépenses (PDF)
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3]">
                      Récapitulatif officiel de la caisse CJP prêt pour impression
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-xl text-[#737373] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 bg-[#F8FAFC] dark:bg-[#1c1c1c] border-b border-[#E5E5E5] dark:border-[#2b2b2b] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
                <div className="space-y-1 sm:max-w-xs flex-1">
                  <label className="block text-[11px] font-semibold text-[#64748B] dark:text-[#A3A3A3]">
                    Filtrer par catégorie de dépense
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full h-8 px-2.5 text-xs rounded-lg border border-[#FEAC03]/50 bg-white dark:bg-[#1a1a1a] text-[#0F172A] dark:text-white cursor-pointer font-medium"
                  >
                    <option value="ALL">Toutes les catégories ({depenses.length})</option>
                    {DEPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-white dark:bg-[#222222] px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] text-right">
                  <span className="text-[10px] text-[#64748B] dark:text-[#A3A3A3] block">
                    Solde net actuel en caisse
                  </span>
                  <span
                    className={cn(
                      "font-mono font-bold text-xs",
                      soldeEnCaisse >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"
                    )}
                  >
                    {soldeEnCaisse.toLocaleString("fr-FR")} GNF
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-3 bg-[#E2E8F0]/35 dark:bg-[#111111]">
                <div className="bg-white text-[#0F172A] rounded-xl border border-[#E2E8F0] p-4 shadow-sm space-y-3 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[9px] uppercase text-[#64748B] font-bold">Versé en Caisse</div>
                      <div className="font-mono font-extrabold text-emerald-700">
                        {totalVerse.toLocaleString("fr-FR")} GNF
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[9px] uppercase text-[#64748B] font-bold">Total Dépenses</div>
                      <div className="font-mono font-extrabold text-rose-600">
                        -{totalDepensesGlobal.toLocaleString("fr-FR")} GNF
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#FFFBEB] border border-[#FEAC03]/50">
                      <div className="text-[9px] uppercase text-amber-800 font-bold">Solde Net Caisse</div>
                      <div className="font-mono font-extrabold text-[#0F172A]">
                        {soldeEnCaisse.toLocaleString("fr-FR")} GNF
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="text-[9px] uppercase text-[#64748B] font-bold">Lignes Affichées</div>
                      <div className="font-mono font-extrabold text-[#0F172A]">
                        {filteredDepenses.length}
                      </div>
                    </div>
                  </div>

                  {filteredDepenses.length === 0 ? (
                    <div className="py-8 text-center text-[#64748B] bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
                      Aucune dépense à afficher.
                    </div>
                  ) : (
                    <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                      <table className="w-full text-left text-[10px]">
                        <thead className="bg-[#F1F5F9] text-[#475569] uppercase font-bold text-[8.5px]">
                          <tr>
                            <th className="p-2">Date</th>
                            <th className="p-2">Motif</th>
                            <th className="p-2">Catégorie</th>
                            <th className="p-2 text-right">Montant</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0]">
                          {filteredDepenses.map((d) => (
                            <tr key={d.id}>
                              <td className="p-2 font-mono text-[#64748B] whitespace-nowrap">
                                {new Date(d.expense_date).toLocaleDateString("fr-FR")}
                              </td>
                              <td className="p-2 font-semibold text-[#0F172A]">{d.title}</td>
                              <td className="p-2 text-[#475569]">{d.category}</td>
                              <td className="p-2 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                                -{d.amount.toLocaleString("fr-FR")} GNF
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] bg-[#F8FAFC] dark:bg-[#161616] flex items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] text-[#64748B] dark:text-[#A3A3A3] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                  <span>Inclut les signatures officielles Trésorier / SG / Président.</span>
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsOpen(false)}>
                    Fermer
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handlePrint}
                    className="bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A] font-semibold gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimer / PDF</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
