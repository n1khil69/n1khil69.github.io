// A stylized fingerprint built from open arch curves. Each area of
// expertise lights a different band of ridges in the illustration.
export function initIdentityPrint() {
  const root = document.querySelector<HTMLElement>('#expertise')!;
  const items = [...root.querySelectorAll('details')];
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('identity-print');
  svg.setAttribute('viewBox','0 0 280 300');
  svg.setAttribute('aria-hidden','true');
  const ridges = Array.from({length:24},(_,i)=>{
    const line = document.createElementNS(svg.namespaceURI,'path');
    const radius = 5 + i*5;
    const x = 132 + radius*.06;
    const y = 117 + radius*.11;
    const left = x-radius, right = x+radius;
    const base = 280 - .008*radius**2;
    const reach = 1-i/24;
    const curve = [
      'M',left-53*reach,base,
      'C',left-3*reach,base-54*reach, left,y+38, left,y,
      'C',left,y-radius*1.35, right,y-radius*1.31, right,y,
      'C',right,y+54, right-25*reach,base-30*reach, right+9*reach,base+6
    ];
    line.setAttribute('d',curve.join(' '));
    line.setAttribute('pathLength','100');
    const ends = i>18 ? (i-18)**2*.46 : 0;
    const gap = 10+(i*17)%75;
    const length = 100-ends*2;
    if (i%3===1 && gap < length-3) line.setAttribute('stroke-dasharray',`0 ${ends} ${gap} 3 ${length-gap-3} 100`);
    else line.setAttribute('stroke-dasharray',`0 ${ends} ${length} 100`);
    svg.appendChild(line);
    return line;
  });
  root.querySelector('.section-heading')!.append(svg);
  function select(index:number) {
    ridges.forEach((line,i)=>line.classList.toggle('marked',index>=0 && Math.abs(i-(20-index*4))<=1));
  }
  const active = ()=>select(items.findIndex(item=>item.open));
  items.forEach((item,i)=>{
    item.addEventListener('toggle',active);
    const summary = item.querySelector('summary')!;
    summary.addEventListener('pointerenter',()=>select(i));
    summary.addEventListener('focus',()=>select(i));
    summary.addEventListener('blur',active);
    summary.addEventListener('pointerleave',active);
  });
  active();
}
