import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logoPath = path.resolve(__dirname, '../../../frontend/public/images/logo.png');

/**
 * ✅ Génère un PDF à partir d'un texte
 * 
 * Les signatures sont insérées À L'INTÉRIEUR des blocs
 * "LE BAILLEUR", "LE MANDATAIRE", etc.
 * 
 * @param {string} text - Le texte du contrat
 * @param {string} fileName - Nom du fichier
 * @param {string|Object} signatureImage - Signature base64 OU { client, director }
 * @returns {Promise<Buffer>} Buffer du PDF
 */
export async function generatePDF(text, fileName, signatureImage = null) {
  return new Promise((resolve, reject) => {
    try {
      const chunks = [];
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        info: {
          Title: fileName || 'Contrat',
          Author: 'SIGB - Société Immobilière de Gestions de Biens',
          Creator: 'SIGB ERP',
          CreationDate: new Date()
        }
      });

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

      // ============================================================
      // ✅ NORMALISATION DES SIGNATURES
      // ============================================================
      const sigObj = typeof signatureImage === 'string'
        ? { client: signatureImage, director: null }
        : {
            client: signatureImage?.client || null,
            director: signatureImage?.director || null
          };

      console.log('🖊️ [generatePDF] Signatures normalisées:', {
        client: sigObj.client ? '✅ présente' : '❌ absente',
        director: sigObj.director ? '✅ présente' : '❌ absente'
      });

      // ============================================================
      // ✅ EN-TÊTE DE PAGE
      // ============================================================
      const addPageHeader = () => {
        doc.save();
        if (fs.existsSync(logoPath)) {
          try {
            doc.image(logoPath, doc.page.margins.left, 20, { fit: [42, 42] });
          } catch (err) {
            console.warn('⚠️ Logo introuvable ou invalide:', err.message);
          }
        }
        doc.fillColor('#173b56').font('Helvetica-Bold').fontSize(10)
          .text('SIGB', doc.page.margins.left + 54, 22);
        doc.font('Helvetica').fontSize(7.5).fillColor('#59666b')
          .text('Société Immobilière de Gestions de Biens', doc.page.margins.left + 54, 34)
          .text('Société à Responsabilité Limitée (SARL)', doc.page.margins.left + 54, 44)
          .text('RCCM N° CI-AGB-01-2026-B1200003', doc.page.margins.left + 54, 54)
          .text("Siège social : Agboville, République de Côte d'Ivoire", doc.page.margins.left + 54, 64);
        doc.moveTo(doc.page.margins.left, 78)
          .lineTo(doc.page.width - doc.page.margins.right, 78)
          .lineWidth(1)
          .strokeColor('#e27459')
          .stroke();
        doc.restore();
        doc.y = 92;
      };

      // ============================================================
      // ✅ PIED DE PAGE
      // ============================================================
      const addPageFooter = () => {
        const footerY = doc.page.height - doc.page.margins.bottom - 12;
        doc.save()
          .fillColor('#78838a')
          .font('Helvetica')
          .fontSize(8)
          .text(
            `Document SIGB - ${fileName || 'Contrat'}`,
            doc.page.margins.left,
            footerY,
            { width: contentWidth, align: 'center' }
          )
          .restore();
      };

      doc.on('pageAdded', addPageHeader);
      addPageHeader();
      doc.font('Helvetica').fontSize(10).fillColor('#263238');

      // ============================================================
      // ✅ RENDU DES CHAMPS (label : valeur)
      // ============================================================
      const renderField = (value) => {
        const separator = value.indexOf(':');
        if (separator < 2 || separator > 48) {
          doc.font('Helvetica').fontSize(10).fillColor('#263238')
            .text(value, { width: contentWidth, lineGap: 2 });
          return;
        }
        const label = value.slice(0, separator + 1);
        const detail = value.slice(separator + 1).trim();
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#173b56')
          .text(label, { continued: true });
        doc.font('Helvetica').fontSize(10).fillColor('#263238')
          .text(` ${detail}`, { width: contentWidth, lineGap: 2 });
      };

      // ============================================================
      // ✅ DÉTECTION DES BLOCS DE SIGNATURE
      // ============================================================
      const isSignatureBlockStart = (value) => {
        const cleaned = value.trim();
        return /^(LE BAILLEUR|LE PRENEUR|LE MANDANT|LE MANDATAIRE|LE CLIENT|L'ACQUÉREUR|L'APPORTEUR|LE MAÎTRE D'OUVRAGE|SIGB \(MAÎTRE D'ŒUVRE\)|SIGB)$/i.test(cleaned);
      };

      const isSignatureLine = (value) => {
        return /^Signature\s*:\s*_+/i.test(value.trim());
      };

      // ✅ Identifier à QUI appartient le bloc (client ou directeur)
      const isClientBlock = (value) => {
        const v = value.trim();
        return /^(LE BAILLEUR|LE PRENEUR|LE MANDANT|LE CLIENT|L'ACQUÉREUR|L'APPORTEUR|LE MAÎTRE D'OUVRAGE)$/i.test(v);
      };

      const isDirectorBlock = (value) => {
        const v = value.trim();
        return /^(LE MANDATAIRE|SIGB \(MAÎTRE D'ŒUVRE\)|SIGB)$/i.test(v);
      };

      // ============================================================
      // ✅ TRAITEMENT DU TEXTE LIGNE PAR LIGNE
      // ============================================================
      const lines = text.split(/\r?\n/);
      let documentTitleRendered = false;
      const contractTitle = /^(MANDAT DE GESTION|CONTRAT DE BAIL|CONTRAT DE VENTE|CONTRAT DE CONSTRUCTION|CONTRAT D'APPORT)/i;

      let currentSignatureBlock = null;

      for (let i = 0; i < lines.length; i++) {
        if (i < 3) continue; // Ignore les 3 premières lignes (en-tête déjà rendu)

        const line = lines[i];
        const value = line.trim();

        // ✅ Ligne vide
        if (!value) {
          doc.moveDown(0.45);
          continue;
        }

        // ✅ Titre principal du contrat
        if (!documentTitleRendered && contractTitle.test(value)) {
          doc.moveDown(0.5);
          doc.save()
            .rect(doc.page.margins.left, doc.y - 4, contentWidth, 34)
            .fill('#173b56')
            .restore();
          doc.font('Helvetica-Bold').fontSize(14).fillColor('#ffffff')
            .text(value, doc.page.margins.left, doc.y + 4, { width: contentWidth, align: 'center' });
          doc.y += 38;
          documentTitleRendered = true;
          continue;
        }

        // ✅ Sous-titre entre parenthèses
        if (value.startsWith('(') && value.endsWith(')')) {
          doc.font('Helvetica-Oblique').fontSize(9).fillColor('#59666b')
            .text(value, { width: contentWidth, align: 'center', lineGap: 2 })
            .moveDown(0.5);
          continue;
        }

        // ✅ Sections (ARTICLE, PRÉAMBULE, ANNEXES, etc.)
        if (
          value.startsWith('ARTICLE') ||
          value.startsWith('PRÉAMBULE') ||
          value.startsWith('CECI EXPOSÉ') ||
          value.startsWith('ANNEXES') ||
          (value.match(/^[A-ZÀ-Ÿ\s]{10,}/) && value.length > 20)
        ) {
          doc.moveDown(0.45);
          doc.save()
            .rect(doc.page.margins.left, doc.y - 2, contentWidth, 20)
            .fill('#edf4f5')
            .restore();
          doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#173b56')
            .text(value, doc.page.margins.left + 8, doc.y + 3, { width: contentWidth - 16, lineGap: 2 });
          doc.y += 24;
          continue;
        }

        // ✅ Puces et tirets
        if (value.startsWith('—') || value.startsWith('•')) {
          doc.font('Helvetica').fontSize(10).fillColor('#263238')
            .text(value, { width: contentWidth - 20, indent: 20, lineGap: 2 });
          continue;
        }

        // ✅ Début d'un bloc de signature
        if (isSignatureBlockStart(value)) {
          currentSignatureBlock = value;
          doc.moveDown(0.6);
          doc.font('Helvetica-Bold').fontSize(11).fillColor('#173b56')
            .text(value, { width: contentWidth, lineGap: 2 });
          continue;
        }

        // ✅ Ligne "Signature : ___" → insérer l'image correspondante
        if (isSignatureLine(value) && currentSignatureBlock) {
          // Déterminer la signature à insérer selon le bloc
          let signatureToInsert = null;
          if (isDirectorBlock(currentSignatureBlock)) {
            signatureToInsert = sigObj.director;
          } else if (isClientBlock(currentSignatureBlock)) {
            signatureToInsert = sigObj.client;
          }

          doc.font('Helvetica').fontSize(10).fillColor('#263238')
            .text('Signature :');
          doc.moveDown(0.3);

          const boxWidth = 220;
          const boxHeight = 75;
          const boxX = doc.page.margins.left + 20;
          const boxY = doc.y;

          // ✅ Encadré toujours affiché
          doc.save()
            .roundedRect(boxX, boxY, boxWidth, boxHeight, 4)
            .fillAndStroke('#fbfaf8', '#d9d5ce')
            .restore();

          if (signatureToInsert) {
            // ✅ Signature présente → insérer l'image
            try {
              const imageBuffer = Buffer.from(
                signatureToInsert.replace(/^data:image\/\w+;base64,/, ''),
                'base64'
              );
              doc.image(imageBuffer, boxX + 10, boxY + 8, {
                fit: [boxWidth - 20, boxHeight - 20],
                align: 'center',
                valign: 'center'
              });

              doc.font('Helvetica').fontSize(7).fillColor('#78838a')
                .text(
                  `Signé le ${new Date().toLocaleDateString('fr-FR')}`,
                  boxX,
                  boxY + boxHeight + 2,
                  { width: boxWidth, align: 'center' }
                );
            } catch (err) {
              console.warn('⚠️ Impossible d\'insérer la signature:', err.message);
              doc.font('Helvetica-Oblique').fontSize(9).fillColor('#a44231')
                .text('Signature non disponible', boxX + 10, boxY + 30,
                  { width: boxWidth - 20, align: 'center' });
            }
          } else {
            // ✅ Pas de signature → "En attente de signature"
            doc.font('Helvetica-Oblique').fontSize(9).fillColor('#9a681b')
              .text('En attente de signature', boxX + 10, boxY + 30,
                { width: boxWidth - 20, align: 'center' });
          }

          doc.y = boxY + boxHeight + 16;
          continue;
        }

        // ✅ Champ normal
        renderField(value);
      }

      // ✅ Pied de page final
      addPageFooter();
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Sauvegarde le PDF sur le disque
 */
export async function savePDF(pdfBuffer, fileName, subFolder = 'contracts') {
  const uploadDir = path.join(__dirname, '../../uploads', subFolder);

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, pdfBuffer);

  return `/uploads/${subFolder}/${fileName}`;
}

/**
 * Récupère un fichier PDF
 */
export async function getPDF(filePath) {
  return new Promise((resolve, reject) => {
    const fullPath = path.join(__dirname, '../..', filePath);
    fs.readFile(fullPath, (err, data) => {
      if (err) reject(err);
      resolve(data);
    });
  });
}

/**
 * Supprime un fichier PDF
 */
export async function deletePDF(filePath) {
  return new Promise((resolve, reject) => {
    const fullPath = path.join(__dirname, '../..', filePath);
    fs.unlink(fullPath, (err) => {
      if (err && err.code !== 'ENOENT') reject(err);
      resolve();
    });
  });
}