export async function download(lines) {
  const { jsPDF } = await import("jspdf");
  await document.fonts.ready;
  const pdf = new jsPDF(),
    canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  let y;
  function start() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1240, 1754);
    y = 110;
  }
  function end() {
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.96), "JPEG", 0, 0, 210, 297);
  }
  start();
  for (const [type, line] of lines) {
    const size = { title: 52, section: 38, bold: 31, text: 25 }[type];
    y += type === "section" ? 54 : type === "text" ? 4 : 22;
    ctx.font =
      (type === "text" ? 400 : 700) + " " + size + "px Pretendard, sans-serif";
    function draw(s) {
      if (y > 1640) {
        end();
        pdf.addPage();
        start();
      }
      ctx.fillStyle = type === "section" ? "#2864ef" : "#172441";
      ctx.fillText(s, 100, y);
      y += size * 1.5;
    }
    let part = "";
    for (const c of line) {
      if (c === "\n" || ctx.measureText(part + c).width > 1040) {
        draw(part);
        part = "";
      }
      if (c !== "\n") part += c;
    }
    draw(part);
  }
  end();
  pdf.save(lines[0][1] + ".pdf");
}
