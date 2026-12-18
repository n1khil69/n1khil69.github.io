// A family of curves with two shared turning points, like the fine lines
// printed on a document. The same drawing is sampled by the lens.
export function createEngraving(container:HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'engraving';
  canvas.setAttribute('aria-hidden','true');
  container.prepend(canvas);
  const ctx = canvas.getContext('2d');
  function resize(width:number, headroom:number, stacked:boolean) {
    if (!ctx || !width) return;
    const gutter = Math.ceil((document.documentElement.clientWidth-width)/2);
    const w = width + gutter;
    const h = Math.round(Math.min(headroom, width*(stacked ? .54 : .25)));
    if (h < 1) return;
    const scale = Math.min(2,4096 / w);
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    canvas.style.width = w+'px';
    canvas.style.height = h+'px';
    canvas.style.top = -h+'px';
    ctx.scale(scale,scale);

    const style = getComputedStyle(container);
    const accent = style.getPropertyValue('--signal').trim();
    const ink = style.color;
    const fine = stacked ? Math.max(19,Math.round(width/20)) : 44;
    const from = stacked ? -.14 : .195;
    const height = stacked ? .69*h : h;
    const X = (x:number) => (from+(1-from)*x)*w;
    const Y = (y:number) => height*y;
    function trace(t:number) {
      const p = new Path2D();
      p.moveTo(X(-.04), Y(.83+t*.48));
      const bend = Math.sin(t*Math.PI);
      p.bezierCurveTo(X(.21),Y(.9-t*.29),X(.23+.08*bend),Y(.03+t*.86),X(.435),Y(.345+t*.27));
      p.bezierCurveTo(X(.65-.067*bend),Y(.745-t*.41),X(.63+.055*bend),Y(1.49-t*1.18),X(.832),Y(.68-t*.316));
      p.bezierCurveTo(X(.99-.07*bend),Y(.05+.1*t),X(1.1),Y(.27+t*.95),X(1.18),Y(.44+t*.94));
      return p;
    }
    ctx.lineWidth = .74;
    ctx.strokeStyle = ink;
    for (let i=0; i<fine; i++) {
      const t = i/(fine-1);
      ctx.globalAlpha = .18 + .30*Math.sin(Math.PI*t);
      ctx.stroke(trace(t));
    }
    ctx.globalAlpha = .9;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1;
    ctx.stroke(trace(.31));

    // Feather the paper edges so the pattern never crosses the role or name.
    ctx.globalCompositeOperation = 'destination-in';
    ctx.globalAlpha = 1;
    const horizontal = ctx.createLinearGradient(0,0,w,0);
    horizontal.addColorStop(stacked ? 0 : .224,'transparent');
    horizontal.addColorStop(stacked ? .62 : .57,'black');
    ctx.fillStyle = horizontal;
    ctx.fillRect(0,0,w,h);
    const vertical = ctx.createLinearGradient(0,0,0,height);
    vertical.addColorStop(0,'transparent');
    vertical.addColorStop(.19,'black');
    vertical.addColorStop(.74,'black');
    vertical.addColorStop(1,'transparent');
    ctx.fillStyle = vertical;
    ctx.fillRect(0,0,w,h);
  }
  return {canvas,resize};
}
