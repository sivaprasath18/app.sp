const PDFDocument = require('pdfkit');

const NAVY = '#0B1F3A';
const NAVY_MID = '#16345E';
const GOLD = '#C8A24D';
const SLATE = '#475569';
const LIGHT_BG = '#F1F5F9';

function streamResourcePdf(res, resource) {
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 54, bottom: 54, left: 50, right: 50 },
    info: {
      Title: resource.title,
      Author: 'PHOTORA – Public Photography Awareness Platform',
      Subject: resource.category,
    },
  });

  const safeFileName = `${resource.slug || 'photora-guide'}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFileName}"`);
  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 130).fill(NAVY);
  doc.rect(0, 126, doc.page.width, 4).fill(GOLD);

  doc
    .fillColor(GOLD)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text('PHOTORA  |  PUBLIC PHOTOGRAPHY AWARENESS', 50, 32, { characterSpacing: 1.5 });

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text(resource.title, 50, 54, { width: doc.page.width - 100 });

  doc
    .fillColor('#CBD5E1')
    .font('Helvetica')
    .fontSize(10)
    .text(`Category: ${resource.category}   •   Edition: Indian Legal Framework (2026)`, 50, 102);

  doc.y = 152;

  // Description box
  doc.rect(50, doc.y, doc.page.width - 100, 48).fill(LIGHT_BG);
  doc.rect(50, doc.y, 4, 48).fill(GOLD);
  doc
    .fillColor(NAVY)
    .font('Helvetica-Oblique')
    .fontSize(10)
    .text(resource.description, 64, doc.y + 12, { width: doc.page.width - 128 });

  doc.y += 66;

  // Content Sections
  const sections = Array.isArray(resource.sections) ? resource.sections : [];
  sections.forEach((sec, idx) => {
    if (doc.y > 680) {
      doc.addPage();
      doc.rect(0, 0, doc.page.width, 36).fill(NAVY);
      doc.rect(0, 36, doc.page.width, 2).fill(GOLD);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9).text(`PHOTORA  —  ${resource.title}`, 50, 13);
      doc.y = 58;
    }

    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(13)
      .text(`${idx + 1}. ${sec.heading}`, 50, doc.y);

    doc.moveDown(0.3);
    doc
      .moveTo(50, doc.y)
      .lineTo(140, doc.y)
      .strokeColor(GOLD)
      .lineWidth(1.5)
      .stroke();
    doc.moveDown(0.5);

    if (sec.body) {
      doc
        .fillColor(SLATE)
        .font('Helvetica')
        .fontSize(10.2)
        .text(sec.body, 50, doc.y, { width: doc.page.width - 100, lineGap: 3 });
      doc.moveDown(0.5);
    }

    if (Array.isArray(sec.points) && sec.points.length > 0) {
      sec.points.forEach((pt) => {
        if (doc.y > 725) {
          doc.addPage();
          doc.y = 56;
        }
        const bulletY = doc.y;
        doc.circle(58, bulletY + 5, 2.2).fill(GOLD);
        doc
          .fillColor('#1E293B')
          .font('Helvetica')
          .fontSize(9.8)
          .text(pt, 68, bulletY, { width: doc.page.width - 118, lineGap: 2.5 });
        doc.moveDown(0.35);
      });
    }

    doc.moveDown(0.75);
  });

  // Legal Disclaimer Box
  if (doc.y > 670) doc.addPage();
  const discY = doc.y + 10;
  doc.roundedRect(50, discY, doc.page.width - 100, 68, 4).fill('#FEF9EC').stroke(GOLD);
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .text('EDUCATIONAL DISCLAIMER', 64, discY + 12);
  doc
    .fillColor(SLATE)
    .font('Helvetica')
    .fontSize(8.5)
    .text(
      'This resource is published strictly for public legal awareness and educational purposes. It does not constitute formal legal advice or establish an advocate-client relationship. Rules vary by state, local administration, and specific circumstances. Always verify statutory updates on official government portals (indiacode.nic.in) or consult a qualified advocate.',
      64,
      discY + 26,
      { width: doc.page.width - 128, lineGap: 2 }
    );

  // Footer
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8)
      .text(
        `PHOTORA – Public Photography Awareness   |   Page ${i + 1} of ${range.count}   |   General Awareness Only`,
        50,
        doc.page.height - 34,
        { align: 'center', width: doc.page.width - 100 }
      );
  }

  doc.end();
}

