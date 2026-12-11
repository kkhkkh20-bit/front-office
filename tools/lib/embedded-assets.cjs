const {gzipSync} = require('node:zlib');

// These generated tables are used by the corresponding portrait and news views.
const lazyTables = new Set(['FACE6', 'FACE7', 'FACE8', 'FACE9', 'FACE12', 'FACE15',
  'FACE23', 'TRUCK6', 'FOREIGN24', 'FOREIGN26']);

function packEmbeddedAssets(files, read, match3d) {
  const payloads = [];
  function pack(id, source) {
    const encoded = gzipSync(source).toString('base64');
    payloads.push(`<template id="${id}">${encoded}</template>\n`);
  }
  const ui = files.map(file => {
    const source = read(file);
    if (!file.startsWith('src/ui/assets/') || !file.endsWith('_data.js')) return source;
    return source.replace(/^const (\w+)\s*=\s*(.+);\r?$/gm, (line, name, json) => {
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
function foEmbeddedTable(name) {
  Object.defineProperty(window, name, {configurable:true, get() {
    const value = foUnpackEmbedded('fo-pack-' + name, JSON.parse);
    Object.defineProperty(window, name, {value});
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
