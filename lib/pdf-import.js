/* Extraction locale, sans rendu du PDF ni service distant. */
(function (root) {
    'use strict';
    const MAX_BYTES = 10 * 1024 * 1024;
    const MAX_PAGES = 25;
    let library;
    const api = {
        MAX_BYTES, MAX_PAGES,
        async extract(file) {
            if (!file || file.size === 0) throw new Error('Le fichier PDF est vide.');
            if (file.size > MAX_BYTES) throw new Error('PDF trop volumineux : maximum 10 Mio.');
            const data = new Uint8Array(await file.arrayBuffer());
            const signature = new TextDecoder('latin1').decode(data.subarray(0, Math.min(1024, data.length)));
            if (!signature.includes('%PDF-')) throw new Error('Ce fichier ne contient pas une signature PDF valide.');
            if (!library) library = import('../vendor/pdfjs-dist-6.5.438/pdf.min.mjs').catch(error => {library = null; throw error;});
            const pdfjs = await library;
            pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs-dist-6.5.438/pdf.worker.min.mjs', document.currentScript?.src || new URL('lib/pdf-import.js', document.baseURI)).href;
            let task;
            try {
                task = pdfjs.getDocument({data, isEvalSupported:false, enableXfa:false, stopAtErrors:true, useWorkerFetch:false, useWasm:false});
                const pdf = await task.promise;
                if (pdf.numPages > MAX_PAGES) throw new Error('PDF trop long : maximum 25 pages.');
                let text = '';
                for (let index = 1; index <= pdf.numPages; index++) {
                    const page = await pdf.getPage(index);
                    const content = await page.getTextContent();
                    const lines = [];
                    for (const item of content.items) {
                        if (!item.str?.trim()) continue;
                        const y = item.transform[5];
                        let line = lines.find(candidate => Math.abs(candidate.y - y) <= 3);
                        if (!line) {line = {y, items:[]}; lines.push(line);}
                        line.items.push({x:item.transform[4], text:item.str});
                    }
                    if (!lines.length) throw new Error(`La page ${index} ne contient pas de texte exploitable : import interrompu pour éviter une omission. Les PDF scannés nécessitent un export texte ; aucun OCR n’est effectué.`);
                    lines.sort((a,b) => b.y - a.y);
                    text += lines.map(line => line.items.sort((a,b) => a.x - b.x).map(item => item.text).join(' ')).join('\n') + '\n';
                    if (text.length > root.CapsoCore.LIMITS.textChars) throw new Error('Texte PDF trop volumineux : maximum 2 000 000 caractères.');
                    page.cleanup();
                }
                if (!text.trim()) throw new Error('Ce PDF ne contient pas de texte exploitable. Les PDF scannés nécessitent un export texte ; aucun OCR n’est effectué.');
                return text;
            } catch (error) {
                if (error.name === 'PasswordException') throw new Error('PDF protégé par mot de passe : fournir une version accessible.');
                if (error.name === 'InvalidPDFException') throw new Error('PDF invalide ou endommagé.');
                throw new Error(error.message || 'Lecture du PDF impossible.');
            } finally {
                if (task) await task.destroy();
            }
        }
    };
    root.CapsoPDF = Object.freeze(api);
})(globalThis);
