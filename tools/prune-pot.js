/**
 * Cleans the JavaScript entries of a POT file after `wp i18n make-pot`.
 *
 * The shared editor library (bpl-tools) is read in full while building, so its POT lists strings
 * from components this plugin never ships, and credits every string to every script. For each
 * entry that points at a built script, this keeps only the scripts that really contain the string
 * and drops the entry when none does. Entries from PHP files are left as they are.
 *
 * Usage: node tools/prune-pot.js <file.pot> <build/script.js> [...]
 */
const fs = require('fs');

const [potFile, ...scripts] = process.argv.slice(2);
if (!potFile || !scripts.length) {
	console.error('Usage: node tools/prune-pot.js <file.pot> <build/script.js> [...]');
	process.exit(1);
}

const code = Object.fromEntries(scripts.map(file => [file, fs.readFileSync(file, 'utf8')]));
const fileOf = ref => ref.replace(/:\d+$/, '');

// Joins a msgid's quoted lines and turns PO escapes back into characters.
const unquote = lines => lines.map(line => line.replace(/^msgid\s+/, '').trim().slice(1, -1)).join('')
	.replace(/\\(["\\nt])/g, (m, c) => ({ n: '\n', t: '\t' }[c] || c));

// A minifier writes a string in double, single or back quotes.
const appearsIn = (text, source) => [
	JSON.stringify(text),
	`'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`,
	`\`${text}\``,
].some(literal => source.includes(literal));

let dropped = 0;

const entries = fs.readFileSync(potFile, 'utf8').trimEnd().split(/\n{2,}/).map((block, index) => {
	const lines = block.split('\n');
	const refs = lines.filter(line => line.startsWith('#: ')).flatMap(line => line.slice(3).trim().split(/\s+/));
	const scriptRefs = refs.filter(ref => fileOf(ref) in code);

	// The header and entries without a built script stay as they are.
	if (0 === index || !scriptRefs.length) {
		return block;
	}

	const start = lines.findIndex(line => line.startsWith('msgid '));
	let end = start + 1;
	while (end < lines.length && lines[end].startsWith('"')) {
		end++;
	}
	const msgid = unquote(lines.slice(start, end));

	const newRefs = [
		...refs.filter(ref => !scriptRefs.includes(ref)),
		...scriptRefs.filter(ref => appearsIn(msgid, code[fileOf(ref)])),
	];

	if (!newRefs.length) {
		dropped++;
		return null;
	}

	const firstRef = lines.findIndex(line => line.startsWith('#: '));
	const rest = lines.filter(line => !line.startsWith('#: '));
	rest.splice(firstRef, 0, ...newRefs.map(ref => `#: ${ref}`));
	return rest.join('\n');
}).filter(Boolean);

fs.writeFileSync(potFile, `${entries.join('\n\n')}\n`);
console.log(`Pruned POT: removed ${dropped} strings that no shipped script contains.`);
