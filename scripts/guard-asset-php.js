// Adds an ABSPATH guard to the *.asset.php files wp-scripts writes into build/.
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'build');
const guard = "<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ";

for (const name of fs.readdirSync(dir)) {
	if (!name.endsWith('.asset.php')) continue;
	const file = path.join(dir, name);
	const php = fs.readFileSync(file, 'utf8');
	if (php.includes("defined( 'ABSPATH' )")) continue;
	fs.writeFileSync(file, php.replace(/^<\?php\s*/, guard));
}
