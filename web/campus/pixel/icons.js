import { cv } from './paint.js';
const colors = {
  k: '#342936',
  b: '#704134',
  o: '#cf6837',
  r: '#e54737',
  p: '#ff9287',
  a: '#fca839',
  y: '#ffdc68',
  w: '#fff7d6',
  d: '#996047',
  f: '#ffcd91',
  g: '#66c862',
  t: '#248977',
  c: '#67d9e1',
  n: '#295380',
  l: '#5591d8',
  s: '#b4dce0',
  h: '#5b4142',
  u: '#825742',
  v: '#634c9e',
};
const art = {
  map: `.....kk...kk...
...kkwwkkkwwkk.
.kkwggkwwkgcwwk
.kwgggkaakgcgwk
.kwggwkkkkkcgwk
.kwwckkrrrkkgwk
.kwcckrkwkrkgwk
.kwcwkrkwkrkwwk
.kwcggkrrrkgawk
.kwgagwkrrkgawk
.kwgagkwkkgggwk
.kwgggkwgkwwgwk
.kwwwwkwwkbbwwwk
.kbbkkkbwkk.kkk
.kk....kkk.....`,
  book: `...kkkkkkkkkkk..
..kwwwwwwwwwwbk.
.kbbbbbbbbbbbkk.
.krkrrrrrrrrrpk.
.kpkrooyyyyookk.
.kpkrkywwwwykok.
.krkrkybbbbwkok.
.krkrkywyywykok.
.krkrkyyyyyykok.
.krkrooooooookk.
.kokrrrrrrrrrok.
.kkbbbbbbbbbbkk.
.kwwwwwwwwwwwwk.
.kssskrrksssskk.
..kkkkrrkkkkkk..
.....kr.k.......`,
  bag: `.....kkkkkk.....
....koyyyyak....
...kkokkkkokk...
..koaaaaaaaack..
.koyyyyyyyyyaok.
.koyaaaaaaaayok.
.kbboooooooobok.
.koobbbbbbbbook.
kkookkyyykkoookk
kakakkyyykkkakok
kakoykkkkkyaokok
kokaaaaaaaaaokok
kbkakbbbbbbkokbk
.kkbooooooobbkk.
..kkkkkkkkkkkk..`,
  home: `.......kk.......
......krrk..kk..
.....krporkkok..
....krprrrrkdk..
...krprrrrorkk..
..krprrrrroork..
.krprrrrrroorrk.
krrrrrrrrroooork
kkkkkkkkkkkkkkkk
..kwwwaaaawwwk..
..kwkkkykkkcwk..
..kwkckykdkcwk..
..kwkkkykbywwk..
..kfffffkbkffk..
.kkkkkkkkkkkkkk.`,
  chat: `...kkkkkkkkkk...
..kwwwwwwwwwwk..
.kwwwwwwwwwwwwk.
.kwwkkwwwwkkwwk.
.kwwkkwwwwkkwwk.
.kwwwwwwwwwwwwk.
.kwwwwkkkkwwwwk.
.kwsswwwwwwwssk.
..kksssssssskk..
...kskkkktkkkkk.
...kk..ktccccctk
...k...ktttttctk
........kkkkktk.
.............kk.`,
  cat: `..kk........kk..
..kak......kak..
..kpakkkkkkapk..
..kpaoyayyoapk..
.kyaaooaooaaayk.
.kayyyayayyyyak.
kooykkwwwwkkyook
kaaykkwwwwkkyaak
koowwwwhhwwwwoak
kwwwwwwkkwwwwwwk
.kwwwwkwwkwwwwk.
..kkwwwwwwwwkk..
....kkkkkkkk....`,
  sun: `.......kk.......
..k....yy....k..
.kak..kkkk..kak.
..k.kkayaa kk.k.
...kyyyyyyaak...
..kywwyyyyyaak..
..kywyyyyyyaak..
.kayyyyyyyyyaak.
.kyyyyyyyyyyaak.
..kyyyyyyyaaok..
..kaayyyyaaook..
...kaaaaaoook...
..k.kkkoookk.k..
.kak..kkkk..kak.
..k....yy....k..
.......kk.......`,
  music: `...........kkk..
........kkkyyk..
.....kkkyyyyyk..
....kyyyyykaak..
....kyykkkkaak..
....kak...kaak..
....kak...kaak..
....kak...kaak..
....kak.kkkaak..
..kkkakkyyyaak..
.kyyyakkyaaaak..
kyaaaakkoookk...
kaaaook.kkk.....
.kkkkk..........`,
  gear: `......kkkk......
..kk..kwwk..kk..
.kwwkkkwwkkkwwk.
.kswwwwwwwwwwsk.
..kswwwsswwwsk..
..kwwskkkkswwk..
kkwwskbbbbkswwkk
kwwsskbyybksswwk
ksssskbyybkssssk
kkssskbbbbkssskk
..kssskkkksssk..
..kssssssssssk..
.kswsssssssswsk.
.ksskkksskkkssk.
..kk..kssk..kk..
......kkkk......`,
  heart: `..kkk..kkk..
.krprkkrrrk.
krwprrrrrrok
krprrrrrrrok
krrrrrrrrrok
.krrrrrrrok.
..krrrrrok..
...krrook...
....kook....
.....kk.....`,
  paw: `...kk..kk...
..kbbkkbbk..
kkkbbkkbbkkk
kbkkkkkkkkbk
kbkkkbbkkkbk
.kkkbbbbkkk.
..kbbbbbbk..
..kbbbbbbk..
...kk..kk...`,
  pin: `...kkkk...
..krrrrk..
.krkkkkrk.
.krkwwkrk.
.krkwwkrk.
.krkkkkrk.
..krrrrk..
...krrk...
....kk....`,
  star: `......kk......
.....kyyk.....
.....kyyk.....
....kyyyak....
kkkkkyyyakkkkk
kyyyyyyyyyyyak
.kyyyyyyyyaak.
..kyyyyyyaak..
...kyyyyyaak..
...kyyyyyaak..
..kyyykkyaak..
..kykk..kkak..
..kk......kk..`,
  boy: `.......kkkkk.......
.....kkhhuhhkk.....
...kkhuuuuhhhhkk...
..khhuuuuhhhuhhhk..
..khuffuhhuuhuhhk..
.khuuuuhhhhhhhhhhk.
.khuhhhuhhhuhhhkhk.
.kkhhhkhhkhhkhhhkk.
.khhkhhkkfkkfkhhhk.
.khkfkfffffffkfkhk.
..kkffffffffffkkk..
.kfkkffkkfffkkffk..
.kffkffkkfffkkffk..
..kkfppffffffppk...
...kkffffffffkk....
.....kkffffkk......
....klnkwwknlk.....
...klwnnkkllwlk....
...kllnwkwwnwlk....
..knwlnwkwwnllnk...
..knllnwwwwnlwnk...
..kffknwkwwnkffk...
...kkknnnnnnkkk....
.....kllkkllk......
.....knn.kknk......
....kwwk..kwwk.....
....kkkk..kkkk.....`,
  kitty: `..kk.....kk........
..kak...kak......kk
..kpakkkapk.....kak
.kayaoaoayak....kak
.kaaaaaaaaak...kok.
kookkwwwkkoak..kak.
kaakkwwwkkaakkkaak.
koowwwkwwwoaaaoak..
.kwwwwwwwkaaaoaak..
..kkwwwkkayaaaaok..
...kwwwkaaaaaoaok..
...kwkwkoookooak...
...kwkwkwwkkwwk....
...kkkkkkkkkkkk....`,
};
export function bitmap(key, scale = 1, index = 0) {
  const rows = art[key].split('\n');
  const c = cv(Math.max(...rows.map((r) => r.length)) * scale, rows.length * scale);
  const g = c.getContext('2d');
  const pal = { ...colors };
  if (key === 'boy') {
    [pal.l, pal.n] = [
      ['#548fdc', '#204a85'],
      ['#4cb582', '#20765c'],
      ['#ee727a', '#91364a'],
      ['#ffbf4b', '#bb6031'],
    ][index] || [pal.l, pal.n];
  }
  rows.forEach((r, y) =>
    [...r].forEach((v, x) => {
      if (pal[v]) {
        g.fillStyle = pal[v];
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    }),
  );
  return c;
}
export function icon(key, size = 32, index = 0) {
  const el = bitmap(key, 1, index);
  el.style.width = size + 'px';
  return el;
}
