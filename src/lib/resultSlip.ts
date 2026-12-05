import schoolBadge from '@/assets/school-badge.jpeg';
import { EducationLevel, gradingLegend, levelLabel, marksToDescriptor, marksToGrade, marksToPoints } from './grading';

const absoluteUrl = (src: string) => {
  try {
    return new URL(src, window.location.href).href;
  } catch {
    return src;
  }
};

interface ResultData {
  studentName: string;
  admissionNumber: string;
  className: string;
  academicYear: string;
  term: string;
  subjects: { label: string; marks: number | null }[];
  total: number;
  grade: string;
  position: number | null;
  level?: EducationLevel;
  photoUrl?: string | null;
}

export function generateResultSlipHTML(data: ResultData): string {
  const level: EducationLevel = data.level ?? 'O';
  const pointsBased = level === 'A';
  const activeSubjects = data.subjects.filter(s => s.marks != null);
  const maxTotal = activeSubjects.length * 100;
  const totalPoints = activeSubjects.reduce((sum, s) => sum + marksToPoints(s.marks, level), 0);

  const lastColHeader = pointsBased ? 'Points' : 'Achievement';
  const subjectRows = activeSubjects
    .map(
      (s, i) => `
    <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#fff'}">
      <td style="padding:8px 12px;border:1px solid #e2e8f0">${s.label}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center">${s.marks}%</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center">${marksToGrade(s.marks, level)}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center">${
        pointsBased ? marksToPoints(s.marks, level) : marksToDescriptor(s.marks, level)
      }</td>
    </tr>`
    )
    .join('');

  return `
    <html>
    <head><title>Result Slip - ${data.studentName}</title></head>
    <body style="font-family:Arial,sans-serif;max-width:700px;margin:0 auto;padding:20px">
      <div style="display:flex;align-items:center;gap:16px;border-bottom:3px solid #1e40af;padding-bottom:16px;margin-bottom:20px">
        <img src="${absoluteUrl(schoolBadge)}" alt="Mbogo College School badge" style="width:80px;height:80px;border-radius:50%;object-fit:cover" />
        <div style="flex:1;text-align:center">
          <h1 style="color:#1e40af;margin:0">MBOGO COLLEGE SCHOOL</h1>
          <p style="color:#666;margin:4px 0;font-style:italic">"Education is Value"</p>
          <h2 style="color:#334155;margin:12px 0 0;font-size:18px">${levelLabel(level).toUpperCase()} STUDENT RESULT SLIP</h2>
        </div>
        ${
          data.photoUrl
            ? `<img src="${data.photoUrl}" alt="${data.studentName}" style="width:80px;height:100px;object-fit:cover;border:1px solid #cbd5e1;border-radius:4px" />`
            : `<div style="width:80px"></div>`
        }
      </div>

      <table style="width:100%;margin-bottom:20px">
        <tr>
          <td><strong>Student Name:</strong> ${data.studentName}</td>
          <td><strong>Admission No:</strong> ${data.admissionNumber || 'N/A'}</td>
        </tr>
        <tr>
          <td><strong>Class:</strong> ${data.className || 'N/A'}</td>
          <td><strong>Section:</strong> ${levelLabel(level)}</td>
        </tr>
        <tr>
          <td><strong>Academic Year:</strong> ${data.academicYear}</td>
          <td><strong>Term:</strong> ${data.term}</td>
        </tr>
        <tr>
          <td><strong>Position:</strong> ${data.position || 'N/A'}</td>
          <td></td>
        </tr>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        <thead>
          <tr style="background:#1e40af;color:white">
            <th style="padding:10px 12px;text-align:left;border:1px solid #1e40af">Subject</th>
            <th style="padding:10px 12px;text-align:center;border:1px solid #1e40af">Marks</th>
            <th style="padding:10px 12px;text-align:center;border:1px solid #1e40af">Grade</th>
            <th style="padding:10px 12px;text-align:center;border:1px solid #1e40af">${lastColHeader}</th>
          </tr>
        </thead>
        <tbody>
          ${subjectRows}
          <tr style="background:#1e40af;color:white;font-weight:bold">
            <td style="padding:10px 12px;border:1px solid #1e40af">TOTAL</td>
            <td style="padding:10px 12px;text-align:center;border:1px solid #1e40af">${data.total} / ${maxTotal}</td>
            <td style="padding:10px 12px;text-align:center;border:1px solid #1e40af">${data.grade}</td>
            <td style="padding:10px 12px;text-align:center;border:1px solid #1e40af">${pointsBased ? totalPoints : '-'}</td>
          </tr>
        </tbody>
      </table>

      <div style="display:flex;justify-content:space-between;margin-top:20px">
        <div><strong>Overall Grade:</strong> <span style="font-size:24px;color:#1e40af;font-weight:bold">${data.grade}</span></div>
        ${
          pointsBased
            ? `<div><strong>Total Points:</strong> <span style="font-size:24px;color:#1e40af;font-weight:bold">${totalPoints}</span></div>`
            : ''
        }
      </div>

      <p style="margin-top:16px;font-size:12px;color:#475569">${gradingLegend(level)}</p>

      <div style="margin-top:60px;display:flex;justify-content:space-between">
        <div style="text-align:center">
          <div style="border-top:1px solid #333;width:200px;padding-top:4px">Class Teacher</div>
        </div>
        <div style="text-align:center">
          <div style="border-top:1px solid #333;width:200px;padding-top:4px">Head Teacher</div>
        </div>
      </div>

      <p style="text-align:center;color:#999;margin-top:40px;font-size:12px">
        This is a computer-generated result slip from Mbogo College School.
      </p>
    </body>
    </html>
  `;
}

export function printResultSlip(data: ResultData) {
  const html = generateResultSlipHTML(data);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    // Wait for the badge and student photo to finish loading before printing
    const start = () => setTimeout(() => printWindow.print(), 300);
    if (printWindow.document.readyState === 'complete') start();
    else printWindow.addEventListener('load', start);
  }
}
