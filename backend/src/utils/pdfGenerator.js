import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Génère un PDF à partir d'un texte
 * @param {string} text - Le texte du contrat
 * @param {string} fileName - Nom du fichier
 * @returns {Promise<Buffer>} Buffer du PDF
 */
export async function generatePDF(text, fileName) {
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
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        resolve(buffer);
      });
      doc.on('error', (err) => reject(err));

      doc.font('Helvetica');
      doc.fontSize(10);

      const lines = text.split('\n');

      lines.forEach((line) => {
        if (doc.y > 750) {
          doc.addPage();
        }

        const trimmedLine = line.trim();
        
        if (trimmedLine.startsWith('ARTICLE') || 
            trimmedLine.startsWith('PRÉAMBULE') ||
            trimmedLine.startsWith('CECI EXPOSÉ') ||
            trimmedLine.startsWith('ANNEXES') ||
            (trimmedLine.match(/^[A-Z\s]{10,}/) && trimmedLine.length > 20)) {
          doc.font('Helvetica-Bold');
          doc.fontSize(12);
          doc.text(trimmedLine, { align: 'left' });
          doc.font('Helvetica');
          doc.fontSize(10);
        } else if (trimmedLine.startsWith('—') || trimmedLine.startsWith('●')) {
          doc.text(trimmedLine, { indent: 20 });
        } else if (trimmedLine.includes('Signature') || trimmedLine.includes('bon pour')) {
          doc.text(trimmedLine);
          doc.moveDown(0.5);
        } else {
          doc.text(trimmedLine);
        }
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Sauvegarde le PDF sur le disque
 * @param {Buffer} pdfBuffer - Le buffer du PDF
 * @param {string} fileName - Nom du fichier
 * @param {string} subFolder - Sous-dossier (ex: "contracts/123")
 * @returns {Promise<string>} Chemin du fichier sauvegardé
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
 * @param {string} filePath - Chemin du fichier
 * @returns {Promise<Buffer>} Buffer du PDF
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
 * @param {string} filePath - Chemin du fichier
 * @returns {Promise<void>}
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




