// Render a static isometric view from the same public calendar as the snake.
import { readFileSync, writeFileSync } from 'node:fs';

const palette = {
  "light": {
    "snake": "#2858A0",
    "dots": [
      "#E6ECF5",
      "#C8D7EC",
      "#A5BCDE",
      "#6F91C5",
      "#315D9D"
    ],
    "bg": "#FCFCFD",
    "line": "#D2D8E0",
    "ink": "#171E2A",
    "muted": "#505B6E",
    "side": "#355D96",
    "side2": "#587AAB"
  },
  "dark": {
    "snake": "#B3CEFA",
    "dots": [
      "#202B3C",
      "#2E4564",
      "#46668F",
      "#6F94C6",
      "#A8C6F2"
    ],
    "bg": "#141922",
    "line": "#394454",
    "ink": "#F0F3F8",
    "muted": "#B3BDCD",
    "side": "#294361",
    "side2": "#3D5A7E"
  }
};
function renderCity(snake,p,mode) {
 const levels = new Map(Array.from(snake.matchAll(/\.c\.(c[a-z0-9]+)\{fill:var\(--c([1-4])\)/g), m=>[m[1],Number(m[2])]));
 const cells=[];
 const seen=new Set();
 for(const [, classes, xs, ys] of snake.matchAll(/<rect class="(c(?: c[a-z0-9]+)?)" x="(\d+)" y="(\d+)"/g)){
  const w=(Number(xs)-2)/16,d=(Number(ys)-2)/16,k=classes.split(" ")[1];
  if (!Number.isInteger(w)||w<0||w>55||!Number.isInteger(d)||d<0||d>6) continue;
  const key=w+":"+d;
  if(seen.has(key)|| (k&&!levels.has(k))) throw Error("Unexpected contribution cell");
  seen.add(key);
  cells.push({w,d,l:k?levels.get(k):0});
 }
 if(cells.length<350||cells.length>385) throw Error("Unexpected contribution calendar size: "+cells.length);
 const old=cells.filter(c=>c.l>0).length;
 const y=(c)=>89+c.w*1.1+c.d*5.2;
 cells.sort((a,b)=>y(a)-y(b)||a.w-b.w);
 const pts=(arr)=>arr.map(p=>p.map(i=>Number(i.toFixed(2))).join(",")).join(" ");
 const poly=(a,fill)=>`<polygon points="${pts(a)}" fill="${fill}"/>`;
 const drawing=cells.map(c=>{
  const x=66+c.w*12.3-c.d*6.4, b=y(c),h=[0,7,14,24,37][c.l];
  const base=[[x,b],[x+10.2,b+.9],[x+5.25,b+5.05],[x-4.95,b+4.15]];
  const top=base.map(([x,y])=>[x,y-h]);
  return (h?poly([top[1],base[1],base[2],top[2]],p.side)+poly([top[2],base[2],base[3],top[3]],p.side2):"")+poly(top,p.dots[c.l]);
 }).join("");
 const header=`<g font-family="system-ui, -apple-system, Segoe UI, sans-serif"><text x="22" y="33" fill="${p.ink}" font-size="21" font-weight="650">Contribution city</text><text x="22" y="56" fill="${p.muted}" font-size="14">One lot per day · building height shows the activity level</text></g>`;
 const legend=`<g font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}"><text x="23" y="213">Older</text><text x="690" y="213">Recent</text><text x="318" y="213">Less</text><text x="446" y="213">More</text></g>`+p.dots.map((c,i)=>`<rect x="${354+i*17}" y="201" width="13" height="13" rx="1" fill="${c}" stroke="${p.line}"/>`).join("");
 return {svg:`<svg xmlns="http://www.w3.org/2000/svg" width="756" height="232" viewBox="0 0 756 232" role="img" aria-labelledby="n"><title id="n">GitHub contribution city (${mode}): ${old} active days in the displayed calendar</title><rect x=".5" y=".5" width="755" height="231" rx="5" fill="${p.bg}" stroke="${p.line}"/>${header}${drawing}<path d="M22 188h712" stroke="${p.line}"/>${legend}</svg>\n`,cells:cells.length,active:old};
}

const [inputFile, outputDir] = process.argv.slice(2);
if (!inputFile || !outputDir) throw Error('Usage: node scripts/render-contribution-city.mjs <snake.svg> <output-dir>');
const snake = readFileSync(inputFile, 'utf8');
for (const mode of ['light','dark']) {
 const { svg, cells, active } = renderCity(snake, palette[mode], mode);
 writeFileSync(outputDir + '/contribution-city-' + mode + '.svg', svg);
 console.log(mode + ': ' + cells + ' days, ' + active + ' active');
}
