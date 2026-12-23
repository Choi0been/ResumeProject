import regular from "pretendard/dist/public/static/alternative/Pretendard-Regular.ttf?url";
import bold from "pretendard/dist/public/static/alternative/Pretendard-Bold.ttf?url";

async function readFont(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("PDF 글꼴을 불러오지 못했습니다.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  // jsPDF의 가상 파일 시스템에 넣을 바이너리 문자열을 만든다.
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return binary;
}

const styles = {
  title: { size: 24, gap: 0 },
  section: { size: 18, gap: 22 },
  bold: { size: 15, gap: 10 },
  text: { size: 12, gap: 2 },
};

export async function download(lines) {
  const [{ jsPDF }, normalFont, boldFont] = await Promise.all([
    import("jspdf"),
    readFont(regular),
    readFont(bold),
  ]);
  const pdf = new jsPDF({
    unit: "pt",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });
  for (const [weight, font] of [
    ["normal", normalFont],
    ["bold", boldFont],
  ]) {
    const filename = "Pretendard-" + weight + ".ttf";
    pdf.addFileToVFS(filename, font);
    pdf.addFont(filename, "Pretendard", weight);
  }

  const margin = 48;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  const bottom = pdf.internal.pageSize.getHeight() - margin;
  let y = margin;
  for (const [type, line] of lines) {
    const { size, gap } = styles[type];
    pdf.setFont("Pretendard", type === "text" ? "normal" : "bold");
    pdf.setFontSize(size);
    pdf.setTextColor(type === "section" ? "#2864ef" : "#172441");
    y += gap;
    const rows = pdf.splitTextToSize(
      line.normalize("NFC").replace(/\r\n?/g, "\n"),
      width,
    );
    for (const [i, row] of rows.entries()) {
      // 소제목만 페이지 하단에 남지 않도록 다음 줄 공간도 확보한다.
      const reserve =
        i === 0 && type === "section"
          ? 50
          : i === 0 && type === "bold"
            ? 22
            : 0;
      if (y + size + reserve > bottom) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(row, margin, y + size);
      y += size * 1.5;
    }
  }
  pdf.save(lines[0][1] + ".pdf");
}
