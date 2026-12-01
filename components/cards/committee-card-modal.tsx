"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  CreditCard,
  Download,
  Printer,
  X,
  UserCheck,
  Phone,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Organisateur, Membre } from "@/lib/types";
import { CARTE_COMITE_BASE64 } from "@/lib/card-templates-base64";
import { generateQrDataUrl, getOrganisateurQrText } from "@/lib/qr-generator";
import { formatPhoneNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CommitteeCardModalProps {
  organisateur: Organisateur;
  membership?: Membre;
  trigger?: React.ReactNode;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function CommitteeCardModal({
  organisateur,
  membership,
  trigger,
}: CommitteeCardModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);

  const isReinscrit = Boolean(membership);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const qrText = getOrganisateurQrText(organisateur, isReinscrit);
      setQrDataUrl(generateQrDataUrl(qrText));
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, organisateur, isReinscrit]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Téléchargement en PNG Haute Résolution (1360 x 2080 px portrait, Recto uniquement)
  const downloadCardPng = async () => {
    setIsGenerating(true);
    try {
      const W = 1360;
      const H = 2080;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const bgImg = new Image();
      bgImg.crossOrigin = "anonymous";
      bgImg.src = CARTE_COMITE_BASE64;
      await new Promise((res) => {
        bgImg.onload = res;
      });

      // 1. Dessiner le fond officiel Comité Portrait
      ctx.drawImage(bgImg, 0, 0, W, H);

      // 2. Dessiner uniquement le POSTE dans le ruban doré (avec ajustement automatique de taille)
      const posteText = organisateur.role.trim().toUpperCase();
      const maxTextWidth = W * 0.81; // Largeur intérieure du ruban doré
      let fontSize = 64;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#090909";

      do {
        ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        if (ctx.measureText(posteText).width <= maxTextWidth || fontSize <= 28) break;
        fontSize -= 2;
      } while (fontSize > 28);

      ctx.fillText(posteText, W / 2, H * 0.354);

      // 3. Dessiner le grand QR Code officiel au centre
      if (qrDataUrl) {
        const qrImg = new Image();
        qrImg.src = qrDataUrl;
        await new Promise((res) => {
          qrImg.onload = res;
        });

        const qrSize = Math.round(W * 0.45); // 612px
        const qrX = Math.round((W - qrSize) / 2);
        const qrY = Math.round(H * 0.423);

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      }

      const link = document.createElement("a");
      link.download = `CJP-Badge-Comite-${organisateur.last_name.toUpperCase()}-${organisateur.first_name}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Erreur lors de la génération du badge comité:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Impression / PDF individuel en format Portrait agrandi (88 x 134.6 mm, Recto uniquement)
  const printIndividualBadgePdf = () => {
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

    const roleUpper = organisateur.role.trim().toUpperCase();
    const roleFontSize =
      roleUpper.length <= 13 ? "14.5px" : roleUpper.length <= 22 ? "11.5px" : "9.5px";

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
            padding: 15mm;
            margin: 0;
          }
          .header-info {
            border-bottom: 2px solid #FEAC03;
            padding-bottom: 10px;
            margin-bottom: 22px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .title {
            font-size: 15px;
            font-weight: 800;
            text-transform: uppercase;
            color: #0F172A;
          }
          .sub {
            font-size: 10px;
            color: #64748B;
            margin-top: 2px;
          }
          .badge-stage {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-top: 12px;
          }
          .card-label {
            font-size: 11px;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            margin-bottom: 10px;
          }
          .badge-box {
            position: relative;
            width: 88mm;
            height: calc(88mm * 1040 / 680);
            border-radius: 4mm;
            overflow: hidden;
            border: 1px solid #CBD5E1;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
            background-image: url('${CARTE_COMITE_BASE64}');
            background-size: 100% 100%;
            background-position: center;
            background-repeat: no-repeat;
          }
          .poste-overlay {
            position: absolute;
            left: 8%;
            right: 8%;
            top: 32.3%;
            height: 6.2%;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            font-weight: 900;
            font-size: ${roleFontSize};
            line-height: 1.1;
            color: #090909;
            letter-spacing: 0.02em;
            white-space: nowrap;
          }
          .qr-box {
            position: absolute;
            left: 27.5%;
            top: 42.3%;
            width: 45%;
            aspect-ratio: 1;
            background: #FFFFFF;
            padding: 2px;
            border-radius: 4px;
          }
          .qr-img {
            width: 100%;
            height: 100%;
            display: block;
          }
          .guide-note {
            margin-top: 28px;
            padding: 12px;
            background: #F8FAFC;
            border: 1px dashed #94A3B8;
            border-radius: 6px;
            font-size: 9.5px;
            color: #475569;
            line-height: 1.5;
          }
        </style>
      </head>
      <body>
        <div class="header-info">
          <div>
            <div class="title">Club des Jeunes Programmeurs • Badge Comité Officiel</div>
            <div class="sub">
              Responsable : <strong>${escapeHtml(organisateur.first_name)} ${escapeHtml(organisateur.last_name)}</strong> • Poste : ${escapeHtml(organisateur.role)}
            </div>
          </div>
          <div style="text-align: right; font-size: 9px; color: #64748B;">
            Format Portrait Comité (88 × 134,6 mm)<br>
            Recto uniquement • HD 300 DPI
          </div>
        </div>

        <div class="badge-stage">
          <div class="card-label">Face Avant (Recto Uniquement)</div>
          <div class="badge-box">
            <div class="poste-overlay">${escapeHtml(roleUpper)}</div>
            <div class="qr-box">
              <img class="qr-img" src="${qrDataUrl}" alt="QR Code" />
            </div>
          </div>
        </div>

        <div class="guide-note">
          ✂️ <strong>Guide de découpe &amp; porte-badge :</strong><br>
          Ce badge est imprimé en grand format portrait (<strong>88 × 134,6 mm</strong>, recto seul) afin d&apos;offrir une lecture immédiate du poste et un scan rapide du QR code contenant l&apos;identité complète du responsable.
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
        console.error("Erreur impression badge comité:", err);
      } finally {
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1200);
      }
    }, 350);
  };

  // Taille dynamique du poste dans la prévisualisation modale
  const previewRoleClass =
    organisateur.role.length <= 13
      ? "text-[17px] sm:text-[19px]"
      : organisateur.role.length <= 22
      ? "text-[13px] sm:text-[15px]"
      : "text-[10.5px] sm:text-[12px]";

  return (
    <>
      {trigger ? (
        <span onClick={() => setIsOpen(true)}>{trigger}</span>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-1.5 rounded-lg text-[#FFA500] hover:text-[#FFA500] hover:bg-[#FFA500]/10 transition-colors cursor-pointer"
          title="Générer le Badge Comité (Portrait Recto avec QR Code)"
        >
          <CreditCard className="w-4 h-4" />
        </button>
      )}

      {mounted &&
        isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="committee-card-modal-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-xl bg-white dark:bg-[#161616] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#333333] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[#0F172A] dark:text-white flex flex-col max-h-[92vh]">
              {/* EN-TÊTE MODAL */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEAC03]/15 flex items-center justify-center text-[#FEAC03] shrink-0 border border-[#FEAC03]/30">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="committee-card-modal-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight flex items-center gap-2 flex-wrap"
                    >
                      <span>Badge Comité Officiel CJP</span>
                      <Badge variant="cjp" size="sm">
                        Portrait • Recto
                      </Badge>
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      {organisateur.first_name} {organisateur.last_name} • {organisateur.role}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 sm:p-2 rounded-xl text-[#737373] hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F7F7F7] dark:hover:bg-[#262626] transition-colors cursor-pointer"
                  aria-label="Fermer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* CORPS : VISUEL PORTRAIT EN TEMPS RÉEL */}
              <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-[#F8FAFC]/60 dark:bg-[#121212]">
                <div className="flex justify-center">
                  <div
                    className="relative w-full max-w-[270px] sm:max-w-[290px] aspect-[680/1040] rounded-2xl overflow-hidden shadow-2xl border border-black/10 dark:border-white/10 select-none"
                    style={{
                      backgroundImage: `url('${CARTE_COMITE_BASE64}')`,
                      backgroundSize: "100% 100%",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                    }}
                  >
                    {/* POSTE DU COMITÉ */}
                    <div
                      className={`absolute flex items-center justify-center text-center font-black uppercase text-[#090909] tracking-tight px-1 leading-none whitespace-nowrap ${previewRoleClass}`}
                      style={{
                        left: "7.5%",
                        right: "7.5%",
                        top: "32.3%",
                        height: "6.2%",
                      }}
                    >
                      {organisateur.role}
                    </div>

                    {/* GRAND QR CODE CENTRAL */}
                    {qrDataUrl && (
                      <div
                        className="absolute bg-white p-0.5 rounded-sm"
                        style={{
                          left: "27.5%",
                          top: "42.3%",
                          width: "45%",
                          aspectRatio: "1",
                        }}
                      >
                        <img
                          src={qrDataUrl}
                          alt="QR Code Comité"
                          className="w-full h-full object-contain block"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* DONNÉES ENCODÉES DANS LE QR CODE */}
                <div className="bg-white dark:bg-[#1f1f1f] p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#2c2c2c] pb-2">
                    <span className="font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#FEAC03]" />
                      <span>Données encodées dans le QR Code</span>
                    </span>
                    <Badge variant={isReinscrit ? "success" : "warning"} size="sm">
                      {isReinscrit ? "À jour" : "En attente"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#64748B] dark:text-[#A3A3A3]">
                    <div className="truncate font-semibold text-[#0F172A] dark:text-white">
                      {organisateur.last_name.toUpperCase()} {organisateur.first_name}
                    </div>
                    <div className="truncate font-medium text-[#FEAC03]">
                      {organisateur.role}
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                      <span className="truncate">{organisateur.email || "Non renseigné"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-[#FEAC03] shrink-0" />
                      <span>{organisateur.phone ? formatPhoneNumber(organisateur.phone) : "—"}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* PIED DU MODAL AVEC ACTIONS */}
              <div className="p-3.5 sm:p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0 bg-[#F8FAFC]/95 dark:bg-[#161616]/95 backdrop-blur-md flex flex-wrap items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isGenerating}
                  onClick={downloadCardPng}
                  className="gap-1.5 cursor-pointer text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Télécharger Recto (PNG)</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={printIndividualBadgePdf}
                  className="gap-1.5 cursor-pointer text-xs font-semibold bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer Badge (PDF)</span>
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
