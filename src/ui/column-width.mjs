// Defaults from Buba Obsidian 1.7.0, platform/bases/ui/view.ts (MIT).
const widths={title:280,status:140,priority:110,rollup:140,number:120,select:140,multi:180,relation:180,files:200,date:130,checkbox:70,url:180,email:200,phone:160,formula:140};
export function columnWidth(field,view,document){
  const width=view.widths?.[field.id]??widths[field.type]??200;
  if(field.type!=='title')return width;
  const requested=Math.max(120,width);
  return document?.body.classList.contains('is-phone')?Math.min(requested,Math.floor(document.defaultView.innerWidth*0.55)):requested;
}
