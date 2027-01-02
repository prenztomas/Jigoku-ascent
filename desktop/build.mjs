// node build.mjs <game dist> <unpacked electron win32-x64> <out dir> <version>   (needs makensis, and npm install in this folder)
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, renameSync, readdirSync } from 'fs';
import { resolve, sep } from 'path'; import { execFileSync } from 'child_process'; import { createPackage } from '@electron/asar'; import * as R from 'resedit'; import * as PE from 'pe-library';
const [dist, electron, out, ver] = process.argv.slice(2), here = import.meta.dirname, src = `${out}/src`, win = `${out}/win`, ico = `${here}/icon.ico`;
rmSync(out, { recursive: true, force: true }); mkdirSync(src, { recursive: true });
for (const f of ['main.cjs', 'preload.cjs']) cpSync(`${here}/app/${f}`, `${src}/${f}`); cpSync(dist, `${src}/game`, { recursive: true }); cpSync(`${here}/app/desktop.js`, `${src}/game/desktop.js`);
const page = `${src}/game/index.html`, h = readFileSync(page, 'utf8'); if (!h.includes('<head>')) throw Error('no <head>'); writeFileSync(page, h.replace('<head>', '<head><script src="./desktop.js"></script>'));
writeFileSync(`${src}/package.json`, JSON.stringify({ name: 'jigoku-ascent', productName: 'Jigoku Ascent', version: ver, main: 'main.cjs' }));
cpSync(electron, win, { recursive: true }); rmSync(`${win}/resources/default_app.asar`, { force: true }); for (const l of readdirSync(`${win}/locales`)) if (l !== 'en-US.pak') rmSync(`${win}/locales/${l}`);
await createPackage(src, `${win}/resources/app.asar`);
const exe = PE.NtExecutable.from(readFileSync(`${win}/electron.exe`), { ignoreCert: true }), res = PE.NtExecutableResource.from(exe), icons = R.Data.IconFile.from(readFileSync(ico)).icons.map(i => i.data), g = R.Resource.IconGroupEntry.fromEntries(res.entries)[0]; R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icons);
const v = R.Resource.VersionInfo.fromEntries(res.entries)[0], lang = v.getAllLanguagesForStringValues()[0], [a, b, c] = ver.split('.').map(Number); v.setFileVersion(a, b, c, 0); v.setProductVersion(a, b, c, 0);
v.setStringValues(lang, { ProductName: 'Jigoku Ascent', FileDescription: 'Jigoku Ascent', CompanyName: "Jigoku Ascent", LegalCopyright: "Jigoku Ascent", OriginalFilename: 'Jigoku Ascent.exe', InternalName: 'Jigoku Ascent', FileVersion: ver, ProductVersion: ver }); v.outputToResourceEntries(res.entries); res.outputResource(exe);
writeFileSync(`${win}/Jigoku Ascent.exe`, Buffer.from(exe.generate())); rmSync(`${win}/electron.exe`); renameSync(`${win}/LICENSE`, `${win}/LICENSE.electron.txt`);
const own = p => resolve(p); // makensis wants the system's own slashes
if (process.env.QUICK !== '1') execFileSync(process.env.MAKENSIS ?? 'makensis', ['-V2', `-DOUT=${own(`${out}/Jigoku-Ascent-Beta-Setup.exe`)}`, `-DVER=${ver}`, `-DICO=${own(ico)}`, `-DAPP=${own(win)}`, `-DS=${sep}`, own(`${here}/installer.nsi`)], { stdio: 'inherit' });
