/** Grid-level invariant shared by moves of built-in furniture and purchased pieces. */
export function shopSpaceError(cols,rows,door,placements){const occupied=new Set();for(const p of placements){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=cols*rows)return'Posição fora da loja.';if(p.cell===door)return'Mantém a entrada livre.';if(occupied.has(p.cell))return'Espaço ocupado.';occupied.add(p.cell);}
 const q=[door],seen=new Set(q);for(const cell of q){const x=cell%cols,z=Math.floor(cell/cols);for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,n=nz*cols+nx;if(nx<0||nx>=cols||nz<0||nz>=rows||seen.has(n)||occupied.has(n))continue;seen.add(n);q.push(n);}}
 for(const p of placements){const x=p.cell%cols,z=Math.floor(p.cell/cols);if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>x+dx>=0&&x+dx<cols&&z+dz>=0&&z+dz<rows&&seen.has((z+dz)*cols+x+dx)))return'Mantém acesso aos móveis e postos de atendimento.';}
 return null;
}
