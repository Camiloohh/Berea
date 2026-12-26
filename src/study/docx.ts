// Escribe un .docx de verdad sin bibliotecas: unos pocos XML dentro de un ZIP sin comprimir.
import type { Block, Doc, Run } from './doc'

const esc = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const PKG = 'http://schemas.openxmlformats.org/package/2006', OFF = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml'

const font = (f: string) => `<w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:cs="Times New Roman"/>`
function run(r: Run) {
  // El griego con todos sus acentos y el hebreo con sus puntos se dibujan bien en Times New Roman
  const p = [r.lang === 'el' ? font('Times New Roman') : '', r.b ? '<w:b/><w:bCs/>' : '', r.i ? '<w:i/><w:iCs/>' : '', r.lang === 'he' ? '<w:szCs w:val="28"/>' : '', r.sup ? '<w:vertAlign w:val="superscript"/>' : '', r.rtl ? '<w:rtl/>' : '',
    r.lang && r.lang !== 'x-roman' ? (r.rtl ? `<w:lang w:bidi="${esc(r.lang)}"/>` : `<w:lang w:val="${esc(r.lang)}"/>`) : ''].join('')
  return `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(r.t)}</w:t></w:r>`
}
const STYLE: Record<Block['k'], string> = { h: 'Heading1', p: '', q: 'Quote', li: 'ListParagraph', src: 'Sources' }
function para(b: Block) {
  const p = [STYLE[b.k] && `<w:pStyle w:val="${STYLE[b.k]}"/>`, b.keep ? '<w:keepNext/>' : '', b.k === 'li' ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '', b.rtl ? '<w:bidi/>' : ''].join('')
  return `<w:p>${p ? `<w:pPr>${p}</w:pPr>` : ''}${b.runs.map(run).join('')}</w:p>`
}
const style = (id: string, name: string, ppr: string, rpr: string, more = '<w:basedOn w:val="Normal"/>') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : more}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`

export function docxFiles(doc: Doc, lang: string, letter: boolean): [string, string][] {
  const size = letter ? 'w:w="12240" w:h="15840"' : 'w:w="11906" w:h="16838"', loc = lang === 'es' ? 'es-ES' : 'en-US'
  return [
    ['[Content_Types].xml', `${XML}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${CT}.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="${CT}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFF}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `${XML}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(doc.title)}</dc:title></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', `${XML}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFF}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${OFF}/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${OFF}/footer" Target="footer1.xml"/></Relationships>`],
    ['word/document.xml', `${XML}<w:document ${W}><w:body><w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${run({ t: doc.title })}</w:p>${doc.blocks.map(para).join('')}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz ${size}/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ['word/styles.xml', `${XML}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr>${font('Georgia')}<w:sz w:val="23"/><w:szCs w:val="26"/><w:lang w:val="${loc}" w:bidi="he-IL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
      style('Normal', 'Normal', '', ''),
      style('Title', 'Title', '<w:spacing w:after="320" w:line="240" w:lineRule="auto"/>', '<w:b/><w:sz w:val="44"/>'),
      style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="9B1420"/><w:sz w:val="28"/>'),
      style('Quote', 'Quote', '<w:pBdr><w:left w:val="single" w:sz="12" w:space="12" w:color="9B1420"/></w:pBdr><w:ind w:left="400"/>', ''),
      style('ListParagraph', 'List Paragraph', '<w:spacing w:after="60"/><w:ind w:left="567" w:hanging="283"/>', ''),
      style('Sources', 'Sources', '<w:spacing w:after="80" w:line="252" w:lineRule="auto"/>', '<w:color w:val="555555"/><w:sz w:val="19"/>'),
      style('Footer', 'footer', '<w:spacing w:after="0"/><w:jc w:val="center"/>', '<w:color w:val="555555"/><w:sz w:val="18"/>'),
    ].join('')}</w:styles>`],
    ['word/numbering.xml', `${XML}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="567" w:hanging="283"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ['word/footer1.xml', `${XML}<w:ftr ${W}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`],
  ]
}

let table: Uint32Array | undefined
export function crc32(d: Uint8Array) {
  table ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
  let c = 0xffffffff
  for (const x of d) c = table[(c ^ x) & 255]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
/** ZIP sin compresión, con los nombres en UTF-8. */
export function zip(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), local: Uint8Array[] = [], central: Uint8Array[] = []
  let at = 0, dir = 0
  for (const [path, body] of files) {
    const n = enc.encode(path), d = enc.encode(body), common = new Uint8Array(26), v = new DataView(common.buffer)
    v.setUint16(0, 20, true); v.setUint16(2, 0x800, true); v.setUint16(8, 0x21, true) // versión, UTF-8, sin comprimir, 1 de enero de 1980
    v.setUint32(10, crc32(d), true); v.setUint32(14, d.length, true); v.setUint32(18, d.length, true); v.setUint16(22, n.length, true)
    local.push(Uint8Array.of(0x50, 0x4b, 3, 4), common, n, d)
    const tail = new Uint8Array(14); new DataView(tail.buffer).setUint32(10, at, true)
    central.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), common, tail, n)
    at += 30 + n.length + d.length; dir += 46 + n.length
  }
  const end = new Uint8Array(22), e = new DataView(end.buffer)
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dir, true); e.setUint32(16, at, true)
  const out = new Uint8Array(at + dir + 22)
  let i = 0
  for (const x of [...local, ...central, end]) { out.set(x, i); i += x.length }
  return out
}