function streamCertificatePdf(res, cert) {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 36, bottom: 36, left: 40, right: 40 },
    info: {
      Title: `PHOTORA Certificate - ${cert.recipient_name}`,
      Author: 'PHOTORA – Public Photography Awareness Platform',
    },
  });

  const safeName = `${cert.certificate_code}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  doc.pipe(res);

  const W = doc.page.width;
  const H = doc.page.height;

  // Background
  doc.rect(0, 0, W, H).fill('#FAFBFD');

  // Outer Navy Border
  doc.rect(20, 20, W - 40, H - 40).lineWidth(8).stroke(NAVY);
  // Inner Gold Border
  doc.rect(34, 34, W - 68, H - 68).lineWidth(2).stroke(GOLD);

  // Decorative corners
  const cSize = 26;
  [[42, 42], [W - 42 - cSize, 42], [42, H - 42 - cSize], [W - 42 - cSize, H - 42 - cSize]].forEach(([x, y]) => {
    doc.rect(x, y, cSize, cSize).lineWidth(0.75).stroke(GOLD);
  });

  // Top Navy Crest Bar
  doc.rect(W / 2 - 140, 56, 280, 32).fill(NAVY);
  doc
    .fillColor(GOLD)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('PHOTORA  ACADEMY', W / 2 - 140, 66, { width: 280, align: 'center', characterSpacing: 3 });

  doc
    .fillColor(NAVY_MID)
    .font('Helvetica-Bold')
    .fontSize(11)
    .text('CERTIFICATE OF COMPLETION', 0, 114, { align: 'center', width: W, characterSpacing: 4 });

  doc
    .fillColor(SLATE)
    .font('Helvetica-Oblique')
    .fontSize(13)
    .text('This is to proudly certify that', 0, 152, { align: 'center', width: W });

  // Recipient Name
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(36)
    .text(cert.recipient_name, 60, 182, { align: 'center', width: W - 120 });

  // Gold underline
  doc.moveTo(W / 2 - 180, 232).lineTo(W / 2 + 180, 232).lineWidth(1.5).stroke(GOLD);

  doc
    .fillColor(SLATE)
    .font('Helvetica')
    .fontSize(13)
    .text('has successfully completed the educational legal awareness program', 80, 250, { align: 'center', width: W - 160 });

  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(19)
    .text(cert.course_title, 80, 276, { align: 'center', width: W - 160 });

  doc
    .fillColor(SLATE)
    .font('Helvetica')
    .fontSize(11)
    .text(
      `covering Indian constitutional freedoms, privacy jurisprudence, BNS 2023 & IT Act safeguards, responsible field ethics, and real-life public photography scenarios.`,
      120,
      308,
      { align: 'center', width: W - 240, lineGap: 3 }
    );

  // Metrics Box
  const boxY = 360;
  doc.roundedRect(W / 2 - 210, boxY, 420, 56, 6).fill(LIGHT_BG).stroke('#CBD5E1');
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(13)
    .text(`${Number(cert.score_percent).toFixed(1)}%`, W / 2 - 190, boxY + 12, { width: 120, align: 'center' })
    .text(`${cert.lessons_completed} Lessons`, W / 2 - 60, boxY + 12, { width: 120, align: 'center' })
    .text(String(cert.issued_at).slice(0, 10), W / 2 + 70, boxY + 12, { width: 120, align: 'center' });
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(8.5)
    .text('ASSESSMENT SCORE', W / 2 - 190, boxY + 32, { width: 120, align: 'center' })
    .text('MODULES COMPLETED', W / 2 - 60, boxY + 32, { width: 120, align: 'center' })
    .text('DATE OF ISSUE', W / 2 + 70, boxY + 32, { width: 120, align: 'center' });

  // Signatures row
  const sigY = 468;
  doc.moveTo(110, sigY).lineTo(290, sigY).lineWidth(1).stroke(NAVY);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(10).text('Program Director', 110, sigY + 8, { width: 180, align: 'center' });
  doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text('PHOTORA Education Initiative', 110, sigY + 22, { width: 180, align: 'center' });

  // Gold Seal in center
  doc.circle(W / 2, sigY - 4, 34).fill(GOLD);
  doc.circle(W / 2, sigY - 4, 28).lineWidth(1).stroke(NAVY);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(8).text('VERIFIED', W / 2 - 26, sigY - 12, { width: 52, align: 'center' });
  doc.fontSize(7).text('AWARENESS', W / 2 - 26, sigY - 2, { width: 52, align: 'center' });

  doc.moveTo(W - 290, sigY).lineTo(W - 110, sigY).lineWidth(1).stroke(NAVY);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(10).text('Certificate ID', W - 290, sigY + 8, { width: 180, align: 'center' });
  doc.fillColor(NAVY_MID).font('Helvetica').fontSize(8.5).text(cert.certificate_code, W - 290, sigY + 22, { width: 180, align: 'center' });

  // Footer note
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(7.5)
    .text(
      'Issued for educational and public legal awareness purposes. This certificate does not confer professional legal accreditation.',
      0,
      H - 56,
      { align: 'center', width: W }
    );

  doc.end();
}

module.exports = {
  streamResourcePdf,
  streamCertificatePdf,
};
