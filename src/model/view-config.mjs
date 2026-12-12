export const VIEW_LAYOUTS=Object.freeze(['table','board','list']);
export const STORED_VIEW_LAYOUTS=Object.freeze([...VIEW_LAYOUTS,'cards']);
const legacyImageOptions=['image','imageFit','imageAspectRatio'];
export const EXTENDED_VIEW_OPTIONS=Object.freeze([
  'image','imageFit','imageAspectRatio','limit','propertyLabels','rowHeight','markers','indentProperties','separator',
  'cover','cardIcon','colorColumns','laneLines','groupLines','verticalLines','alignColumns','listPin','listWidths',
  'listHoverReveal','phoneColumns','relationCountProps','openRowsIn','locked'
]);

export function normalizeLegacyCardsView(table,view){
  if(view?.type!=='cards')return view;
  const board={...view,type:'board'};
  if(typeof board.cardSize==='number')delete board.cardSize;
  for(const option of legacyImageOptions)delete board[option];
  if(!Object.hasOwn(board,'cover')&&table.fields.some(field=>field.id===view.image&&field.type==='files'&&!field.portableArchive))
    board.cover=view.image;
  return board;
}

function boardGroup(table,view){
  const fields=table.fields.filter(field=>!field.portableArchive);
  const byId=new Map(fields.map(field=>[field.id,field]));
  const visible=Array.isArray(view.columns)?view.columns.map(id=>byId.get(id)):[];
  const firstOfType=type=>visible.find(field=>field?.type===type)??fields.find(field=>field.type===type);
  return (firstOfType('status')??firstOfType('select'))?.id;
}

function boardGeometry(view){
  return {...view,cardSize:view.cardSize??'m',cardLayout:view.cardLayout??'compact'};
}

export function projectViewForDisplay(table,view){
  const board=normalizeLegacyCardsView(table,view);
  if(board?.type!=='board')return board;
  const group=board.group??boardGroup(table,board);
  return {...boardGeometry(board),...(group&&{group})};
}

function equalSettings(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&equalSettings(a[key],b[key]));
}

export function sameViewSettings(table,previous,next){
  if(previous?.type==='cards'&&next?.type==='cards'){
    if(typeof next.cardSize==='number'&&next.cardSize!==previous.cardSize)return false;
    if(legacyImageOptions.some(option=>(previous[option]??null)!==(next[option]??null)))return false;
    return equalSettings(
      boardGeometry(normalizeLegacyCardsView(table,previous)),
      boardGeometry(normalizeLegacyCardsView(table,next))
    );
  }
  return equalSettings(previous,next);
}

export function usesExtendedView(view){
  return !!view&&(view.type==='cards'||view.columns?.length===0||EXTENDED_VIEW_OPTIONS.some(key=>Object.hasOwn(view,key))||
    Object.values(view.groupPrefs??{}).some(prefs=>prefs?.by!==undefined));
}
