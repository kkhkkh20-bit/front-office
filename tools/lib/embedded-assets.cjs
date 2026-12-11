const {gzipSync} = require('node:zlib');
const {parse} = require('acorn');

// Large generated assets can stay packed until a view first reads them.
const lazyTables = new Set([
  'FACE6', 'FACE7', 'FACE8', 'FACE9', 'FACE12', 'FACE15', 'FACE17', 'FACE23',
  'FACE21', 'FOREIGN24', 'FOREIGN26', 'FOREIGN_CAP_MASK_DATA',
  'SCHOOL_ADULT_PHOTOS', 'PORTRAITS27',
  'BADGE_OV', 'BADGE_SCH', 'MATCH_STADIUM_IMAGE', 'TRUCK6',
]);

const portraitCatalogs = new Set(['FACE6', 'FACE7', 'FACE8', 'FACE17', 'FACE21']);

function deferPortraitExtensions(source) {
  // Generated files append newer photos to existing catalogs. Keep the append
  // order, but perform the work when the corresponding catalog is first read.
  const {body} = parse(source, {ecmaVersion:'latest'});
  let output = source;
  for (const statement of body.reverse()) {
    if (statement.type !== 'IfStatement') continue;
    const catalog = source.slice(statement.test.start, statement.test.end).match(/^(?:typeof )?(\w+)/)?.[1];
    if (!portraitCatalogs.has(catalog)) continue;
    const {start, end} = statement;
    output = output.slice(0,start) + `foExtendEmbeddedTable(${JSON.stringify(catalog)}, () => { ${source.slice(start,end)} });` + output.slice(end);
  }
  return output;
}

function packEmbeddedAssets(files, read, match3d) {
  const payloads = [];
  function pack(id, source) {
    const encoded = gzipSync(source).toString('base64');
    payloads.push(`<template id="${id}">${encoded}</template>\n`);
  }
  const ui = files.map(file => {
    const source = read(file);
    if (!file.startsWith('src/ui/assets/') || !file.endsWith('_data.js')) return source;
    return deferPortraitExtensions(source).replace(/^const (\w+)\s*=\s*(.+);\r?$/gm, (line, name, json) => {
      if (!lazyTables.has(name)) return line;
      JSON.parse(json);
      pack(`fo-pack-${name}`, json);
      return `foEmbeddedTable(${JSON.stringify(name)});`;
    });
  }).join('');
  pack('fo-pack-match3d', match3d);
  const loader = `<script>
function foUnpackEmbedded(id, consume) {
  const node = document.getElementById(id);
  const binary = atob(node.content.textContent);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  const value = consume(fflate.strFromU8(fflate.gunzipSync(bytes)));
  node.remove();
  return value;
}
const foEmbeddedTableExtensions = new Map();
function foExtendEmbeddedTable(catalog, extend) {
  if (!foEmbeddedTableExtensions.has(catalog)) foEmbeddedTableExtensions.set(catalog, []);
  foEmbeddedTableExtensions.get(catalog).push(extend);
}
function foEmbeddedTable(name) {
  Object.defineProperty(window, name, {configurable:true, get() {
    const value = foUnpackEmbedded('fo-pack-' + name, JSON.parse);
    Object.defineProperty(window, name, {value});
    // The foreign identity, photo and mask tables are extended together.
    const catalog = name === 'FOREIGN24' || name === 'FOREIGN_CAP_MASK_DATA' ? 'FACE17' : name;
    const extensions = foEmbeddedTableExtensions.get(catalog);
    if (extensions) {
      foEmbeddedTableExtensions.delete(catalog);
      for (const extend of extensions) extend();
    }
    return value;
  }});
}
function foLoadEmbedded3D() {
  if (typeof Match3D !== 'undefined') return;
  foUnpackEmbedded('fo-pack-match3d', source => {
    const script = document.createElement('script');
    script.textContent = source;
    document.head.append(script);
    script.remove();
  });
}
</script>\n`;
  return {ui, html:payloads.join('') + loader};
}

module.exports = {packEmbeddedAssets};
