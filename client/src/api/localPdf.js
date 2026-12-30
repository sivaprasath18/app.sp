import { jsPDF } from 'jspdf';

const NAVY = [11, 31, 58];
const NAVY_MID = [22, 52, 94];
const GOLD = [200, 162, 77];
const SLATE = [71, 85, 105];

export function generateResourcePdfBlob(resource) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // Header
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 126, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 122, W, 4, 'F');

  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PHOTORA  |  PUBLIC PHOTOGRAPHY AWARENESS', 46, 36);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(resource.title || 'PHOTORA Guide', W - 92);
  doc.text(titleLines, 46, 62);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Category: ${resource.category || 'Field Guide'}   •   Indian Legal Framework (2026)`, 46, 106);

  let y = 148;
  // Description Box
  doc.setFillColor(241, 245, 249);
  doc.rect(46, y, W - 92, 46, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(46, y, 4, 46, 'F');
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.text(doc.splitTextToSize(resource.description || '', W - 116), 58, y + 18);
  y += 66;

  (resource.sections || []).forEach((sec, idx) => {
    if (y > H - 120) {
      doc.addPage();
      y = 54;
    }
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(`${idx + 1}. ${sec.heading}`, 46, y);
    y += 6;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(1.4);
    doc.line(46, y, 130, y);
    y += 16;

    if (sec.body) {
      doc.setTextColor(...SLATE);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.8);
      const lines = doc.splitTextToSize(sec.body, W - 92);
      doc.text(lines, 46, y);
      y += lines.length * 13 + 8;
    }

    (sec.points || []).forEach((pt) => {
      const lines = doc.splitTextToSize(pt, W - 110);
      if (y + lines.length * 13 > H - 70) {
        doc.addPage();
        y = 54;
      }
      doc.setFillColor(...GOLD);
      doc.circle(54, y - 3, 2.2, 'F');
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(lines, 64, y);
      y += lines.length * 12.5 + 5;
    });
    y += 12;
  });

  if (y > H - 96) {
    doc.addPage();
    y = 54;
  }
  doc.setFillColor(254, 249, 236);
  doc.setDrawColor(...GOLD);
  doc.roundedRect(46, y, W - 92, 60, 4, 4, 'FD');
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('EDUCATIONAL DISCLAIMER', 58, y + 16);
  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    doc.splitTextToSize(
      'General public legal awareness only — not formal legal advice. Rules vary by state, municipality, and venue policy. Verify statutes at indiacode.nic.in or consult a qualified advocate.',
      W - 116
    ),
    58,
    y + 30
  );

  return doc.output('blob');
}

export function generateCertificatePdfBlob(cert) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  doc.setFillColor(250, 251, 253);
  doc.rect(0, 0, W, H, 'F');

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(8);
  doc.rect(20, 20, W - 40, H - 40);

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(2);
  doc.rect(34, 34, W - 68, H - 68);

  doc.setFillColor(...NAVY);
  doc.rect(W / 2 - 140, 58, 280, 32, 'F');
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('PHOTORA ACADEMY', W / 2, 78, { align: 'center' });

  doc.setTextColor(...NAVY_MID);
  doc.setFontSize(11);
  doc.text('CERTIFICATE OF COMPLETION', W / 2, 124, { align: 'center' });

  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(13);
  doc.text('This is to proudly certify that', W / 2, 162, { align: 'center' });

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  doc.text(cert.recipient_name || 'Learner', W / 2, 208, { align: 'center' });

  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.5);
  doc.line(W / 2 - 170, 224, W / 2 + 170, 224);

  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12.5);
  doc.text('has successfully completed the educational legal awareness program', W / 2, 252, { align: 'center' });

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(cert.course_title || 'Public Photography Awareness & Indian Legal Framework', W / 2, 282, { align: 'center' });

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(W / 2 - 210, 328, 420, 56, 6, 6, 'FD');

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`${Number(cert.score_percent).toFixed(1)}%`, W / 2 - 130, 352, { align: 'center' });
  doc.text(`${cert.lessons_completed} Lessons`, W / 2, 352, { align: 'center' });
  doc.text(String(cert.issued_at || '').slice(0, 10), W / 2 + 130, 352, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('ASSESSMENT SCORE', W / 2 - 130, 369, { align: 'center' });
  doc.text('MODULES COMPLETED', W / 2, 369, { align: 'center' });
  doc.text('DATE OF ISSUE', W / 2 + 130, 369, { align: 'center' });

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(1);
  doc.line(120, 466, 290, 466);
  doc.line(W - 290, 466, W - 120, 466);

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Program Director', 205, 482, { align: 'center' });
  doc.text('Certificate ID', W - 205, 482, { align: 'center' });

  doc.setTextColor(...SLATE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('PHOTORA Education Initiative', 205, 496, { align: 'center' });
  doc.text(cert.certificate_code || '', W - 205, 496, { align: 'center' });

  doc.setFillColor(...GOLD);
  doc.circle(W / 2, 462, 32, 'F');
  doc.setDrawColor(...NAVY);
  doc.circle(W / 2, 462, 26, 'S');
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('VERIFIED', W / 2, 459, { align: 'center' });
  doc.text('AWARENESS', W / 2, 469, { align: 'center' });

  return doc.output('blob');
}
