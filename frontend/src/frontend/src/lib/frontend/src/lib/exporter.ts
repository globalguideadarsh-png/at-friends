import { Document, Packer, Paragraph, TextRun, AlignmentType } from "docx";
import { saveAs } from "file-saver";

export async function downloadAsDocx(title: string, content: string, isUrdu = false): Promise<void> {
  const lines = content.split(/\r?\n/);

  const paragraphs = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return new Paragraph({ text: "", spacing: { after: 140 } });
    }
    const isSubject = /^(विषय|Subject|বিষয়|વિષય|பொருள்|విషయం|ವಿಷಯ|വിഷയം|ਵਿਸ਼ਾ|ବିଷୟ|مضمون)\s*:/i.test(trimmed);

    return new Paragraph({
      alignment: isUrdu ? AlignmentType.RIGHT : AlignmentType.LEFT,
      bidirectional: isUrdu,
      spacing: { after: 160, line: 340 },
      children: [
        new TextRun({
          text: line,
          bold: isSubject,
          size: 24,
          font: "Nirmala UI"
        })
      ]
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 }
          }
        },
        children: paragraphs
      }
    ]
  });

  const blob = await Packer.toBlob(doc);
  const safeName = title.replace(/[^a-zA-Z0-9\u0900-\u097F_-]/g, "_").slice(0, 50) || "AT_Friends_Draft";
  saveAs(blob, `${safeName}.docx`);
}

export function triggerPrintPdf(): void {
  window.print();
                     }
