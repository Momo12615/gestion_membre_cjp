"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  CreditCard,
  Download,
  Printer,
  X,
  RotateCw,
  Sparkles,
  QrCode,
  User,
  GraduationCap,
  Phone,
  Mail,
  CheckCircle2,
} from "lucide-react";
import { Membre } from "@/lib/types";
import { CARTE_DEVANT_BASE64, CARTE_DERRIERE_BASE64 } from "@/lib/card-templates-base64";
import { generateQrDataUrl, getMemberQrText } from "@/lib/qr-generator";
import { formatPhoneNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface MemberCardModalProps {
  member: Membre;
  trigger?: React.ReactNode;
}

export function MemberCardModal({ member, trigger }: MemberCardModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeSide, setActiveSide] = useState<"front" | "back">("front");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      // Générer le QR code pour ce membre
      const qrText = getMemberQrText(member);
      const url = generateQrDataUrl(qrText);
      setQrDataUrl(url);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, member]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);


  // Fonction de téléchargement en PNG haute définition (1005 x 591 px)
  const downloadCardPng = async (side: "front" | "back") => {
    setIsGenerating(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1005;
      canvas.height = 591;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const bgImg = new Image();
      bgImg.crossOrigin = "anonymous";
      bgImg.src = side === "front" ? CARTE_DEVANT_BASE64 : CARTE_DERRIERE_BASE64;
      await new Promise((res) => {
        bgImg.onload = res;
      });

      // 1. Dessiner le fond officiel (avec logo CJP et Université de Labé)
      ctx.drawImage(bgImg, 0, 0, 1005, 591);

      if (side === "front") {
        // 2. Dessiner le QR Code officiel avec marge blanche de contraste
        if (qrDataUrl) {
          const qrImg = new Image();
          qrImg.src = qrDataUrl;
          await new Promise((res) => {
            qrImg.onload = res;
          });

          const qrX = 709;
          const qrY = 109;
          const qrSize = 261;

          // Fond blanc net
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(qrX - 4, qrY - 4, qrSize + 8, qrSize + 8);
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
        }
      }

      // Déclencher le téléchargement
      const link = document.createElement("a");
      const filename = `CJP-Carte-${member.last_name.toUpperCase()}-${member.first_name}-${side}.png`;
      link.download = filename;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Erreur lors de la génération de la carte:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  // Impression / PDF individuel en A4 avec Recto et Verso côte à côte
  const printIndividualCardPdf = () => {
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
            padding: 15mm 15mm;
            margin: 0;
          }
          .header-info {
            border-bottom: 2px solid #FEAC03;
            padding-bottom: 10px;
            margin-bottom: 25px;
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
          .card-container {
            display: flex;
            gap: 20px;
            justify-content: center;
            align-items: flex-start;
            margin-top: 20px;
          }
          .card-wrapper {
            text-align: center;
          }
          .card-label {
            font-size: 11px;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            margin-bottom: 8px;
          }
          .card-box {
            position: relative;
            width: 85.6mm;
            height: calc(85.6mm * 591 / 1005);
            border-radius: 3.5mm;
            overflow: hidden;
            border: 1px solid #CBD5E1;
            box-shadow: 0 4px 10px rgba(0,0,0,0.06);
            background-size: 100% 100%;
            background-position: center;
            background-repeat: no-repeat;
          }
          .card-front {
            background-image: url('${CARTE_DEVANT_BASE64}');
          }
          .card-back {
            background-image: url('${CARTE_DERRIERE_BASE64}');
          }
          .qr-box {
            position: absolute;
            right: 3.5%;
            top: 18.5%;
            width: 26%;
            aspect-ratio: 1;
            background: #FFFFFF;
            padding: 2px;
            border-radius: 2px;
          }
          .qr-img {
            width: 100%;
            height: 100%;
            display: block;
          }
          .guide-note {
            margin-top: 35px;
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
            <div class="title">Club des Jeunes Programmeurs • Carte d'Adhérent</div>
            <div class="sub">Membre : <strong>${member.last_name.toUpperCase()} ${member.first_name}</strong> • ${member.licence || ""} ${member.programme || ""}</div>
          </div>
          <div style="text-align: right; font-size: 9px; color: #64748B;">
            Format standard CR-80 (85.6mm × 54mm)<br>
            Section : ${member.section || "Dev Mobile & Site Web"}
          </div>
        </div>

        <div class="card-container">
          <div class="card-wrapper">
            <div class="card-label">Face Avant (Recto)</div>
            <div class="card-box card-front">
              <div class="qr-box">
                <img class="qr-img" src="${qrDataUrl}" alt="QR Code" />
              </div>
            </div>
          </div>

          <div class="card-wrapper">
            <div class="card-label">Face Arrière (Verso)</div>
            <div class="card-box card-back"></div>
          </div>
        </div>

        <div class="guide-note">
          ✂️ <strong>Guide de découpe & plastification :</strong><br>
          Imprimez cette page sur papier cartonné (250g/m² recommandé) ou papier photo. Découpez le recto et le verso suivant les contours, collez-les dos à dos ou insérez-les dans un porte-badge transparent standard format carte de crédit. Le QR code peut être scanné avec n'importe quel smartphone pour vérifier l'authenticité de l'adhérent.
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
        console.error("Erreur impression:", err);
      } finally {
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1200);
      }
    }, 350);
  };

  return (
    <>
      {trigger ? (
        <span onClick={() => setIsOpen(true)}>{trigger}</span>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-1.5 rounded-lg text-[#FFA500] hover:text-[#FFA500] hover:bg-[#FFA500]/10 transition-colors cursor-pointer"
          title="Générer la Carte de Membre (Recto/Verso avec QR Code)"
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
            aria-labelledby="card-modal-title"
          >
            <div
              className="fixed inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            <div className="relative w-full max-w-2xl bg-white dark:bg-[#161616] rounded-2xl sm:rounded-3xl border border-[#E5E5E5] dark:border-[#333333] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-[#0F172A] dark:text-white flex flex-col max-h-[92vh]">
              {/* EN-TÊTE MODAL */}
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FEAC03]/15 flex items-center justify-center text-[#FEAC03] shrink-0 border border-[#FEAC03]/30">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      id="card-modal-title"
                      className="font-heading font-bold text-base sm:text-lg leading-tight flex items-center gap-2"
                    >
                      <span>Carte d&apos;Adhérent Officielle CJP</span>
                      <Badge variant="cjp" size="sm">
                        HD 300 DPI
                      </Badge>
                    </h3>
                    <p className="text-xs text-[#737373] dark:text-[#A3A3A3] mt-0.5">
                      {member.last_name.toUpperCase()} {member.first_name} • {member.licence} {member.programme}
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

              {/* CORPS : VISUEL DE LA CARTE AVEC SELECTEUR RECTO / VERSO */}
              <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 bg-[#F8FAFC]/60 dark:bg-[#121212]">
                {/* SELECTEUR RECTO / VERSO */}
                <div className="flex justify-center">
                  <div className="inline-flex p-1 rounded-xl bg-white dark:bg-[#222222] border border-[#E2E8F0] dark:border-[#333333] shadow-xs">
                    <button
                      type="button"
                      onClick={() => setActiveSide("front")}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        activeSide === "front"
                          ? "bg-[#FEAC03] text-[#0F172A] shadow-xs"
                          : "text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                      }`}
                    >
                      Face Avant (Recto)
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSide("back")}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        activeSide === "back"
                          ? "bg-[#FEAC03] text-[#0F172A] shadow-xs"
                          : "text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                      }`}
                    >
                      Face Arrière (Verso)
                    </button>
                  </div>
                </div>

                {/* VUE DE LA CARTE CR-80 EN TEMPS RÉEL */}
                <div className="flex justify-center">
                  <div
                    className="relative w-full max-w-[480px] aspect-[1005/591] rounded-2xl overflow-hidden shadow-2xl border border-black/10 dark:border-white/10 select-none transition-all duration-300"
                    style={{
                      backgroundImage: `url('${
                        activeSide === "front" ? CARTE_DEVANT_BASE64 : CARTE_DERRIERE_BASE64
                      }')`,
                      backgroundSize: "100% 100%",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                    }}
                  >
                    {activeSide === "front" && qrDataUrl && (
                      /* QR CODE DYNAMIQUE AVEC LOGO CJP */
                      <div
                        className="absolute bg-white p-1 rounded-sm shadow-md"
                        style={{
                          right: "3.5%",
                          top: "18.5%",
                          width: "26%",
                          aspectRatio: "1",
                        }}
                      >
                        <img
                          src={qrDataUrl}
                          alt="QR Code"
                          className="w-full h-full object-contain block"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* INFOS MEMBRE COMPACTES */}
                <div className="bg-white dark:bg-[#1f1f1f] p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#333333] text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#2c2c2c] pb-2">
                    <span className="font-bold text-[#0F172A] dark:text-white flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#FEAC03]" />
                      <span>{member.licence} - {member.programme}</span>
                    </span>
                    <Badge variant="cjp" size="sm">
                      {member.section || "Dev Mobile & Site Web"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#64748B] dark:text-[#A3A3A3]">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#FEAC03]" />
                      <span className="truncate">{member.email || "Non renseigné"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-[#FEAC03]" />
                      <span>{formatPhoneNumber(member.phone)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* PIED DU MODAL AVEC ACTIONS DE TÉLÉCHARGEMENT */}
              <div className="p-3.5 sm:p-4 border-t border-[#E5E5E5] dark:border-[#2b2b2b] shrink-0 bg-[#F8FAFC]/95 dark:bg-[#161616]/95 backdrop-blur-md flex flex-wrap items-center justify-between gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveSide((prev) => (prev === "front" ? "back" : "front"))}
                  className="gap-1.5 cursor-pointer text-xs"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Tourner la carte</span>
                </Button>

                <div className="flex items-center gap-2 ml-auto flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isGenerating}
                    onClick={() => downloadCardPng("front")}
                    className="gap-1.5 cursor-pointer text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Recto (PNG)</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isGenerating}
                    onClick={() => downloadCardPng("back")}
                    className="gap-1.5 cursor-pointer text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Verso (PNG)</span>
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={printIndividualCardPdf}
                    className="gap-1.5 cursor-pointer text-xs font-semibold bg-[#FEAC03] hover:bg-[#FEAC03]/90 text-[#0F172A]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimer Badge (PDF)</span>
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
