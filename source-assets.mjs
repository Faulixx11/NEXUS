import { copyFileSync } from "node:fs";
const files = {
  "pdfjs-dist/build/pdf.worker.min.mjs": "pdf.worker.min.mjs",
  "tesseract.js/dist/worker.min.js": "ocr.worker.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js": "ocr.wasm.js",
  "pdfjs-dist/LICENSE": "PDF-LICENSE.txt",
  "tesseract.js-core/LICENSE": "OCR-LICENSE.txt",
  "tesseract.js/LICENSE.md": "TESSERACT-LICENSE.txt",
  "tesseract.js/dist/worker.min.js.LICENSE.txt": "worker.min.js.LICENSE.txt",
  "fflate/LICENSE": "FFLATE-LICENSE.txt",
};
for (const code of ["deu", "eng"])
  files[
    "@tesseract.js-data/" + code + "/4.0.0_best_int/" + code + ".traineddata.gz"
  ] = code + ".traineddata.gz";
for (const [path, name] of Object.entries(files))
  copyFileSync("node_modules/" + path, "dist/assets/" + name);
