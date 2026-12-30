// Makes the Windows installer:  node desktop/build.mjs   (add --dir to stop at a folder that runs, which is quicker)
// Everything bulky goes in %LOCALAPPDATA%\Grains-build, so it stays out of the project and out of OneDrive.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), home = path.join(process.env.LOCALAPPDATA, 'Grains-build'), app = path.join(home, 'app');
const node = (file, ...a) => execFileSync(process.execPath, [file, ...a], { cwd:app, stdio:'inherit' });

fs.mkdirSync(app, { recursive:true });
const lock = path.join(app, 'package-lock.json'), same = fs.existsSync(path.join(app, 'node_modules', 'electron', 'dist', 'electron.exe')) && fs.existsSync(lock) && fs.readFileSync(lock, 'utf8') === fs.readFileSync(path.join(here, 'package-lock.json'), 'utf8');
for (const f of ['package.json', 'package-lock.json', 'main.js', 'preload.js', 'icon.ico']) fs.copyFileSync(path.join(here, f), path.join(app, f));
fs.rmSync(path.join(app, 'web'), { recursive:true, force:true });
for (const f of ['index.html', 'css', 'js']) fs.cpSync(path.join(root, f), path.join(app, 'web', f), { recursive:true });
if (!same) { execFileSync('npm', ['ci', '--no-fund', '--no-audit'], { cwd:app, stdio:'inherit', shell:true }); node('node_modules/electron/install.js'); }
node('node_modules/electron-builder/cli.js', '--win', ...process.argv.includes('--dir') ? ['--dir'] : []);
console.log('\n' + (process.argv.includes('--dir') ? path.join(home, 'out', 'win-unpacked', 'Heliochrome.exe') : path.join(home, 'out', `Heliochrome-Setup-${JSON.parse(fs.readFileSync(path.join(here, 'package.json'))).version}.exe`)));
