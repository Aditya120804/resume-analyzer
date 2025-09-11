const fs = require('fs');
const PDFDocument = require('pdfkit');

const out = 'sample.pdf';
const doc = new PDFDocument();
doc.pipe(fs.createWriteStream(out));
doc.fontSize(16).text('Aditya Kumar - Software Engineer', { underline: true });
doc.moveDown();
doc.fontSize(12).text('Skills: React, Node.js, Express, MongoDB, DSA');
doc.moveDown();
doc.text('Experience: Built MERN apps and solved 400+ DSA problems.');
doc.moveDown();
doc.text('Education: B.Tech in Computer Science.');
doc.end();
console.log('Wrote', out);
