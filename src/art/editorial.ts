import { createEngraving } from './engraving';

const skills = ['Saviynt EIC', 'Graph API', 'JML', 'SoD', 'Terraform'];
const credentials = ['Advanced IGA', 'IGA', 'AZ-900'];

// Each display mirrors the native disclosures. Pointer previews are temporary,
// but selecting an entry in either column changes the underlying document.
function connect(rows:HTMLDetailsElement[], buttons:HTMLButtonElement[], show:(index:number)=>void) {
  let last = 0;
  const selected = () => {
    const index = rows.findIndex(row=>row.open);
    if (index >= 0) last = index;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i === index)));
    show(last);
  };
  rows.forEach((row,index)=>{
    const summary = row.querySelector('summary')!;
    const button = buttons[index];
    button.setAttribute('aria-description',summary.querySelector('h3,strong')!.textContent!);
    button.type = 'button';
    button.addEventListener('click',()=>{
      rows.forEach(item=>{ item.open = item === row; });
      selected();
    });
    summary.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse') show(index);});
    summary.addEventListener('pointerleave',selected);
    summary.addEventListener('focus',()=>show(index));
    summary.addEventListener('blur',selected);
    row.addEventListener('toggle',selected);
  });
  selected();
}

function skillReel() {
  const section = document.getElementById('expertise')!;
  const rows = [...section.querySelectorAll<HTMLDetailsElement>('.expertise-item')];
  const reel = document.createElement('div');
  reel.className = 'skill-reel';
  reel.setAttribute('role','group');
  reel.setAttribute('aria-label','Explore by technology or practice');
  const buttons = skills.map(name=>{
    const button = document.createElement('button');
    button.textContent = name;
    reel.append(button);
    return button;
  });
  section.querySelector('.section-heading')!.append(reel);
  connect(rows,buttons,index=>{
    // Wrap around the shortest side of the cylinder. The hidden back face
    // can jump across the seam without passing through the visible words.
    buttons.forEach((button,i)=>{
      const slot = (i-index+7)%5-2;
      const old = Number(button.dataset.slot);
      button.classList.toggle('wrap', Math.abs(old-slot)>2);
      button.tabIndex = Math.abs(slot) > 1 ? -1 : 0;
      button.dataset.slot = String(slot);
      button.style.setProperty('--slot',String(slot));
    });
  });
}

function credentialStack() {
  const section = document.getElementById('credentials')!;
  const rows = [...section.querySelectorAll<HTMLDetailsElement>('.credential-book')];
  const stack = document.createElement('div');
  stack.className = 'credential-stack';
  stack.setAttribute('role','group');
  stack.setAttribute('aria-label','Explore certifications');
  const sheets = rows.map((row,i)=>{
    const sheet = document.createElement('button');
    const issuer = document.createElement('span');
    const title = document.createElement('b');
    issuer.textContent = row.querySelector('small')!.textContent;
    title.textContent = credentials[i];
    sheet.append(issuer,title);
    stack.append(sheet);
    // The three prints share a construction but fan out from different points.
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 400 235');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    for (let n=0;n<27;n++) {
      const path = document.createElementNS(svg.namespaceURI,'path');
      const t = n/26;
      const x = 120+i*27;
      path.setAttribute('d',`M-14 ${178+78*t} C${x} ${266-151*t} ${x+79} ${53+218*t} 314 ${155+40*t} S372 ${10+127*t} 435 ${60-140*t}`);
      if (n === 14) path.setAttribute('class','trace');
      svg.append(path);
    }
    sheet.prepend(svg);
    return sheet;
  });
  section.querySelector('.section-heading')!.append(stack);
  connect(rows,sheets,index=>{
    sheets.forEach((sheet,i)=>{ sheet.dataset.layer=String((i-index+3)%3); });
  });
}

function closingLines() {
  const heading = document.querySelector<HTMLElement>('.contact-title')!;
  const print = createEngraving(heading);
  const refresh = () => {
    if (heading.offsetWidth) print.resize(heading.offsetWidth,heading.offsetHeight,false);
  };
  new ResizeObserver(refresh).observe(heading);
  new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}

export function initEditorial() {
  skillReel();
  credentialStack();
  closingLines();
}
