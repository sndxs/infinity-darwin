// The bar at the top of every page around the game (guide, catalogues,
// privacy): one place that lists them all, so a visitor never gets lost.
// Each page includes it with <script type="module" src="src/site.js">.
const PAGES = [
  ['./', '▶ PLAY'],
  ['wiki.html', 'Wiki'],
  ['guide.html', 'Guide'],
  ['atlas.html', 'Species'],
  ['techs.html', 'Techs'],
  ['items.html', 'Items'],
  ['library.html', 'Library'],
  ['guilds.html', 'Guilds'],
  ['paths.html', 'Skills'],
  ['teachers.html', 'Teachers'],
  ['privacy.html', 'Privacy'],
  ['versions.html', 'Versions'],
];

const here = location.pathname.split('/').pop() || 'index.html';
const bar = document.createElement('div');
bar.className = 'site-bar';
bar.setAttribute('role', 'navigation');
bar.setAttribute('aria-label', 'Infinity Darwin pages');
bar.innerHTML = `<span class="site-name">INFINITY DARWIN</span>${PAGES.map(([href, label]) =>
  `<a href="${href}"${href === here ? ' aria-current="page"' : ''}${href === './' ? ' class="play"' : ''}>${label}</a>`).join('')}`;
const css = document.createElement('style');
css.textContent = `
.site-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; padding: 8px 20px; background: #10140f; color: #f8f4e8;
  font: 13px/1.4 ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
.site-bar .site-name { font-weight: bold; letter-spacing: 1px; margin-right: 8px; }
.site-bar a { color: #d8d2bf; text-decoration: none; }
.site-bar a:hover, .site-bar a:focus-visible { color: #fff; text-decoration: underline; }
.site-bar a[aria-current="page"] { color: #fff; border-bottom: 2px solid #e0a030; }
.site-bar a.play { background: #e0a030; color: #10140f; padding: 1px 8px; border-radius: 3px; font-weight: bold; }
.site-bar a.play:hover { color: #10140f; }
`;
document.head.appendChild(css);
document.body.prepend(bar);
