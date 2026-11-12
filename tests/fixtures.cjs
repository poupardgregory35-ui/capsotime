// Petits PDF synthétiques sans donnée réelle ; générateur Node sans dépendance.
function makePDF(lines, pages = 1) {
 const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  `<< /Type /Pages /Count ${pages} /Kids [${Array.from({length:pages},(_,i)=>(4+i*2)+' 0 R').join(' ')}] >>`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
 ];
 for(let i=0;i<pages;i++){
  const pageLines=Array.isArray(lines[0]) ? (lines[i] || []) : lines;
  const content=['BT /F1 11 Tf 40 800 Td',...pageLines.flatMap((line,j)=>[(j?'0 -16 Td ':'')+'('+line.replace(/[\\()]/g,'\\$&')+') Tj']),'ET'].join('\n');
  objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5+i*2} 0 R >>`);
  objects.push(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`);
 }
 let pdf='%PDF-1.4\n';const offsets=[0];
 objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(pdf));pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
 const xref=Buffer.byteLength(pdf);
 pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
 pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return Buffer.from(pdf);
}
module.exports={makePDF};
